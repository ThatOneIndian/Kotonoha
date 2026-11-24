import { useState } from 'react';
import { RubyText } from '../components/RubyText';
import { SrsTier } from '../domain/models';
import { getItemTier, STAGE_NAMES } from '../domain/wanikaniSrs';
import { useFlashcards } from '../store/FlashcardContext';

export function BrowsePage() {
  const { items } = useFlashcards();
  const [query, setQuery] = useState('');
  const [tierFilter, setTierFilter] = useState<'all' | SrsTier>('all');

  const filtered = items.filter((item) => {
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
        <h1 className="page-title">Vocabulary Lattice</h1>
        <p className="page-subtitle">Browse all vocabulary across SRS tiers, readings, and meanings.</p>
      </header>

      <input
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Filter by word, kana reading, or English meaning..."
        style={{
          width: '100%',
          padding: '0.85rem 1.1rem',
          borderRadius: '14px',
          border: '1px solid var(--border-subtle)',
          background: 'var(--surface-glass)',
          color: 'var(--text-primary)',
          fontFamily: 'var(--font-sans)',
          fontSize: '0.95rem',
          marginBottom: '0.9rem',
        }}
      />

      <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap', marginBottom: '1.25rem' }}>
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

      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.7rem' }}>
        {filtered.map((item) => (
          <div
            key={item.id}
            className="glass-card"
            style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
          >
            <div>
              <div style={{ fontSize: '1.4rem', fontWeight: 500 }}>
                <RubyText kanji={item.word} furigana={item.readings[0]} />
              </div>
              <div style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginTop: '0.2rem' }}>
                {item.meanings.join(', ')}
              </div>
            </div>
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontSize: '0.78rem', color: 'var(--accent-periwinkle)' }}>
                Lv. {item.level} • {item.unlocked ? STAGE_NAMES[item.srsStage] : 'Locked'}
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
