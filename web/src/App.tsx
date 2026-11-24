import { useState } from 'react';
import { Starfield } from './components/Starfield';
import { filterItemsByScope, getSrsSpread } from './domain/wanikaniSrs';
import { BrowsePage } from './pages/BrowsePage';
import { GroupsPage } from './pages/GroupsPage';
import { HomePage } from './pages/HomePage';
import { ImportPage } from './pages/ImportPage';
import { LessonSessionModal } from './pages/LessonSessionModal';
import { ReviewSessionModal } from './pages/ReviewSessionModal';
import { SettingsPage } from './pages/SettingsPage';
import { FlashcardProvider, useFlashcards } from './store/FlashcardContext';

type Tab = 'home' | 'groups' | 'browse' | 'import' | 'settings';
type ActiveSession =
  | { kind: 'none' }
  | { kind: 'lessons'; scope: 'global' | string }
  | { kind: 'reviews'; scope: 'global' | string };

function AppShell() {
  const [activeTab, setActiveTab] = useState<Tab>('home');
  const [session, setSession] = useState<ActiveSession>({ kind: 'none' });
  const { items, groups, syncStatus } = useFlashcards();
  const globalSpread = getSrsSpread(filterItemsByScope(items, groups, 'global'));

  return (
    <div className="app-shell">
      <Starfield />

      <header className="top-nav">
        <div className="brand">
          <span className="brand-title">Kotonoha</span>
          <span className="brand-jp">言の葉</span>
          <span
            style={{
              fontSize: '0.7rem',
              padding: '0.15rem 0.5rem',
              borderRadius: '999px',
              border: '1px solid var(--border-subtle)',
              color: syncStatus.mode === 'connected' ? 'var(--status-correct)' : 'var(--text-muted)',
            }}
          >
            {syncStatus.mode === 'connected' ? '● Supabase Ready' : '○ Local Mode'}
          </span>
        </div>

        <nav className="nav-tabs" aria-label="Main Navigation">
          {(
            [
              ['home', 'Dashboard'],
              ['groups', 'Groups'],
              ['browse', 'Vocabulary'],
              ['import', 'Import'],
              ['settings', 'Settings'],
            ] as const
          ).map(([tab, label]) => (
            <button
              key={tab}
              className={`nav-tab ${activeTab === tab && session.kind === 'none' ? 'active' : ''}`}
              onClick={() => {
                setSession({ kind: 'none' });
                setActiveTab(tab);
              }}
            >
              {label}
              {tab === 'home' && globalSpread.reviewsDue > 0 && (
                <span className="pill-badge">{globalSpread.reviewsDue}</span>
              )}
            </button>
          ))}
        </nav>
      </header>

      <main className="page-container">
        {session.kind === 'lessons' ? (
          <LessonSessionModal
            scope={session.scope}
            onClose={() => setSession({ kind: 'none' })}
          />
        ) : session.kind === 'reviews' ? (
          <ReviewSessionModal
            scope={session.scope}
            onClose={() => setSession({ kind: 'none' })}
          />
        ) : (
          <>
            {activeTab === 'home' && (
              <HomePage
                onStartLessons={(scope) => setSession({ kind: 'lessons', scope })}
                onStartReviews={(scope) => setSession({ kind: 'reviews', scope })}
                onOpenGroups={() => setActiveTab('groups')}
                onOpenImport={() => setActiveTab('import')}
              />
            )}
            {activeTab === 'groups' && (
              <GroupsPage
                onStartLessons={(groupId) => setSession({ kind: 'lessons', scope: groupId })}
                onStartReviews={(groupId) => setSession({ kind: 'reviews', scope: groupId })}
              />
            )}
            {activeTab === 'browse' && <BrowsePage />}
            {activeTab === 'import' && (
              <ImportPage onImported={() => setActiveTab('groups')} />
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
