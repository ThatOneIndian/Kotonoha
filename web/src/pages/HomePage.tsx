import { getDeckCounts } from '../domain/sm2';
import { useFlashcards } from '../store/FlashcardContext';

interface HomePageProps {
  onStartStudy: (deckId: string) => void;
  onNavigateDecks: () => void;
}

export function HomePage({ onStartStudy, onNavigateDecks }: HomePageProps) {
  const { cards, decks, reviewLogs, settings } = useFlashcards();
  const counts = getDeckCounts(cards);

  return (
    <section>
      <header className="page-header">
        <h1 className="page-title">Konbanwa, {settings.userName}</h1>
        <p className="page-subtitle">
          On-device Japanese spaced repetition • Hoshizora Web Shell
        </p>
      </header>

      <div className="stat-row">
        <div className="glass-card">
          <div className="stat-value" style={{ color: 'var(--accent-periwinkle)' }}>
            {counts.totalDue}
          </div>
          <div className="stat-label">Due Now</div>
        </div>
        <div className="glass-card">
          <div className="stat-value">{counts.newCount}</div>
          <div className="stat-label">New Cards</div>
        </div>
        <div className="glass-card">
          <div className="stat-value">{counts.masteredCount}</div>
          <div className="stat-label">Mastered</div>
        </div>
        <div className="glass-card">
          <div className="stat-value">{reviewLogs.length}</div>
          <div className="stat-label">Total Reviews</div>
        </div>
      </div>

      <div className="glass-card" style={{ marginBottom: '1.5rem' }}>
        <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.6rem', marginBottom: '0.5rem' }}>
          Daily Study Queue
        </h2>
        <p style={{ color: 'var(--text-secondary)', marginBottom: '1.15rem', fontSize: '0.95rem' }}>
          Review due cards across all {decks.length} decks using the Anki SM-2 scheduler.
        </p>
        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
          <button className="btn btn-primary" onClick={() => onStartStudy('all')}>
            Study All Due ({counts.totalDue})
          </button>
          <button className="btn" onClick={onNavigateDecks}>
            Browse Decks
          </button>
        </div>
      </div>
    </section>
  );
}
