// What a student sees the moment a lesson is done: the win, then one clear next step.
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import LookAgain from './LookAgain';
import { lessonAfter, lessonNumber, type LessonRef } from '../../lib/lessonPath';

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
  const [lessons, setLessons] = useState<LessonRef[] | null>(null);
  const cardRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      const { data } = await supabase.from('hv_modules').select('id, code, title, emoji, slug');
      if (!cancelled) setLessons((data as LessonRef[] | null) ?? []);
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, []);

  // Bring the win to where the student is looking, for eyes and screen readers alike.
  useEffect(() => {
    if (!reward || !cardRef.current) return;
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    cardRef.current.focus({ preventScroll: true });
    cardRef.current.scrollIntoView({ block: 'center', behavior: calm ? 'auto' : 'smooth' });
  }, [reward]);

  const next = lessons ? lessonAfter(lessons, code) : null;
  const isLast = Boolean(lessons?.length) && !next;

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
      {isLast ? <p className="mt-4 text-gray-200">That was the last lesson. You made it to the end. 🏆</p> : null}

      <div className="mt-4">
        <Link to="/courses" className="text-sm text-purple-300 hover:text-purple-200 underline">
          {next ? 'Stop here for now' : 'Back to all lessons'}
        </Link>
      </div>
    </div>
  );
}
