import { useState } from 'react';
import { RubyText } from '../components/RubyText';
import { SrsTier } from '../domain/models';
import { getItemTier, STAGE_NAMES } from '../domain/wanikaniSrs';
import { useFlashcards } from '../store/FlashcardContext';

export function BrowsePage() {
  const { items, groups } = useFlashcards();
  const [query, setQuery] = useState('');
  const [groupFilter, setGroupFilter] = useState<'all' | string>('all');
  const [tierFilter, setTierFilter] = useState<'all' | SrsTier>('all');

  const groupNames = new Map(groups.map((g) => [g.id, g.name]));

  const filtered = items.filter((item) => {
    if (groupFilter !== 'all' && item.groupId !== groupFilter) return false;
    if (tierFilter !== 'all' && getItemTier(item) !== tierFilter) return false;
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      item.word.includes(q) ||
      item.readings.some((r) => r.includes(q)) ||
      item.meanings.some((m) => m.toLowerCase().includes(q))
    );
  });

  return (
    <section>
      <header className="page-header">
        <h1 className="page-title">Vocabulary Browser</h1>
        <p className="page-subtitle">Filter across Study Groups, SRS stages, readings, and meanings.</p>
      </header>

      <div style={{ display: 'flex', gap: '0.75rem', marginBottom: '0.9rem', flexWrap: 'wrap' }}>
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search 注文, ちゅうもん, order..."
          style={{
            flex: 1,
            minWidth: '220px',
            padding: '0.75rem 1rem',
            borderRadius: '12px',
            border: '1px solid var(--border-subtle)',
            background: 'var(--surface-glass)',
            color: 'var(--text-primary)',
          }}
        />
        <select
          value={groupFilter}
          onChange={(e) => setGroupFilter(e.target.value)}
          style={{
            padding: '0.75rem 1rem',
            borderRadius: '12px',
            border: '1px solid var(--border-subtle)',
            background: 'var(--surface-glass)',
            color: 'var(--text-primary)',
          }}
        >
          <option value="all">All Study Groups ({items.length})</option>
          {groups.map((g) => (
            <option key={g.id} value={g.id}>
              {g.name}
            </option>
          ))}
        </select>
      </div>

      <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap', marginBottom: '1.2rem' }}>
        {(['all', 'lesson', 'apprentice', 'guru', 'master', 'enlightened', 'burned', 'locked'] as const).map(
          (tier) => (
            <button
              key={tier}
              className={`nav-tab ${tierFilter === tier ? 'active' : ''}`}
              onClick={() => setTierFilter(tier)}
              style={{ textTransform: 'capitalize' }}
            >
              {tier}
            </button>
          )
        )}
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
        {filtered.map((item) => (
          <div
            key={item.id}
            className="glass-card"
            style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
          >
            <div>
              <div style={{ fontSize: '1.35rem', fontWeight: 500 }}>
                <RubyText kanji={item.word} furigana={item.readings[0]} />
              </div>
              <div style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginTop: '0.15rem' }}>
                {item.meanings.join('; ')}
              </div>
              {item.usageNote && (
                <div style={{ color: 'var(--text-muted)', fontSize: '0.78rem', marginTop: '0.15rem' }}>
                  {item.usageNote}
                </div>
              )}
            </div>
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                {groupNames.get(item.groupId) ?? 'Group'}
              </div>
              <div style={{ fontSize: '0.8rem', color: 'var(--accent-periwinkle)', marginTop: '0.2rem' }}>
                {item.unlocked ? STAGE_NAMES[item.srsStage] : 'Locked'}
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
