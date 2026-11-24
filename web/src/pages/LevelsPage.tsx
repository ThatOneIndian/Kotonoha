import { RubyText } from '../components/RubyText';
import { getItemTier, STAGE_NAMES } from '../domain/wanikaniSrs';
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

export function LevelsPage() {
  const { items, decks } = useFlashcards();
  const levels = Array.from(new Set(items.map((i) => i.level))).sort((a, b) => a - b);

  return (
    <section>
      <header className="page-header">
        <h1 className="page-title">Levels & Decks</h1>
        <p className="page-subtitle">
          Guru 90% of a level’s vocabulary to unlock the next tier ({decks.length} active sources).
        </p>
      </header>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
        {levels.map((lvl) => {
          const levelItems = items.filter((i) => i.level === lvl);
          const unlocked = levelItems.some((i) => i.unlocked);
          const guruCount = levelItems.filter((i) => i.srsStage >= 5).length;

          return (
            <div key={lvl} className="glass-card" style={{ opacity: unlocked ? 1 : 0.65 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.9rem' }}>
                <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.65rem' }}>
                  Level {lvl} {unlocked ? '' : '🔒 Locked'}
                </h2>
                <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                  {guruCount} / {levelItems.length} Guru+
                </span>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(210px, 1fr))', gap: '0.75rem' }}>
                {levelItems.map((item) => {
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
                        {item.meanings.join(', ')}
                      </div>
                      <div style={{ fontSize: '0.72rem', color: TIER_COLORS[tier], marginTop: '0.35rem', textTransform: 'uppercase' }}>
                        {item.unlocked ? STAGE_NAMES[item.srsStage] : 'Locked'}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
