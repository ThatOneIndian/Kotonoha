import {
  filterItemsByScope,
  getSrsSpread,
} from '../domain/wanikaniSrs';
import { useFlashcards } from '../store/FlashcardContext';

interface HomePageProps {
  onStartLessons: (scope: 'global' | string) => void;
  onStartReviews: (scope: 'global' | string) => void;
  onOpenGroups: () => void;
  onOpenImport: () => void;
}

export function HomePage({
  onStartLessons,
  onStartReviews,
  onOpenGroups,
  onOpenImport,
}: HomePageProps) {
  const { groups, items, settings } = useFlashcards();
  const globalItems = filterItemsByScope(items, groups, 'global');
  const globalSpread = getSrsSpread(globalItems);
  const allSpread = getSrsSpread(items);
  const activeGroupCount = groups.filter((g) => g.includeInGlobalQueue).length;

  return (
    <section>
      <header
        className="page-header"
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-end',
          flexWrap: 'wrap',
          gap: '1rem',
        }}
      >
        <div>
          <h1 className="page-title">Konbanwa, {settings.userName}</h1>
          <p className="page-subtitle">
            Multi-Bucket Vocabulary SRS • Study any Group independently or combine active tracks
          </p>
        </div>
        <div style={{ display: 'flex', gap: '0.55rem', flexWrap: 'wrap' }}>
          <button className="btn" onClick={onOpenGroups}>
            + New / Join Class Group
          </button>
          <button className="btn" onClick={onOpenImport}>
            Import Handout / Anki
          </button>
        </div>
      </header>

      {/* Combined Active Queue (Bunpro-style) */}
      <div className="wk-hero-grid">
        <div className="wk-queue-card lessons">
          <div>
            <div
              style={{
                fontSize: '0.76rem',
                textTransform: 'uppercase',
                letterSpacing: '0.08em',
                color: 'var(--tier-apprentice)',
              }}
            >
              Combined Active Groups ({activeGroupCount})
            </div>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'baseline',
                margin: '0.4rem 0 0.7rem',
              }}
            >
              <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '2rem' }}>Lessons</h2>
              <span style={{ fontSize: '2.2rem', fontWeight: 600 }}>{globalSpread.lessons}</span>
            </div>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', marginBottom: '1.2rem' }}>
              Learn batches of {settings.lessonBatchSize} across your active groups, or launch a single class bucket below.
            </p>
          </div>
          <button
            className="btn btn-pink"
            disabled={globalSpread.lessons === 0}
            onClick={() => onStartLessons('global')}
          >
            {globalSpread.lessons > 0
              ? `Start Combined Lessons (${Math.min(globalSpread.lessons, settings.lessonBatchSize)})`
              : 'No Active Lessons'}
          </button>
        </div>

        <div className="wk-queue-card reviews">
          <div>
            <div
              style={{
                fontSize: '0.76rem',
                textTransform: 'uppercase',
                letterSpacing: '0.08em',
                color: 'var(--accent-periwinkle)',
              }}
            >
              Typed Reading & Meaning
            </div>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'baseline',
                margin: '0.4rem 0 0.7rem',
              }}
            >
              <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '2rem' }}>Reviews</h2>
              <span style={{ fontSize: '2.2rem', fontWeight: 600 }}>{globalSpread.reviewsDue}</span>
            </div>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', marginBottom: '1.2rem' }}>
              Review due items from all active groups together, or cram a specific class list below.
            </p>
          </div>
          <button
            className="btn btn-primary"
            disabled={globalSpread.reviewsDue === 0}
            onClick={() => onStartReviews('global')}
          >
            {globalSpread.reviewsDue > 0
              ? `Start Combined Reviews (${globalSpread.reviewsDue})`
              : 'All Caught Up'}
          </button>
        </div>
      </div>

      {/* Per-Group Independent SRS Buckets */}
      <div style={{ marginBottom: '1.75rem' }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'baseline',
            marginBottom: '0.9rem',
          }}
        >
          <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.65rem' }}>
            Your Study Groups ({groups.length})
          </h2>
          <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
            Each bucket has its own independent Lessons & Reviews
          </span>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '1rem' }}>
          {groups.map((group) => {
            const groupItems = items.filter((i) => i.groupId === group.id);
            const spread = getSrsSpread(groupItems);
            const guruPlus = spread.guru + spread.master + spread.enlightened + spread.burned;
            const pct = spread.total > 0 ? Math.round((guruPlus / spread.total) * 100) : 0;

            return (
              <div key={group.id} className="glass-card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.4rem' }}>
                    <span
                      style={{
                        fontSize: '0.72rem',
                        textTransform: 'uppercase',
                        letterSpacing: '0.08em',
                        color: group.category === 'class' ? 'var(--tier-apprentice)' : 'var(--accent-periwinkle)',
                        fontWeight: 600,
                      }}
                    >
                      {group.jlptBadge ? `JLPT ${group.jlptBadge}` : group.category} •{' '}
                      {group.progressionMode === 'open' ? 'Open Bucket' : 'Leveled 90% Gate'}
                    </span>
                    {group.shareCode && (
                      <span style={{ fontSize: '0.72rem', color: 'var(--star-gold)', fontFamily: 'monospace' }}>
                        #{group.shareCode}
                      </span>
                    )}
                  </div>

                  <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '1.45rem' }}>{group.name}</h3>
                  <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', marginBottom: '0.5rem' }}>
                    {group.jpSubtitle}
                  </div>

                  <div className="progress-track">
                    <div className="progress-fill" style={{ width: `${pct}%` }} />
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '1rem' }}>
                    <span>{spread.total} words</span>
                    <span>{guruPlus} Guru+ ({pct}%)</span>
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.55rem' }}>
                  <button
                    className="btn btn-pink"
                    disabled={spread.lessons === 0}
                    onClick={() => onStartLessons(group.id)}
                  >
                    Lessons ({spread.lessons})
                  </button>
                  <button
                    className="btn btn-primary"
                    disabled={spread.reviewsDue === 0}
                    onClick={() => onStartReviews(group.id)}
                  >
                    Reviews ({spread.reviewsDue})
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Overall 5-Tier SRS Spread */}
      <div className="srs-spread-grid">
        {[
          { label: 'Apprentice', count: allSpread.apprentice, color: 'var(--tier-apprentice)', sub: 'Stages I–IV' },
          { label: 'Guru', count: allSpread.guru, color: 'var(--tier-guru)', sub: 'Stages I–II' },
          { label: 'Master', count: allSpread.master, color: 'var(--tier-master)', sub: '1 Month' },
          { label: 'Enlightened', count: allSpread.enlightened, color: 'var(--tier-enlightened)', sub: '4 Months' },
          { label: 'Burned', count: allSpread.burned, color: 'var(--tier-burned)', sub: 'Permanent' },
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
