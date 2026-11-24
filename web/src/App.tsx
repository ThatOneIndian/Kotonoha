import { useState } from 'react';
import { Starfield } from './components/Starfield';
import { getSrsSpread } from './domain/wanikaniSrs';
import { AnkiImportPage } from './pages/AnkiImportPage';
import { BrowsePage } from './pages/BrowsePage';
import { HomePage } from './pages/HomePage';
import { LessonSessionModal } from './pages/LessonSessionModal';
import { LevelsPage } from './pages/LevelsPage';
import { ReviewSessionModal } from './pages/ReviewSessionModal';
import { SettingsPage } from './pages/SettingsPage';
import { FlashcardProvider, useFlashcards } from './store/FlashcardContext';

type Tab = 'home' | 'levels' | 'browse' | 'anki' | 'settings';
type ActiveModal = 'none' | 'lessons' | 'reviews';

function AppShell() {
  const [activeTab, setActiveTab] = useState<Tab>('home');
  const [modal, setModal] = useState<ActiveModal>('none');
  const { items } = useFlashcards();
  const spread = getSrsSpread(items);

  return (
    <div className="app-shell">
      <Starfield />

      <header className="top-nav">
        <div className="brand">
          <span className="brand-title">Kotonoha</span>
          <span className="brand-jp">言の葉</span>
        </div>

        <nav className="nav-tabs" aria-label="Main Navigation">
          {(
            [
              ['home', 'Dashboard'],
              ['levels', 'Levels'],
              ['browse', 'Vocabulary'],
              ['anki', 'Anki Import'],
              ['settings', 'Settings'],
            ] as const
          ).map(([tab, label]) => (
            <button
              key={tab}
              className={`nav-tab ${activeTab === tab && modal === 'none' ? 'active' : ''}`}
              onClick={() => {
                setModal('none');
                setActiveTab(tab);
              }}
            >
              {label}
              {tab === 'home' && spread.reviewsDue > 0 && (
                <span className="pill-badge">{spread.reviewsDue}</span>
              )}
            </button>
          ))}
        </nav>
      </header>

      <main className="page-container">
        {modal === 'lessons' ? (
          <LessonSessionModal onClose={() => setModal('none')} />
        ) : modal === 'reviews' ? (
          <ReviewSessionModal onClose={() => setModal('none')} />
        ) : (
          <>
            {activeTab === 'home' && (
              <HomePage
                onStartLessons={() => setModal('lessons')}
                onStartReviews={() => setModal('reviews')}
                onOpenAnkiImport={() => setActiveTab('anki')}
              />
            )}
            {activeTab === 'levels' && <LevelsPage />}
            {activeTab === 'browse' && <BrowsePage />}
            {activeTab === 'anki' && (
              <AnkiImportPage onImported={() => setActiveTab('levels')} />
            )}
            {activeTab === 'settings' && <SettingsPage />}
          </>
        )}
      </main>
    </div>
  );
}

export default function App() {
  return (
    <FlashcardProvider>
      <AppShell />
    </FlashcardProvider>
  );
}
