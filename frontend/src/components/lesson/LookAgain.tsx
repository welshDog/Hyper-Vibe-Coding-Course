// The question a student missed, shown only after they have passed. A second look, not a telling-off.
import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';

interface Missed {
  id: string;
  prompt: string;
  your_answer: string | null;
  right_answer: string | null;
  explanation: string | null;
}

interface Props {
  moduleId: string;
  answers: Record<string, number | boolean>;
}

export default function LookAgain({ moduleId, answers }: Props) {
  const [missed, setMissed] = useState<Missed[]>([]);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      const { data, error } = await supabase.rpc('get_quiz_review', { p_module_id: moduleId, p_answers: answers });
      // An extra, so if it fails the celebration simply carries on without it.
      if (!cancelled && !error && Array.isArray(data)) setMissed(data as Missed[]);
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [moduleId, answers]);

  if (missed.length === 0) return null;

  return (
    <div data-testid="look-again" className="mx-auto mt-6 max-w-xl rounded-xl bg-black/30 border border-white/10 p-4 text-left">
      <h3 className="text-base font-semibold text-white">
        {missed.length === 1 ? '👀 One to look at again' : `👀 ${missed.length} to look at again`}
      </h3>
      {missed.map((m) => (
        <div key={m.id} className="mt-3 text-gray-200">
          <p className="font-semibold">{m.prompt}</p>
          {m.your_answer ? <p className="mt-2 text-sm text-gray-300">You picked: {m.your_answer}</p> : null}
          <p className="mt-1 text-sm font-semibold text-emerald-200">Right answer: {m.right_answer}</p>
          {m.explanation ? <p className="mt-2 text-sm">{m.explanation}</p> : null}
        </div>
      ))}
    </div>
  );
}
