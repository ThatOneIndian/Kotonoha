import { isSupabaseConfigured } from '../lib/supabase';
import { useFlashcards } from '../store/FlashcardContext';

export function SettingsPage() {
  const { settings, syncStatus, syncWithSupabase, updateSettings, resetFactoryData } =
    useFlashcards();

  return (
    <section>
      <header className="page-header">
        <h1 className="page-title">Settings & Supabase Sync</h1>
        <p className="page-subtitle">
          Manage cloud synchronization, shareable class groups, and SRS batch preferences.
        </p>
      </header>

      {/* Supabase Cloud Sync Card */}
      <div className="glass-card" style={{ marginBottom: '1.25rem', display: 'grid', gap: '0.75rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
          <div>
            <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.5rem' }}>
              Supabase Cloud Sync
            </h2>
            <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary)', marginTop: '0.2rem' }}>
              {syncStatus.message}
            </p>
          </div>
          <button
            className="btn btn-primary"
            disabled={!isSupabaseConfigured}
            onClick={syncWithSupabase}
          >
            {isSupabaseConfigured ? 'Sync Now' : 'Set VITE_SUPABASE_URL'}
          </button>
        </div>
        <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
          Schema & RLS policies are located in <code>supabase/migrations/001_kotonoha_groups_and_srs.sql</code>.
          Classmates sharing a group code (like <code>JAPN3001-L6</code>) share vocabulary items while keeping private SRS stages.
        </p>
      </div>

      {/* SRS Preferences */}
      <div className="glass-card" style={{ display: 'flex', flexDirection: 'column', gap: '1.15rem' }}>
        <label style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span>Lesson Batch Size</span>
          <input
            type="number"
            min={1}
            max={25}
            value={settings.lessonBatchSize}
            onChange={(e) =>
              updateSettings({ lessonBatchSize: Math.max(1, Number(e.target.value) || 5) })
            }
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
          <span>Guru Threshold for Leveled Groups (%)</span>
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

        <div style={{ paddingTop: '0.8rem', borderTop: '1px solid var(--border-subtle)' }}>
          <button className="btn" onClick={resetFactoryData}>
            Reset to Factory Groups (JAPN 3001 Lesson 6 + JLPT N5/N3)
          </button>
        </div>
      </div>
    </section>
  );
}
