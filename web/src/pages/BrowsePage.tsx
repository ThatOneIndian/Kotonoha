import { useState } from 'react';
import { RubyText } from '../components/RubyText';
import { useFlashcards } from '../store/FlashcardContext';

export function BrowsePage() {
  const { cards } = useFlashcards();
  const [query, setQuery] = useState('');

  const filtered = cards.filter((c) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      c.kanji.includes(q) ||
      c.furigana.includes(q) ||
      c.meaning.toLowerCase().includes(q) ||
      (c.romaji?.toLowerCase().includes(q) ?? false)
    );
  });

  return (
    <section>
      <header className="page-header">
        <h1 className="page-title">Card Browser</h1>
        <p className="page-subtitle">Search kanji, kana readings, romaji, or English meanings.</p>
      </header>

      <input
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Search 大学生, daigakusei, student..."
        style={{
          width: '100%',
          padding: '0.85rem 1.1rem',
          borderRadius: '14px',
          border: '1px solid var(--border-subtle)',
          background: 'var(--surface-glass)',
          color: 'var(--text-primary)',
          fontFamily: 'var(--font-sans)',
          fontSize: '0.95rem',
          marginBottom: '1.25rem',
        }}
      />

      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
        {filtered.map((card) => (
          <div
            key={card.id}
            className="glass-card"
            style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
          >
            <div>
              <div style={{ fontSize: '1.35rem', fontWeight: 500 }}>
                <RubyText kanji={card.kanji} furigana={card.furigana} />
              </div>
              <div style={{ color: 'var(--text-secondary)', fontSize: '0.92rem', marginTop: '0.2rem' }}>
                {card.meaning}
              </div>
            </div>
            <span
              style={{
                fontSize: '0.78rem',
                color: 'var(--accent-periwinkle)',
                textTransform: 'uppercase',
                letterSpacing: '0.06em',
              }}
            >
              {card.status}
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}
