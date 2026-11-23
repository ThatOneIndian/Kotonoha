import { useFlashcards } from '../store/FlashcardContext';

export function SettingsPage() {
  const { settings, updateSettings, resetFactoryData } = useFlashcards();

  return (
    <section>
      <header className="page-header">
        <h1 className="page-title">Settings</h1>
        <p className="page-subtitle">Configure SM-2 scheduling, display preferences, and JSON backups.</p>
      </header>

      <div className="glass-card" style={{ display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
        <label style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span>Show Furigana on Front</span>
          <input
            type="checkbox"
            checked={settings.showFuriganaOnFront}
            onChange={(e) => updateSettings({ showFuriganaOnFront: e.target.checked })}
          />
        </label>

        <label style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span>Show Romaji on Answer</span>
          <input
            type="checkbox"
            checked={settings.showRomaji}
            onChange={(e) => updateSettings({ showRomaji: e.target.checked })}
          />
        </label>

        <label style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span>Daily New Card Limit</span>
          <input
            type="number"
            min={0}
            max={1000}
            value={settings.dailyNewLimit}
            onChange={(e) => updateSettings({ dailyNewLimit: Number(e.target.value) || 0 })}
            style={{
              width: '90px',
              padding: '0.4rem 0.6rem',
              borderRadius: '8px',
              border: '1px solid var(--border-subtle)',
              background: 'var(--surface-elevated)',
              color: 'var(--text-primary)',
            }}
          />
        </label>

        <div style={{ paddingTop: '0.75rem', borderTop: '1px solid var(--border-subtle)' }}>
          <button className="btn" onClick={resetFactoryData}>
            Reset to Factory Seed Decks
          </button>
        </div>
      </div>
    </section>
  );
}
