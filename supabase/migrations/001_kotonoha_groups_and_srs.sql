-- Kotonoha Supabase Schema: Multi-Bucket Study Groups, Shareable Class Lists & Private Per-User SRS
-- Applied to project `thsbeadvjfweckvnjxva` (Kotonoha)

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default 'student',
  lesson_batch_size smallint not null default 5 check (lesson_batch_size between 1 and 50),
  guru_unlock_threshold numeric(3,2) not null default 0.90 check (guru_unlock_threshold between 0.50 and 1.00),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.study_groups (
  id text primary key default (gen_random_uuid())::text,
  owner_id uuid references auth.users(id) on delete set null,
  title text not null,
  jp_subtitle text not null default '',
  description text not null default '',
  category text not null check (category in ('class', 'jlpt', 'anki', 'custom')),
  jlpt_badge text check (jlpt_badge in ('N5', 'N4', 'N3', 'N2', 'N1')),
  progression_mode text not null default 'open' check (progression_mode in ('open', 'leveled')),
  visibility text not null default 'private' check (visibility in ('private', 'class_code', 'public')),
  share_code text unique,
  created_at timestamptz not null default now()
);

create index if not exists study_groups_owner_id_idx on public.study_groups(owner_id);

create table if not exists public.group_memberships (
  user_id uuid not null references auth.users(id) on delete cascade,
  group_id text not null references public.study_groups(id) on delete cascade,
  role text not null default 'member' check (role in ('owner', 'editor', 'member')),
  include_in_global_queue boolean not null default true,
  joined_at timestamptz not null default now(),
  primary key (user_id, group_id)
);

create index if not exists group_memberships_group_id_idx on public.group_memberships(group_id);

create table if not exists public.vocab_items (
  id text primary key default (gen_random_uuid())::text,
  group_id text not null references public.study_groups(id) on delete cascade,
  unit_number int not null default 1,
  sort_order int not null default 0,
  word text not null,
  readings text[] not null,
  meanings text[] not null,
  part_of_speech text not null default 'Vocabulary',
  pitch_accent text,
  usage_note text,
  meaning_mnemonic text,
  reading_mnemonic text,
  context_sentences jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists vocab_items_group_unit_idx on public.vocab_items(group_id, unit_number, sort_order);

create table if not exists public.user_item_srs (
  user_id uuid not null references auth.users(id) on delete cascade,
  item_id text not null references public.vocab_items(id) on delete cascade,
  group_id text not null references public.study_groups(id) on delete cascade,
  unlocked boolean not null default true,
  srs_stage smallint not null default 0 check (srs_stage between 0 and 9),
  next_review_at timestamptz,
  correct_streak int not null default 0,
  user_synonyms text[] not null default '{}',
  updated_at timestamptz not null default now(),
  primary key (user_id, item_id)
);

create index if not exists user_item_srs_item_id_idx on public.user_item_srs(item_id);
create index if not exists user_item_srs_group_due_idx on public.user_item_srs(group_id, user_id, next_review_at);

create table if not exists public.review_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  item_id text not null references public.vocab_items(id) on delete cascade,
  group_id text not null references public.study_groups(id) on delete cascade,
  previous_stage smallint not null,
  new_stage smallint not null,
  mistakes smallint not null default 0,
  reviewed_at timestamptz not null default now()
);

create index if not exists review_logs_user_reviewed_idx on public.review_logs(user_id, reviewed_at desc);
create index if not exists review_logs_item_id_idx on public.review_logs(item_id);
create index if not exists review_logs_group_id_idx on public.review_logs(group_id);

grant select on public.study_groups, public.vocab_items to anon;
grant select, insert, update, delete on
  public.profiles,
  public.study_groups,
  public.group_memberships,
  public.vocab_items,
  public.user_item_srs,
  public.review_logs
to authenticated;

alter table public.profiles enable row level security;
alter table public.study_groups enable row level security;
alter table public.group_memberships enable row level security;
alter table public.vocab_items enable row level security;
alter table public.user_item_srs enable row level security;
alter table public.review_logs enable row level security;

create policy profiles_select on public.profiles
  for select to authenticated using (id = (select auth.uid()));
create policy profiles_insert on public.profiles
  for insert to authenticated with check (id = (select auth.uid()));
create policy profiles_update on public.profiles
  for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));
create policy profiles_delete on public.profiles
  for delete to authenticated using (id = (select auth.uid()));

create policy study_groups_select_anon on public.study_groups
  for select to anon using (visibility = 'public');
create policy study_groups_select_auth on public.study_groups
  for select to authenticated using (
    visibility = 'public'
    or owner_id = (select auth.uid())
    or exists (
      select 1 from public.group_memberships gm
      where gm.group_id = study_groups.id and gm.user_id = (select auth.uid())
    )
  );
create policy study_groups_insert_auth on public.study_groups
  for insert to authenticated with check (owner_id = (select auth.uid()));
create policy study_groups_update_auth on public.study_groups
  for update to authenticated using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
create policy study_groups_delete_auth on public.study_groups
  for delete to authenticated using (owner_id = (select auth.uid()));

create policy group_memberships_select on public.group_memberships
  for select to authenticated using (user_id = (select auth.uid()));
create policy group_memberships_insert on public.group_memberships
  for insert to authenticated with check (
    user_id = (select auth.uid())
    and (
      (role = 'owner' and exists (select 1 from public.study_groups sg where sg.id = group_id and sg.owner_id = (select auth.uid())))
      or (role = 'member' and exists (select 1 from public.study_groups sg where sg.id = group_id and sg.visibility = 'public'))
    )
  );
create policy group_memberships_update on public.group_memberships
  for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy group_memberships_delete on public.group_memberships
  for delete to authenticated using (user_id = (select auth.uid()));

create policy vocab_items_select_anon on public.vocab_items
  for select to anon using (
    exists (
      select 1 from public.study_groups sg
      where sg.id = vocab_items.group_id and sg.visibility = 'public'
    )
  );
create policy vocab_items_select_auth on public.vocab_items
  for select to authenticated using (
    exists (
      select 1 from public.study_groups sg
      where sg.id = vocab_items.group_id
        and (
          sg.visibility = 'public'
          or sg.owner_id = (select auth.uid())
          or exists (
            select 1 from public.group_memberships gm
            where gm.group_id = sg.id and gm.user_id = (select auth.uid())
          )
        )
    )
  );
create policy vocab_items_insert_auth on public.vocab_items
  for insert to authenticated with check (
    exists (
      select 1 from public.study_groups sg
      where sg.id = vocab_items.group_id and sg.owner_id = (select auth.uid())
    )
    or exists (
      select 1 from public.group_memberships gm
      where gm.group_id = vocab_items.group_id
        and gm.user_id = (select auth.uid())
        and gm.role in ('owner', 'editor')
    )
  );
create policy vocab_items_update_auth on public.vocab_items
  for update to authenticated
  using (exists (select 1 from public.study_groups sg where sg.id = vocab_items.group_id and sg.owner_id = (select auth.uid())))
  with check (exists (select 1 from public.study_groups sg where sg.id = vocab_items.group_id and sg.owner_id = (select auth.uid())));
create policy vocab_items_delete_auth on public.vocab_items
  for delete to authenticated
  using (exists (select 1 from public.study_groups sg where sg.id = vocab_items.group_id and sg.owner_id = (select auth.uid())));

create policy user_item_srs_select on public.user_item_srs
  for select to authenticated using (user_id = (select auth.uid()));
create policy user_item_srs_insert on public.user_item_srs
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy user_item_srs_update on public.user_item_srs
  for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy user_item_srs_delete on public.user_item_srs
  for delete to authenticated using (user_id = (select auth.uid()));

create policy review_logs_select on public.review_logs
  for select to authenticated using (user_id = (select auth.uid()));
create policy review_logs_insert on public.review_logs
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy review_logs_delete on public.review_logs
  for delete to authenticated using (user_id = (select auth.uid()));

create or replace function public.join_group_by_share_code(p_share_code text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid;
  v_group_id text;
begin
  v_uid := (select auth.uid());
  if v_uid is null then
    raise exception 'Authentication required to join a shared group';
  end if;

  select sg.id into v_group_id
  from public.study_groups sg
  where upper(sg.share_code) = upper(trim(p_share_code))
    and sg.visibility in ('class_code', 'public')
  limit 1;

  if v_group_id is null then
    raise exception 'No shared group found for code %', p_share_code;
  end if;

  insert into public.group_memberships (user_id, group_id, role)
  values (v_uid, v_group_id, 'member')
  on conflict (user_id, group_id) do nothing;

  return v_group_id;
end;
$$;

revoke all on function public.join_group_by_share_code(text) from public, anon;
grant execute on function public.join_group_by_share_code(text) to authenticated;
