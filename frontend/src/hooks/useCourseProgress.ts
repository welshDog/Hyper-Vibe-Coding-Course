// Every lesson, plus which ones the signed-in student has finished.
import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { useAuthStore } from '../context/auth';
import type { LessonRef } from '../lib/lessonPath';

export interface Completion {
  module_id: string;
  completed_at: string;
  xp_awarded: number | null;
  coins_awarded: number | null;
}

interface Progress {
  userId: string;
  /** null when it could not be loaded, so nobody is told something untrue. */
  lessons: LessonRef[] | null;
  completions: Completion[] | null;
}

export function useCourseProgress() {
  const userId = useAuthStore((s) => s.user?.id);
  const [progress, setProgress] = useState<Progress | null>(null);

  useEffect(() => {
    if (!userId) return;
    let cancelled = false;
    async function load(id: string) {
      const [lessons, completions] = await Promise.all([
        supabase.from('hv_modules').select('id, code, title, emoji, slug'),
        supabase
          .from('module_completions')
          .select('module_id, completed_at, xp_awarded, coins_awarded')
          .eq('user_id', id),
      ]);
      if (cancelled) return;
      setProgress({
        userId: id,
        lessons: lessons.error ? null : (lessons.data as LessonRef[]),
        completions: completions.error ? null : (completions.data as Completion[]),
      });
    }
    void load(userId);
    return () => {
      cancelled = true;
    };
  }, [userId]);

  const current = progress && progress.userId === userId ? progress : null;
  return { loading: !current, lessons: current?.lessons ?? null, completions: current?.completions ?? null };
}
