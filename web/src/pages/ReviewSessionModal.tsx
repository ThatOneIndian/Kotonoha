import React, { useState } from 'react';
import { evaluateMeaning, evaluateReading, toHiragana } from '../domain/kana';
import { PromptKind, VocabItem } from '../domain/models';
import { filterItemsByScope, isReviewDue, STAGE_NAMES } from '../domain/wanikaniSrs';
import { useFlashcards } from '../store/FlashcardContext';

interface PromptTask {
  item: VocabItem;
  kind: PromptKind;
}

interface ReviewSessionModalProps {
  scope: 'global' | string;
  onClose: () => void;
}

export function ReviewSessionModal({ scope, onClose }: ReviewSessionModalProps) {
  const { items, groups, submitItemReview } = useFlashcards();
  const scopeLabel =
    scope === 'global'
      ? 'Combined Active Groups'
      : groups.find((g) => g.id === scope)?.name ?? 'Study Group';

  const [queue, setQueue] = useState<PromptTask[]>(() => {
    const dueItems = filterItemsByScope(items, groups, scope).filter((i) => isReviewDue(i));
    const tasks: PromptTask[] = [];
    for (const item of dueItems) {
      tasks.push({ item, kind: 'reading' }, { item, kind: 'meaning' });
    }
    return tasks;
  });

  const [completedHalf, setCompletedHalf] = useState<Record<string, number>>({});
  const [incorrectCounts, setIncorrectCounts] = useState<Record<string, number>>({});
  const [input, setInput] = useState('');
  const [shaking, setShaking] = useState(false);
  const [feedback, setFeedback] = useState<{
    status: 'idle' | 'correct' | 'wrong' | 'hint';
    message?: string;
    stageBanner?: string;
  }>({ status: 'idle' });

  const current = queue[0];

  if (!current) {
    return (
      <div className="glass-card" style={{ textAlign: 'center', padding: '3rem' }}>
        <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '2.2rem', marginBottom: '0.5rem' }}>
          {scopeLabel}: Reviews Complete!
        </h2>
        <p style={{ color: 'var(--text-secondary)', marginBottom: '1.5rem' }}>
          Every due Reading and Meaning prompt in this scope has been graded.
        </p>
        <button className="btn btn-primary" onClick={onClose}>
          Return
        </button>
      </div>
    );
  }

  const handleInputChange = (val: string) => {
    setInput(current.kind === 'reading' ? toHiragana(val, false) : val);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (feedback.status === 'correct' || feedback.status === 'wrong') {
      if (feedback.status === 'correct') {
        setQueue((q) => q.slice(1));
      } else {
        setQueue((q) => [...q.slice(1), q[0]]);
      }
      setInput('');
      setFeedback({ status: 'idle' });
      return;
    }

    const verdict =
      current.kind === 'reading'
        ? evaluateReading(input, current.item.readings)
        : evaluateMeaning(input, current.item.meanings, current.item.userSynonyms);

    if (verdict.kind === 'shake') {
      setShaking(true);
      setTimeout(() => setShaking(false), 350);
      setFeedback({ status: 'hint', message: verdict.hint });
      return;
    }

    if (verdict.kind === 'correct') {
      const halvesDone = (completedHalf[current.item.id] ?? 0) + 1;
      setCompletedHalf((prev) => ({ ...prev, [current.item.id]: halvesDone }));

      let stageBanner: string | undefined;
      if (halvesDone >= 2) {
        const mistakes = incorrectCounts[current.item.id] ?? 0;
        const transition = submitItemReview(current.item.id, mistakes);
        if (transition) {
          const arrow = transition.nextStage > transition.previousStage ? '▲' : '▼';
          stageBanner = `${arrow} ${STAGE_NAMES[transition.nextStage]}`;
        }
      }

      setFeedback({
        status: 'correct',
        message: verdict.closeMatch
          ? `Close enough! (${current.item.meanings.join('; ')}) — Press Enter`
          : 'Correct! Press Enter to continue.',
        stageBanner,
      });
    } else {
      setIncorrectCounts((prev) => ({
        ...prev,
        [current.item.id]: (prev[current.item.id] ?? 0) + 1,
      }));
      const expected =
        current.kind === 'reading'
          ? current.item.readings.join(' / ')
          : current.item.meanings.join('; ');
      setFeedback({
        status: 'wrong',
        message: `Expected: ${expected} — Press Enter to re-queue`,
      });
    }
  };

  return (
    <section>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1rem' }}>
        <span style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
          {scopeLabel} • Prompts Remaining: {queue.length}
        </span>
        <button className="btn" onClick={onClose}>
          Wrap Up
        </button>
      </div>

      <div className="glass-card" style={{ textAlign: 'center', padding: '2.75rem 2rem' }}>
        {feedback.stageBanner && (
          <div
            style={{
              display: 'inline-block',
              padding: '0.3rem 0.85rem',
              borderRadius: '999px',
              background: 'rgba(168, 85, 247, 0.22)',
              color: 'var(--tier-guru)',
              fontWeight: 600,
              fontSize: '0.85rem',
              marginBottom: '0.8rem',
            }}
          >
            {feedback.stageBanner}
          </div>
        )}

        <div style={{ fontSize: '3.6rem', fontWeight: 500, marginBottom: '1rem' }}>
          {current.item.word}
        </div>

        <div
          style={{
            padding: '0.55rem',
            borderRadius: '10px',
            marginBottom: '1.25rem',
            fontWeight: 600,
            letterSpacing: '0.06em',
            textTransform: 'uppercase',
            fontSize: '0.82rem',
            background:
              current.kind === 'reading'
                ? 'rgba(168, 85, 247, 0.22)'
                : 'rgba(124, 158, 248, 0.18)',
            color:
              current.kind === 'reading' ? 'var(--tier-guru)' : 'var(--accent-periwinkle)',
          }}
        >
          Vocabulary {current.kind === 'reading' ? 'Reading (かな)' : 'Meaning (English)'}
        </div>

        <form onSubmit={handleSubmit}>
          <input
            autoFocus
            className={`ime-input ${shaking ? 'shake' : ''}`}
            value={input}
            onChange={(e) => handleInputChange(e.target.value)}
            placeholder={current.kind === 'reading' ? '答え (type romaji → かな)' : 'Your response...'}
            style={{
              borderColor:
                feedback.status === 'correct'
                  ? 'var(--status-correct)'
                  : feedback.status === 'wrong'
                    ? 'var(--status-wrong)'
                    : undefined,
            }}
          />
        </form>

        {feedback.message && (
          <p
            style={{
              marginTop: '1rem',
              color:
                feedback.status === 'correct'
                  ? 'var(--status-correct)'
                  : feedback.status === 'wrong'
                    ? 'var(--status-wrong)'
                    : 'var(--star-gold)',
            }}
          >
            {feedback.message}
          </p>
        )}
      </div>
    </section>
  );
}
