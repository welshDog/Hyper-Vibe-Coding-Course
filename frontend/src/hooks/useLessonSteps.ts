// Remembers, on this device, which step a student is on in each lesson and whether they prefer the whole page.
import { useCallback, useState } from 'react';

const VIEW_KEY = 'hfz-lesson-view';
const stepKey = (slug: string) => `hfz-lesson-step:${slug}`;

// Storage can be blocked (private windows, strict settings). The lesson must still work.
function read(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function write(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch {
    /* not remembered, still usable */
  }
}

export function useLessonSteps(slug: string, total: number) {
  const [saved, setSaved] = useState<{ slug: string; step: number } | null>(null);
  const [whole, setWholeState] = useState(() => read(VIEW_KEY) === 'whole');

  const wanted = saved?.slug === slug ? saved.step : Number(read(stepKey(slug))) || 0;
  // Clamped: a lesson can get shorter after someone saved their place.
  const step = Math.min(Math.max(0, Math.trunc(wanted)), Math.max(0, total - 1));

  const goTo = useCallback(
    (next: number) => {
      setSaved({ slug, step: next });
      write(stepKey(slug), String(next));
    },
    [slug],
  );

  const setWhole = useCallback((value: boolean) => {
    setWholeState(value);
    write(VIEW_KEY, value ? 'whole' : 'steps');
  }, []);

  return { step, goTo, whole, setWhole };
}
