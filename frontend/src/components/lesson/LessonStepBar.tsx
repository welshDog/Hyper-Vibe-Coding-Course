// "Part 4 of 12" with a bar: always shows how far there is to go. Not "Step": lessons have their own numbered steps.
interface Props {
  step: number;
  total: number;
}

export default function LessonStepBar({ step, total }: Props) {
  return (
    <div className="mb-4">
      <p className="mb-2 text-sm font-semibold text-purple-200" aria-live="polite">
        Part {step + 1} of {total}
      </p>
      <div className="flex gap-1" aria-hidden>
        {Array.from({ length: total }, (_, i) => (
          <span key={i} className={`h-1.5 flex-1 rounded-full ${i <= step ? 'bg-emerald-400' : 'bg-white/15'}`} />
        ))}
      </div>
    </div>
  );
}
