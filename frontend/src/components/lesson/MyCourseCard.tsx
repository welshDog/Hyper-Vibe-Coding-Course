// The course, how far along the student is, and the one next thing to do.
// Used on the Dashboard and the Profile.
import { Link } from 'react-router-dom';
import type { useCourseProgress } from '../../hooks/useCourseProgress';
import { firstUnfinished, lessonNumber } from '../../lib/lessonPath';
import { HVZButton, HVZCard, HVZProgress } from '../ui/hvz';

export default function MyCourseCard({ loading, lessons, completions }: ReturnType<typeof useCourseProgress>) {
  if (loading) {
    return <div className="h-36 rounded-hfz-md border border-hfz-border-violet bg-hfz-midnight animate-pulse" />;
  }
  if (!lessons?.length || !completions) {
    return (
      <HVZCard padding={24}>
        <p className="m-0 text-base text-hfz-text-secondary">
          Couldn't load your lessons just now. Nothing is lost.{' '}
          <Link to="/courses" className="text-hfz-cyan underline">Go to your lessons</Link>
        </p>
      </HVZCard>
    );
  }

  const doneIds = new Set(completions.map((c) => c.module_id));
  const done = lessons.filter((l) => doneIds.has(l.id)).length;
  const next = firstUnfinished(lessons, doneIds);

  return (
    <div data-testid="my-course">
      <HVZCard padding={24} glow={next ? 'violet' : 'mint'}>
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <p className="m-0 text-sm font-semibold text-hfz-cyan">
              {!next ? 'All done' : done > 0 ? 'Carry on here' : 'Start here'}
            </p>
            <h3
              className="font-display font-bold text-2xl text-hfz-text-primary mt-1 mb-0"
              style={{ background: 'none', WebkitTextFillColor: 'unset' }}
            >
              {next ? `${next.emoji ?? '📦'} ${next.title}` : '🏆 You finished the whole course'}
            </h3>
          </div>
          <Link to={next ? `/courses/${next.slug}` : '/courses/complete'} className="no-underline shrink-0">
            <HVZButton variant="primary" size="lg">
              {next ? `Start lesson ${lessonNumber(next.code)} →` : 'See your certificate →'}
            </HVZButton>
          </Link>
        </div>
        <div className="mt-5">
          <HVZProgress value={done} max={lessons.length} gradient="mint" ariaLabel="Lessons finished" />
          <p className="mt-2 mb-0 text-sm text-hfz-text-secondary">
            {done} of {lessons.length} lessons finished
          </p>
        </div>
      </HVZCard>
    </div>
  );
}
