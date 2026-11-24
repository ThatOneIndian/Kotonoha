import { useFlashcards } from '../store/FlashcardContext';

export function SettingsPage() {
  const { settings, updateSettings, resetFactoryData } = useFlashcards();

  return (
    <section>
      <header className="page-header">
        <h1 className="page-title">Settings</h1>
        <p className="page-subtitle">Configure WaniKani lesson batches, level-unlock thresholds, and reset options.</p>
      </header>

      <div className="glass-card" style={{ display: 'flex', flexDirection: 'column', gap: '1.15rem' }}>
        <label style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span>Lesson Batch Size</span>
          <input
            type="number"
            min={1}
            max={25}
            value={settings.lessonBatchSize}
            onChange={(e) => updateSettings({ lessonBatchSize: Math.max(1, Number(e.target.value) || 5) })}
            style={{
              width: '85px',
              padding: '0.4rem 0.6rem',
              borderRadius: '8px',
              border: '1px solid var(--border-subtle)',
              background: 'var(--surface-elevated)',
              color: 'var(--text-primary)',
            }}
          />
        </label>

        <label style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span>Guru Threshold to Unlock Next Level (%)</span>
          <input
            type="number"
            min={50}
            max={100}
            value={Math.round(settings.guruUnlockThreshold * 100)}
            onChange={(e) => {
              const pct = Math.min(100, Math.max(50, Number(e.target.value) || 90));
              updateSettings({ guruUnlockThreshold: pct / 100 });
            }}
            style={{
              width: '85px',
              padding: '0.4rem 0.6rem',
              borderRadius: '8px',
              border: '1px solid var(--border-subtle)',
              background: 'var(--surface-elevated)',
              color: 'var(--text-primary)',
            }}
          />
        </label>

        <label style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span>Show Pitch Accent After Answering</span>
          <input
            type="checkbox"
            checked={settings.showPitchAccentInReview}
            onChange={(e) => updateSettings({ showPitchAccentInReview: e.target.checked })}
          />
        </label>

        <div style={{ paddingTop: '0.8rem', borderTop: '1px solid var(--border-subtle)' }}>
          <button className="btn" onClick={resetFactoryData}>
            Reset to Factory Vocabulary Levels
          </button>
        </div>
      </div>
    </section>
  );
}
