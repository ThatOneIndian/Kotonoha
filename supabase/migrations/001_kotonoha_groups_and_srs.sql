-- Kotonoha Supabase Schema: Multi-Bucket Study Groups, Shareable Class Lists & Private Per-User SRS
-- Run via Supabase SQL Editor or `supabase db push`

create extension if not exists "pgcrypto";

-- 1. User Profiles & Study Preferences
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default 'student',
  lesson_batch_size smallint not null default 5 check (lesson_batch_size between 1 and 50),
  guru_unlock_threshold numeric(3,2) not null default 0.90 check (guru_unlock_threshold between 0.50 and 1.00),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. Study Groups (Buckets: JLPT N5-N1 Vocab, University Class Handouts, Anki Decks, Custom)
create table if not exists public.study_groups (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid references auth.users(id) on delete set null,
  title text not null,
  jp_subtitle text not null default '',
  description text not null default '',
  category text not null check (category in ('class', 'jlpt', 'anki', 'custom')),
  jlpt_badge text check (jlpt_badge in ('N5', 'N4', 'N3', 'N2', 'N1')),
  -- 'open' unlocks all items into Lessons immediately (ideal for class quizzes);
  -- 'leveled' gates Unit N+1 behind 90% Guru I+ on Unit N within THIS group only.
  progression_mode text not null default 'open' check (progression_mode in ('open', 'leveled')),
  visibility text not null default 'private' check (visibility in ('private', 'class_code', 'public')),
  share_code text unique,
  created_at timestamptz not null default now()
);

-- 3. Group Memberships (Allows classmates to subscribe to a shared Class Group with independent settings)
create table if not exists public.group_memberships (
  user_id uuid not null references auth.users(id) on delete cascade,
  group_id uuid not null references public.study_groups(id) on delete cascade,
  role text not null default 'member' check (role in ('owner', 'editor', 'member')),
  include_in_global_queue boolean not null default true,
  joined_at timestamptz not null default now(),
  primary key (user_id, group_id)
);

-- 4. Shared Vocabulary Items inside a Study Group
create table if not exists public.vocab_items (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.study_groups(id) on delete cascade,
  unit_number int not null default 1, -- e.g. Lesson 6, Chapter 1, or Level 1..60 within this group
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

create index if not exists idx_vocab_items_group_unit on public.vocab_items(group_id, unit_number, sort_order);

-- 5. Per-User WaniKani SRS Progress (Strictly isolated per student!)
create table if not exists public.user_item_srs (
  user_id uuid not null references auth.users(id) on delete cascade,
  item_id uuid not null references public.vocab_items(id) on delete cascade,
  group_id uuid not null references public.study_groups(id) on delete cascade,
  unlocked boolean not null default true,
  srs_stage smallint not null default 0 check (srs_stage between 0 and 9),
  next_review_at timestamptz,
  correct_streak int not null default 0,
  user_synonyms text[] not null default '{}',
  updated_at timestamptz not null default now(),
  primary key (user_id, item_id)
);

create index if not exists idx_user_item_srs_due on public.user_item_srs(user_id, group_id, next_review_at);

-- 6. Review Audit Log (for sync conflict resolution & accuracy analytics)
create table if not exists public.review_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  item_id uuid not null references public.vocab_items(id) on delete cascade,
  group_id uuid not null references public.study_groups(id) on delete cascade,
  previous_stage smallint not null,
  new_stage smallint not null,
  mistakes smallint not null default 0,
  reviewed_at timestamptz not null default now()
);

-- Row Level Security (RLS)
alter table public.profiles enable row level security;
alter table public.study_groups enable row level security;
alter table public.group_memberships enable row level security;
alter table public.vocab_items enable row level security;
alter table public.user_item_srs enable row level security;
alter table public.review_logs enable row level security;

create policy "Users manage own profile"
  on public.profiles for all using (auth.uid() = id) with check (auth.uid() = id);

create policy "Visible groups readable by members or public"
  on public.study_groups for select using (
    visibility = 'public'
    or owner_id = auth.uid()
    or exists (
      select 1 from public.group_memberships gm
      where gm.group_id = study_groups.id and gm.user_id = auth.uid()
    )
  );

create policy "Owners create and edit study groups"
  on public.study_groups for all using (owner_id = auth.uid()) with check (owner_id = auth.uid());

create policy "Users read and manage own group memberships"
  on public.group_memberships for all using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "Members read group vocabulary items"
  on public.vocab_items for select using (
    exists (
      select 1 from public.study_groups sg
      where sg.id = vocab_items.group_id
        and (
          sg.visibility = 'public'
          or sg.owner_id = auth.uid()
          or exists (
            select 1 from public.group_memberships gm
            where gm.group_id = sg.id and gm.user_id = auth.uid()
          )
        )
    )
  );

create policy "Group owners/editors manage vocabulary items"
  on public.vocab_items for all using (
    exists (
      select 1 from public.group_memberships gm
      where gm.group_id = vocab_items.group_id
        and gm.user_id = auth.uid()
        and gm.role in ('owner', 'editor')
    )
  );

create policy "Users strictly own their SRS state"
  on public.user_item_srs for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "Users strictly own their review logs"
  on public.review_logs for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Helper RPC: Join a classmate's shared group via share code (e.g. 'JAPN3001-L6')
create or replace function public.join_group_by_share_code(p_share_code text)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_group_id uuid;
begin
  select id into v_group_id
  from public.study_groups
  where upper(share_code) = upper(trim(p_share_code))
    and visibility in ('class_code', 'public')
  limit 1;

  if v_group_id is null then
    raise exception 'No shared group found for code %', p_share_code;
  end if;

  insert into public.group_memberships (user_id, group_id, role)
  values (auth.uid(), v_group_id, 'member')
  on conflict (user_id, group_id) do nothing;

  return v_group_id;
end;
$$;
