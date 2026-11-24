import React, { useState } from 'react';
import { RubyText } from '../components/RubyText';
import { GroupCategory, GroupProgressionMode, JlptBadge } from '../domain/models';
import { getItemTier, getSrsSpread, STAGE_NAMES } from '../domain/wanikaniSrs';
import { useFlashcards } from '../store/FlashcardContext';

const TIER_COLORS: Record<string, string> = {
  locked: 'var(--tier-locked)',
  lesson: 'var(--tier-lesson)',
  apprentice: 'var(--tier-apprentice)',
  guru: 'var(--tier-guru)',
  master: 'var(--tier-master)',
  enlightened: 'var(--tier-enlightened)',
  burned: 'var(--tier-burned)',
};

interface GroupsPageProps {
  onStartLessons: (groupId: string) => void;
  onStartReviews: (groupId: string) => void;
}

export function GroupsPage({ onStartLessons, onStartReviews }: GroupsPageProps) {
  const {
    groups,
    items,
    createGroup,
    toggleGroupInGlobalQueue,
    joinGroupByCode,
  } = useFlashcards();

  const [selectedGroupId, setSelectedGroupId] = useState<string>(groups[0]?.id ?? '');
  const [showCreateForm, setShowCreateForm] = useState(false);

  // Create Group form state
  const [name, setName] = useState('');
  const [jpSubtitle, setJpSubtitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<GroupCategory>('class');
  const [jlptBadge, setJlptBadge] = useState<JlptBadge>('N5');
  const [progressionMode, setProgressionMode] = useState<GroupProgressionMode>('open');
  const [shareCode, setShareCode] = useState('');

  // Join shared class group state
  const [joinCode, setJoinCode] = useState('');
  const [joinMessage, setJoinMessage] = useState<string | null>(null);

  const selectedGroup = groups.find((g) => g.id === selectedGroupId) ?? groups[0];
  const groupItems = items.filter((i) => i.groupId === selectedGroup?.id);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const created = createGroup({
      name,
      jpSubtitle: jpSubtitle || 'カスタム語彙グループ',
      description: description || 'Custom SRS vocabulary bucket.',
      category,
      jlptBadge: category === 'jlpt' ? jlptBadge : undefined,
      progressionMode,
      shareCode: shareCode || undefined,
    });
    setSelectedGroupId(created.id);
    setShowCreateForm(false);
    setName('');
    setJpSubtitle('');
    setDescription('');
    setShareCode('');
  };

  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await joinGroupByCode(joinCode);
    setJoinMessage(res.message);
  };

  return (
    <section>
      <header
        className="page-header"
        style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: '1rem' }}
      >
        <div>
          <h1 className="page-title">Study Groups</h1>
          <p className="page-subtitle">
            Separate SRS buckets for Japanese classes, JLPT N5–N1 tracks, and Anki decks.
          </p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowCreateForm((v) => !v)}>
          {showCreateForm ? 'Cancel' : '+ Create New Group'}
        </button>
      </header>

      {/* Join Shared Class Group Bar */}
      <form
        onSubmit={handleJoin}
        className="glass-card"
        style={{ marginBottom: '1.25rem', display: 'flex', gap: '0.75rem', alignItems: 'center', flexWrap: 'wrap' }}
      >
        <span style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
          Have a classmate’s Share Code?
        </span>
        <input
          value={joinCode}
          onChange={(e) => setJoinCode(e.target.value)}
          placeholder="e.g. JAPN3001-L6"
          style={{
            padding: '0.55rem 0.85rem',
            borderRadius: '10px',
            border: '1px solid var(--border-subtle)',
            background: 'var(--surface-elevated)',
            color: 'var(--text-primary)',
            fontFamily: 'monospace',
          }}
        />
        <button type="submit" className="btn">
          Join Shared Group
        </button>
        {joinMessage && (
          <span style={{ fontSize: '0.84rem', color: 'var(--accent-periwinkle)' }}>{joinMessage}</span>
        )}
      </form>

      {/* Create New Group Form */}
      {showCreateForm && (
        <form onSubmit={handleCreate} className="glass-card" style={{ marginBottom: '1.5rem', display: 'grid', gap: '0.9rem' }}>
          <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.55rem' }}>Create Study Group (Bucket)</h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0.75rem' }}>
            <input
              required
              placeholder="Group Title (e.g. JAPN 3001 Lesson 7)"
              value={name}
              onChange={(e) => setName(e.target.value)}
              style={{ padding: '0.65rem', borderRadius: '10px', border: '1px solid var(--border-subtle)', background: 'var(--surface-elevated)', color: 'var(--text-primary)' }}
            />
            <input
              placeholder="Japanese Subtitle (optional)"
              value={jpSubtitle}
              onChange={(e) => setJpSubtitle(e.target.value)}
              style={{ padding: '0.65rem', borderRadius: '10px', border: '1px solid var(--border-subtle)', background: 'var(--surface-elevated)', color: 'var(--text-primary)' }}
            />
            <input
              placeholder="Class Share Code (optional, e.g. JAPN3001-L7)"
              value={shareCode}
              onChange={(e) => setShareCode(e.target.value)}
              style={{ padding: '0.65rem', borderRadius: '10px', border: '1px solid var(--border-subtle)', background: 'var(--surface-elevated)', color: 'var(--text-primary)' }}
            />
          </div>

          <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', alignItems: 'center' }}>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as GroupCategory)}
              style={{ padding: '0.55rem', borderRadius: '10px', background: 'var(--surface-elevated)', color: 'var(--text-primary)', border: '1px solid var(--border-subtle)' }}
            >
              <option value="class">University / Class Course</option>
              <option value="jlpt">JLPT Track (N5–N1)</option>
              <option value="custom">Custom Bucket</option>
            </select>

            {category === 'jlpt' && (
              <select
                value={jlptBadge}
                onChange={(e) => setJlptBadge(e.target.value as JlptBadge)}
                style={{ padding: '0.55rem', borderRadius: '10px', background: 'var(--surface-elevated)', color: 'var(--text-primary)', border: '1px solid var(--border-subtle)' }}
              >
                {(['N5', 'N4', 'N3', 'N2', 'N1'] as const).map((lvl) => (
                  <option key={lvl} value={lvl}>
                    JLPT {lvl}
                  </option>
                ))}
              </select>
            )}

            <select
              value={progressionMode}
              onChange={(e) => setProgressionMode(e.target.value as GroupProgressionMode)}
              style={{ padding: '0.55rem', borderRadius: '10px', background: 'var(--surface-elevated)', color: 'var(--text-primary)', border: '1px solid var(--border-subtle)' }}
            >
              <option value="open">Open Bucket (Unlock all items into Lessons immediately)</option>
              <option value="leveled">Leveled Progression (Guru 90% of unit to unlock next)</option>
            </select>

            <button type="submit" className="btn btn-primary">
              Create Bucket
            </button>
          </div>
        </form>
      )}

      {/* Group Selector Pills */}
      <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '1.25rem' }}>
        {groups.map((g) => (
          <button
            key={g.id}
            className={`nav-tab ${selectedGroup?.id === g.id ? 'active' : ''}`}
            onClick={() => setSelectedGroupId(g.id)}
          >
            {g.name}
          </button>
        ))}
      </div>

      {/* Selected Group Detail */}
      {selectedGroup && (
        <div className="glass-card">
          {(() => {
            const spread = getSrsSpread(groupItems);
            return (
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem', marginBottom: '1.25rem', paddingBottom: '1rem', borderBottom: '1px solid var(--border-subtle)' }}>
                <div>
                  <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.8rem' }}>
                    {selectedGroup.name}
                  </h2>
                  <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginTop: '0.25rem' }}>
                    {selectedGroup.jpSubtitle} — {selectedGroup.description}
                  </p>
                  <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', marginTop: '0.65rem', fontSize: '0.86rem', color: 'var(--accent-periwinkle)', cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={selectedGroup.includeInGlobalQueue}
                      onChange={() => toggleGroupInGlobalQueue(selectedGroup.id)}
                    />
                    Include in Combined Dashboard Queue
                  </label>
                </div>

                <div style={{ display: 'flex', gap: '0.6rem' }}>
                  <button
                    className="btn btn-pink"
                    disabled={spread.lessons === 0}
                    onClick={() => onStartLessons(selectedGroup.id)}
                  >
                    Study Group Lessons ({spread.lessons})
                  </button>
                  <button
                    className="btn btn-primary"
                    disabled={spread.reviewsDue === 0}
                    onClick={() => onStartReviews(selectedGroup.id)}
                  >
                    Study Group Reviews ({spread.reviewsDue})
                  </button>
                </div>
              </div>
            );
          })()}

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: '0.75rem' }}>
            {groupItems.map((item) => {
              const tier = getItemTier(item);
              return (
                <div
                  key={item.id}
                  style={{
                    padding: '0.85rem 1rem',
                    borderRadius: '14px',
                    background: 'var(--surface-elevated)',
                    borderLeft: `3px solid ${TIER_COLORS[tier]}`,
                  }}
                >
                  <div style={{ fontSize: '1.35rem', fontWeight: 500 }}>
                    <RubyText kanji={item.word} furigana={item.readings[0]} />
                  </div>
                  <div style={{ fontSize: '0.86rem', color: 'var(--text-secondary)', marginTop: '0.2rem' }}>
                    {item.meanings.join('; ')}
                  </div>
                  {item.usageNote && (
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>
                      {item.usageNote}
                    </div>
                  )}
                  <div style={{ fontSize: '0.72rem', color: TIER_COLORS[tier], marginTop: '0.35rem', textTransform: 'uppercase' }}>
                    Unit {item.unitNumber} • {item.unlocked ? STAGE_NAMES[item.srsStage] : 'Locked'}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
