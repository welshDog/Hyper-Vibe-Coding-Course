// Which lesson comes next. Lessons are ordered by the number in their code (M1, M2 … M30).

export interface LessonRef {
  id: string;
  code: string;
  title: string;
  emoji: string | null;
  slug: string;
}

export function lessonNumber(code: string): number {
  return Number(code.replace(/\D/g, ''));
}

export function inLessonOrder<T extends { code: string }>(lessons: T[]): T[] {
  return [...lessons].sort((a, b) => lessonNumber(a.code) - lessonNumber(b.code));
}

/** The lesson straight after this one, or null when this is the last. */
export function lessonAfter<T extends { code: string }>(lessons: T[], code: string): T | null {
  return inLessonOrder(lessons).find((l) => lessonNumber(l.code) > lessonNumber(code)) ?? null;
}

/** Where to go after finishing `code`: the next unfinished lesson, looping back to any skipped ones. */
export function nextUnfinished<T extends { id: string; code: string }>(lessons: T[], doneIds: Set<string>, code: string): T | null {
  const open = inLessonOrder(lessons).filter((l) => !doneIds.has(l.id));
  return open.find((l) => lessonNumber(l.code) > lessonNumber(code)) ?? open[0] ?? null;
}

/** The first lesson not finished yet, or null when all are done. */
export function firstUnfinished<T extends { id: string; code: string }>(lessons: T[], doneIds: Set<string>): T | null {
  return inLessonOrder(lessons).find((l) => !doneIds.has(l.id)) ?? null;
}
