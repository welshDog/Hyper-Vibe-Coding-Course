import { useEffect, useRef, useState, type ComponentPropsWithoutRef } from 'react';
import { Check, Copy } from 'lucide-react';

type Status = 'idle' | 'copied' | 'failed';

const LABEL: Record<Status, string> = {
  idle: 'Copy',
  copied: 'Copied',
  failed: 'Selected, now copy it',
};

// A lesson code box with a Copy button above the code, so it never covers a long line.
export default function CodeBox({ children }: ComponentPropsWithoutRef<'pre'>) {
  const preRef = useRef<HTMLPreElement>(null);
  const [status, setStatus] = useState<Status>('idle');

  useEffect(() => {
    if (status === 'idle') return;
    const timer = window.setTimeout(() => setStatus('idle'), status === 'copied' ? 2000 : 6000);
    return () => window.clearTimeout(timer);
  }, [status]);

  const copy = async () => {
    const pre = preRef.current;
    if (!pre) return;
    try {
      await navigator.clipboard.writeText((pre.textContent ?? '').replace(/\n$/, ''));
      setStatus('copied');
    } catch {
      // The browser said no, so select the code ready to copy by hand.
      window.getSelection()?.selectAllChildren(pre);
      setStatus('failed');
    }
  };

  return (
    <div className="my-4" data-testid="code-box">
      <div className="flex justify-end">
        <button
          type="button"
          onClick={copy}
          aria-label={status === 'idle' ? 'Copy code' : undefined}
          className={[
            'inline-flex min-h-9 items-center gap-1.5 rounded-lg border px-3 text-sm font-semibold outline-none focus-visible:ring-2 focus-visible:ring-purple-400',
            status === 'copied'
              ? 'border-emerald-400/50 text-emerald-300'
              : 'border-white/15 bg-white/5 text-gray-200 hover:border-purple-400/60 hover:text-white',
          ].join(' ')}
        >
          {status === 'copied' ? <Check size={15} strokeWidth={3} aria-hidden /> : <Copy size={15} aria-hidden />}
          {LABEL[status]}
        </button>
        <span className="sr-only" role="status">{status === 'idle' ? '' : LABEL[status]}</span>
      </div>
      <pre ref={preRef} className="!mb-0 !mt-1.5">{children}</pre>
    </div>
  );
}
