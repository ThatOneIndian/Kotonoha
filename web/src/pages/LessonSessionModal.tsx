import { useState } from 'react';
import { RubyText } from '../components/RubyText';
import { filterItemsByScope, isLessonAvailable } from '../domain/wanikaniSrs';
import { useFlashcards } from '../store/FlashcardContext';

interface LessonSessionModalProps {
  scope: 'global' | string;
  onClose: () => void;
}

export function LessonSessionModal({ scope, onClose }: LessonSessionModalProps) {
  const { items, groups, settings, completeLessonBatch } = useFlashcards();
  const scopeLabel =
    scope === 'global'
      ? 'Combined Active Groups'
      : groups.find((g) => g.id === scope)?.name ?? 'Study Group';

  const [batch] = useState(() =>
    filterItemsByScope(items, groups, scope)
      .filter(isLessonAvailable)
      .slice(0, settings.lessonBatchSize)
  );
  const [index, setIndex] = useState(0);
  const [completed, setCompleted] = useState(false);

  if (batch.length === 0) {
    return (
      <div className="glass-card" style={{ textAlign: 'center', padding: '3rem' }}>
        <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '2rem' }}>No Lessons Waiting</h2>
        <button className="btn btn-primary" style={{ marginTop: '1rem' }} onClick={onClose}>
          Return
        </button>
      </div>
    );
  }

  if (completed) {
    return (
      <div className="glass-card" style={{ textAlign: 'center', padding: '3rem' }}>
        <div style={{ color: 'var(--tier-apprentice)', fontSize: '0.85rem', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
          ▲ Apprentice I Unlocked
        </div>
        <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '2.2rem', margin: '0.5rem 0' }}>
          Lesson Batch Complete!
        </h2>
        <p style={{ color: 'var(--text-secondary)', marginBottom: '1.5rem' }}>
          {batch.length} vocabulary items in <strong>{scopeLabel}</strong> entered Apprentice I reviews (4h).
        </p>
        <button className="btn btn-primary" onClick={onClose}>
          Back
        </button>
      </div>
    );
  }

  const current = batch[index];

  return (
    <section>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1rem' }}>
        <span style={{ color: 'var(--tier-apprentice)', fontWeight: 600 }}>
          {scopeLabel} • Lesson {index + 1} of {batch.length}
        </span>
        <button className="btn" onClick={onClose}>
          Exit Lessons
        </button>
      </div>

      <div className="glass-card" style={{ padding: '2.5rem 2rem' }}>
        <div style={{ textAlign: 'center', marginBottom: '1.75rem' }}>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '0.5rem' }}>
            {current.partOfSpeech} • Unit {current.unitNumber}
          </div>
          <div style={{ fontSize: '3.4rem', fontWeight: 500 }}>
            <RubyText kanji={current.word} furigana={current.readings[0]} />
          </div>
          <div style={{ fontSize: '1.5rem', marginTop: '0.5rem', color: 'var(--accent-periwinkle)' }}>
            {current.meanings.join('; ')}
          </div>
        </div>

        <div style={{ display: 'grid', gap: '1rem', borderTop: '1px solid var(--border-subtle)', paddingTop: '1.25rem' }}>
          {current.usageNote && (
            <div>
              <div style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--text-muted)' }}>
                Class Usage / Expression Note
              </div>
              <p style={{ color: 'var(--star-gold)', marginTop: '0.25rem' }}>{current.usageNote}</p>
            </div>
          )}
          {current.meaningMnemonic && (
            <div>
              <div style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--text-muted)' }}>
                Mnemonic
              </div>
              <p style={{ color: 'var(--text-secondary)', marginTop: '0.25rem' }}>{current.meaningMnemonic}</p>
            </div>
          )}
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '2rem' }}>
          <button
            className="btn"
            disabled={index === 0}
            onClick={() => setIndex((i) => Math.max(0, i - 1))}
          >
            Previous
          </button>

          {index + 1 < batch.length ? (
            <button className="btn btn-pink" onClick={() => setIndex((i) => i + 1)}>
              Next Item →
            </button>
          ) : (
            <button
              className="btn btn-pink"
              onClick={() => {
                completeLessonBatch(batch.map((i) => i.id));
                setCompleted(true);
              }}
            >
              Unlock Reviews for Batch ({batch.length})
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
