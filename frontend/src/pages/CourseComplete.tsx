// The end of the course: a real celebration and a certificate to keep.
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuthStore } from '../context/auth';
import { useCourseProgress } from '../hooks/useCourseProgress';
import { firstUnfinished, lessonNumber } from '../lib/lessonPath';
import Confetti from '../components/lesson/Confetti';
import CourseCertificate from '../components/lesson/CourseCertificate';
import { HVZButton } from '../components/ui/hvz';

const PLAIN_HEADING = { background: 'none', WebkitTextFillColor: 'unset' } as const;

export default function CourseComplete() {
  const user = useAuthStore((s) => s.user);
  const { loading, lessons, completions } = useCourseProgress();
  // null = not edited yet, so the account name shows as soon as it loads.
  const [typedName, setTypedName] = useState<string | null>(null);

  if (loading) {
    return <div className="mx-auto max-w-4xl px-4 py-16 text-hfz-text-secondary">Counting up your wins…</div>;
  }

  if (!lessons?.length || !completions) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16 text-center">
        <p className="text-hfz-text-primary">Couldn't load your progress just now. Nothing is lost.</p>
        <button type="button" onClick={() => window.location.reload()} className="mt-4 text-hfz-cyan underline">
          Try again
        </button>
      </div>
    );
  }

  const done = new Set(completions.map((c) => c.module_id));
  const next = firstUnfinished(lessons, done);

  if (next) {
    const left = lessons.filter((l) => !done.has(l.id)).length;
    return (
      <div className="mx-auto max-w-4xl px-4 py-16 text-center">
        <h1 className="font-display text-3xl font-bold text-hfz-text-primary" style={PLAIN_HEADING}>
          {left === 1 ? 'Just 1 lesson to go' : `${left} lessons to go`}
        </h1>
        <p className="mt-3 text-hfz-text-secondary">Your certificate will be waiting right here.</p>
        <Link to={`/courses/${next.slug}`} className="mt-6 inline-block no-underline">
          <HVZButton size="lg">Start lesson {lessonNumber(next.code)} →</HVZButton>
        </Link>
      </div>
    );
  }

  const mine = completions.filter((c) => lessons.some((l) => l.id === c.module_id));
  const xp = mine.reduce((sum, c) => sum + (c.xp_awarded ?? 0), 0);
  const coins = mine.reduce((sum, c) => sum + (c.coins_awarded ?? 0), 0);
  const last = Math.max(...mine.map((c) => Date.parse(c.completed_at)));
  const finishedOn = new Date(last).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
  const name = typedName ?? user?.full_name ?? '';

  return (
    <div className="bg-hfz-space-black min-h-screen px-4 py-12 sm:py-16">
      <Confetti />
      <div className="mx-auto max-w-4xl text-center">
        <p className="text-6xl" aria-hidden>
          🏆
        </p>
        <h1 className="mt-4 font-display text-4xl font-bold text-hfz-text-primary sm:text-6xl" style={PLAIN_HEADING}>
          You finished the whole course
        </h1>
        <p className="mx-auto mt-4 max-w-xl text-lg text-hfz-text-secondary">
          All {lessons.length} lessons. {xp.toLocaleString('en-GB')} XP and {coins.toLocaleString('en-GB')} BROski$ earned
          along the way. Nobody can take this one off you.
        </p>

        <div className="mt-10">
          <CourseCertificate name={name.trim()} lessons={lessons.length} finishedOn={finishedOn} />
        </div>

        <div className="mx-auto mt-6 max-w-md text-left">
          <label htmlFor="certificate-name" className="text-sm font-semibold text-hfz-text-primary">
            Name on your certificate
          </label>
          <input
            id="certificate-name"
            value={name}
            maxLength={60}
            autoComplete="off"
            onChange={(e) => setTypedName(e.target.value)}
            className="mt-2 w-full rounded-lg border border-white/20 bg-white/5 px-4 py-3 text-hfz-text-primary focus:outline-none focus:ring-2 focus:ring-hfz-cyan"
          />
          <p className="mt-2 text-sm text-hfz-text-secondary">Any name you like. It only changes the certificate.</p>
        </div>

        <div className="mt-6 flex flex-col items-center gap-4">
          <HVZButton size="lg" onClick={() => window.print()}>
            Print or save as PDF
          </HVZButton>
          <Link to="/courses" className="text-sm text-hfz-cyan underline">
            Back to all lessons
          </Link>
        </div>
      </div>
    </div>
  );
}
