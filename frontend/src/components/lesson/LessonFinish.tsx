// What a student sees the moment a lesson is done: the win, then one clear next step.
import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { useCourseProgress } from '../../hooks/useCourseProgress';
import LookAgain from './LookAgain';
import { useMyPets } from '../../hooks/useMyPets';
import { lessonAfter, lessonNumber, nextUnfinished } from '../../lib/lessonPath';

export interface LessonReward {
  xp: number;
  coins: number;
  /** null when the lesson has no quiz. */
  score: number | null;
  /** The answers as handed in: the quiz on the page can still be clicked afterwards. */
  answers: Record<string, number | boolean>;
}

interface Props {
  moduleId: string;
  code: string;
  /** Set only when the lesson was finished just now; null on a return visit. */
  reward: LessonReward | null;
}

const NEXT_CLASS =
  'inline-flex items-center justify-center rounded-lg bg-purple-600 hover:bg-purple-500 transition-colors px-6 py-3 min-h-[52px] text-white text-lg font-semibold no-underline focus:outline-none focus-visible:ring-2 focus-visible:ring-white';

export default function LessonFinish({ moduleId, code, reward }: Props) {
  const { lessons, completions } = useCourseProgress();
  const { pets, loading: petsLoading, error: petsError } = useMyPets();
  const canHatch = !petsLoading && !petsError && pets.length === 0;
  const cardRef = useRef<HTMLDivElement | null>(null);

  // Bring the win to where the student is looking, for eyes and screen readers alike.
  useEffect(() => {
    if (!reward || !cardRef.current) return;
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    cardRef.current.focus({ preventScroll: true });
    cardRef.current.scrollIntoView({ block: 'center', behavior: calm ? 'auto' : 'smooth' });
  }, [reward]);

  // This lesson counts as done even if the list was read a moment before it was saved.
  const done = completions ? new Set([...completions.map((c) => c.module_id), moduleId]) : null;
  const next = lessons ? (done ? nextUnfinished(lessons, done, code) : lessonAfter(lessons, code)) : null;
  const allDone = Boolean(lessons?.length && done && !next);

  return (
    <div
      ref={cardRef}
      tabIndex={-1}
      data-testid="lesson-finish"
      className="mt-10 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 p-6 text-center focus:outline-none"
    >
      <h2 className="text-2xl font-bold text-white">
        {reward ? `🎉 Lesson ${lessonNumber(code)} done!` : `✅ You've finished lesson ${lessonNumber(code)}`}
      </h2>
      {reward ? (
        <p className="mt-2 text-lg font-semibold text-emerald-200">
          +{reward.xp} XP · 🪙 +{reward.coins} BROski$
        </p>
      ) : null}
      {reward && reward.score !== null ? (
        <p className="mt-1 text-gray-200">
          {reward.score === 100 ? 'Quiz: 100%. Every answer right! 🎯' : `Quiz: ${reward.score}%. That's a pass.`}
        </p>
      ) : null}
      {reward && reward.score !== null && reward.score < 100 ? <LookAgain moduleId={moduleId} answers={reward.answers} /> : null}

      {next ? (
        <div className="mt-6">
          <p className="mb-3 text-gray-200">
            Next up: {next.emoji ?? '📦'} {next.title}
          </p>
          <Link to={`/courses/${next.slug}`} className={NEXT_CLASS}>
            Start lesson {lessonNumber(next.code)} →
          </Link>
        </div>
      ) : null}
      {allDone ? (
        <div className="mt-6">
          <p className="mb-3 text-lg font-semibold text-white">🏆 That's all {lessons?.length} lessons. You finished the course!</p>
          <Link to="/courses/complete" className={NEXT_CLASS}>
            Get your certificate →
          </Link>
        </div>
      ) : null}

      {canHatch ? (
        <div className="mt-6 rounded-xl bg-white/5 border border-white/10 p-4">
          <p className="font-semibold text-white">🥚 You've earned a free pet!</p>
          <Link to="/pets" className="mt-1 inline-flex min-h-[44px] items-center text-purple-200 hover:text-white underline">
            Hatch it now
          </Link>
        </div>
      ) : null}

      <div className="mt-4">
        <Link to="/courses" className="text-sm text-purple-300 hover:text-purple-200 underline">
          {next ? 'Stop here for now' : 'Back to all lessons'}
        </Link>
      </div>
    </div>
  );
}
