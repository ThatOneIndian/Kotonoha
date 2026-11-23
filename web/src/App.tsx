import { useState } from 'react';
import { Starfield } from './components/Starfield';
import { getDeckCounts } from './domain/sm2';
import { BrowsePage } from './pages/BrowsePage';
import { DecksPage } from './pages/DecksPage';
import { HomePage } from './pages/HomePage';
import { SettingsPage } from './pages/SettingsPage';
import { StudyModal } from './pages/StudyModal';
import { FlashcardProvider, useFlashcards } from './store/FlashcardContext';

type Tab = 'home' | 'decks' | 'browse' | 'settings';

function AppShell() {
  const [activeTab, setActiveTab] = useState<Tab>('home');
  const [studyDeckId, setStudyDeckId] = useState<string | null>(null);
  const { cards } = useFlashcards();
  const { totalDue } = getDeckCounts(cards);

  return (
    <div className="app-shell">
      <Starfield />

      <header className="top-nav">
        <div className="brand">
          <span className="brand-title">Kotonoha</span>
          <span className="brand-jp">言の葉</span>
        </div>

        <nav className="nav-tabs" aria-label="Main Navigation">
          <button
            className={`nav-tab ${activeTab === 'home' ? 'active' : ''}`}
            onClick={() => {
              setStudyDeckId(null);
              setActiveTab('home');
            }}
          >
            Home
          </button>
          <button
            className={`nav-tab ${activeTab === 'decks' ? 'active' : ''}`}
            onClick={() => {
              setStudyDeckId(null);
              setActiveTab('decks');
            }}
          >
            Decks
            {totalDue > 0 && <span className="due-badge">{totalDue > 99 ? '99+' : totalDue}</span>}
          </button>
          <button
            className={`nav-tab ${activeTab === 'browse' ? 'active' : ''}`}
            onClick={() => {
              setStudyDeckId(null);
              setActiveTab('browse');
            }}
          >
            Cards
          </button>
          <button
            className={`nav-tab ${activeTab === 'settings' ? 'active' : ''}`}
            onClick={() => {
              setStudyDeckId(null);
              setActiveTab('settings');
            }}
          >
            Settings
          </button>
        </nav>
      </header>

      <main className="page-container">
        {studyDeckId ? (
          <StudyModal deckId={studyDeckId} onClose={() => setStudyDeckId(null)} />
        ) : (
          <>
            {activeTab === 'home' && (
              <HomePage
                onStartStudy={(deckId) => setStudyDeckId(deckId)}
                onNavigateDecks={() => setActiveTab('decks')}
              />
            )}
            {activeTab === 'decks' && (
              <DecksPage onStartStudy={(deckId) => setStudyDeckId(deckId)} />
            )}
            {activeTab === 'browse' && <BrowsePage />}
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
