import {
  getCurrentLevelSummary,
  getSrsSpread,
  STAGE_NAMES,
} from '../domain/wanikaniSrs';
import { useFlashcards } from '../store/FlashcardContext';

interface HomePageProps {
  onStartLessons: () => void;
  onStartReviews: () => void;
  onOpenAnkiImport: () => void;
}

export function HomePage({
  onStartLessons,
  onStartReviews,
  onOpenAnkiImport,
}: HomePageProps) {
  const { items, settings } = useFlashcards();
  const spread = getSrsSpread(items);
  const levelInfo = getCurrentLevelSummary(items, settings.guruUnlockThreshold);
  const progressPct =
    levelInfo.total > 0 ? Math.round((levelInfo.guruCount / levelInfo.total) * 100) : 0;

  return (
    <section>
      <header className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 className="page-title">Konbanwa, {settings.userName}</h1>
          <p className="page-subtitle">
            Level {levelInfo.level} Vocabulary Progression • Apprentice → Burned SRS
          </p>
        </div>
        <button className="btn" onClick={onOpenAnkiImport}>
          + Import Anki Deck (.apkg / .tsv)
        </button>
      </header>

      {/* WaniKani Hero: Lessons & Reviews */}
      <div className="wk-hero-grid">
        <div className="wk-queue-card lessons">
          <div>
            <div style={{ fontSize: '0.78rem', textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--tier-apprentice)' }}>
              New Vocabulary Queue
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', margin: '0.4rem 0 0.75rem' }}>
              <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '2rem' }}>Lessons</h2>
              <span style={{ fontSize: '2.2rem', fontWeight: 600 }}>{spread.lessons}</span>
            </div>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', marginBottom: '1.25rem' }}>
              Learn readings, mnemonics, and context in batches of {settings.lessonBatchSize} to unlock Apprentice I reviews.
            </p>
          </div>
          <button
            className="btn btn-pink"
            disabled={spread.lessons === 0}
            onClick={onStartLessons}
          >
            {spread.lessons > 0
              ? `Start Lessons (${Math.min(spread.lessons, settings.lessonBatchSize)})`
              : 'No Lessons Available'}
          </button>
        </div>

        <div className="wk-queue-card reviews">
          <div>
            <div style={{ fontSize: '0.78rem', textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--accent-periwinkle)' }}>
              Typed Reading & Meaning
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', margin: '0.4rem 0 0.75rem' }}>
              <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '2rem' }}>Reviews</h2>
              <span style={{ fontSize: '2.2rem', fontWeight: 600 }}>{spread.reviewsDue}</span>
            </div>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', marginBottom: '1.25rem' }}>
              Type hiragana readings and English meanings to advance items toward Guru & Burned.
            </p>
          </div>
          <button
            className="btn btn-primary"
            disabled={spread.reviewsDue === 0}
            onClick={onStartReviews}
          >
            {spread.reviewsDue > 0 ? `Start Reviews (${spread.reviewsDue})` : 'All Caught Up'}
          </button>
        </div>
      </div>

      {/* Level Progression Card */}
      <div className="glass-card" style={{ marginBottom: '1.5rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
          <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '1.55rem' }}>
            Level {levelInfo.level} Vocabulary Progress
          </h3>
          <span style={{ fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
            {levelInfo.guruCount} / {levelInfo.total} Guru’d ({Math.round(settings.guruUnlockThreshold * 100)}% unlocks Level {levelInfo.level + 1})
          </span>
        </div>

        <div className="progress-track">
          <div className="progress-fill" style={{ width: `${progressPct}%` }} />
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.6rem', marginTop: '0.9rem' }}>
          {levelInfo.items.map((item) => (
            <div
              key={item.id}
              style={{
                padding: '0.45rem 0.8rem',
                borderRadius: '10px',
                background: 'var(--surface-elevated)',
                border: `1px solid ${item.srsStage >= 5 ? 'var(--tier-guru)' : 'var(--border-subtle)'}`,
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
              }}
            >
              <span style={{ fontSize: '1.08rem', fontWeight: 500 }}>{item.word}</span>
              <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                {STAGE_NAMES[item.srsStage]}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* 5-Tier SRS Spread */}
      <div className="srs-spread-grid">
        {[
          { label: 'Apprentice', count: spread.apprentice, color: 'var(--tier-apprentice)', sub: 'Stages I–IV' },
          { label: 'Guru', count: spread.guru, color: 'var(--tier-guru)', sub: 'Stages I–II' },
          { label: 'Master', count: spread.master, color: 'var(--tier-master)', sub: '1 Month' },
          { label: 'Enlightened', count: spread.enlightened, color: 'var(--tier-enlightened)', sub: '4 Months' },
          { label: 'Burned', count: spread.burned, color: 'var(--tier-burned)', sub: 'Permanent' },
        ].map((tier) => (
          <div key={tier.label} className="srs-tier-tile" style={{ borderTopColor: tier.color }}>
            <div style={{ fontSize: '1.65rem', fontWeight: 600 }}>{tier.count}</div>
            <div style={{ fontSize: '0.88rem', fontWeight: 500, color: tier.color, marginTop: '0.15rem' }}>
              {tier.label}
            </div>
            <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>{tier.sub}</div>
          </div>
        ))}
      </div>
    </section>
  );
}
