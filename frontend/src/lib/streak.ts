// How many days in a row someone has finished a lesson, in their own time zone.
// Yesterday still counts, so a streak isn't lost just because today has only started.

const dayNumber = (d: Date) => Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86_400_000);

export function lessonStreak(finishedAt: string[], now = new Date()): number {
  const days = new Set(finishedAt.map((iso) => dayNumber(new Date(iso))));
  const today = dayNumber(now);
  let day = days.has(today) ? today : today - 1;
  let streak = 0;
  while (days.has(day)) {
    streak += 1;
    day -= 1;
  }
  return streak;
}
