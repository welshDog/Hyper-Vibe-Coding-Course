// Badges, worked out from the lessons a student has finished. Nothing is saved,
// so they can't be missed or lost: finish the lesson and the badge is there.
import type { Completion } from '../hooks/useCourseProgress';
import type { LessonRef } from './lessonPath';

export interface Badge {
  name: string;
  emoji: string;
  how: string;
  earned: boolean;
}

/** The most days in a row, ever, with a finished lesson. */
function longestRun(completions: Completion[]): number {
  // Noon, so a clock change can't make two days look like three.
  const days = [...new Set(completions.map((c) => new Date(c.completed_at).setHours(12, 0, 0, 0)))].sort((a, b) => a - b);
  let run = 0;
  let best = 0;
  days.forEach((day, i) => {
    run = i > 0 && Math.round((day - days[i - 1]) / 86_400_000) === 1 ? run + 1 : 1;
    best = Math.max(best, run);
  });
  return best;
}

export function badgesFor(lessons: LessonRef[], completions: Completion[]): Badge[] {
  const real = new Set(lessons.map((l) => l.id));
  const mine = completions.filter((c) => real.has(c.module_id));
  const done = new Set(mine.map((c) => c.module_id)).size;
  const half = Math.ceil(lessons.length / 2);
  const run = longestRun(mine);
  return [
    { name: 'First Vibe', emoji: '⚡', how: 'Finish your first lesson', earned: done >= 1 },
    { name: 'Shipper', emoji: '🚀', how: 'Finish 3 lessons', earned: done >= 3 },
    { name: 'On a Roll', emoji: '📅', how: 'Finish a lesson 3 days in a row', earned: run >= 3 },
    { name: 'Halfway There', emoji: '🔥', how: `Finish ${half} lessons`, earned: lessons.length > 0 && done >= half },
    { name: 'Locked In', emoji: '👑', how: 'Finish a lesson 7 days in a row', earned: run >= 7 },
    { name: 'Hyper', emoji: '🏆', how: `Finish all ${lessons.length} lessons`, earned: lessons.length > 0 && done >= lessons.length },
  ];
}
