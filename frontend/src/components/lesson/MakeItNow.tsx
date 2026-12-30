// "Make it now": real code on one side, the page it makes on the other. Nothing to install.
// A lesson switches it on with a ```make-it-now code block, which holds the starting code.
import { useEffect, useMemo, useRef, useState } from 'react';
import { Check } from 'lucide-react';
import Confetti from './Confetti';

const SAVED_KEY = 'hfz-make-it-now';
const PRESSED = 'make-it-now:pressed';

// The plain parts of a page, kept out of the box so there is less to read.
const page = (code: string, before = '') => `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>My first page</title>
  <style>
    body { font-family: sans-serif; text-align: center; padding: 2rem 1rem; }
    button { font-size: 1.1rem; padding: 0.8rem 1.6rem; border: 0; border-radius: 1rem; cursor: pointer; }
  </style>
</head>
<body>
${before}${code}
</body>
</html>
`;

// Only in the preview: tells the lesson that their button was pressed.
// It goes before their code, so an unfinished tag can't swallow it.
const REPORT = `<script>addEventListener('click', (e) => { if (e.target.closest('button')) parent.postMessage('${PRESSED}', '*') })</script>\n`;

const heading = (code: string) => new DOMParser().parseFromString(code, 'text/html').querySelector('h1')?.textContent?.trim() ?? '';
const colour = (code: string) => /background(?:-color)?\s*:\s*([^;}]+)/i.exec(code)?.[1].trim().toLowerCase() ?? '';

function readSaved(): string | null {
  try {
    return localStorage.getItem(SAVED_KEY);
  } catch {
    return null;
  }
}

export default function MakeItNow({ starter }: { starter: string }) {
  const [code, setCode] = useState(() => readSaved() ?? starter);
  const [shown, setShown] = useState(code);
  const [pressed, setPressed] = useState(false);
  const [undo, setUndo] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const frameRef = useRef<HTMLIFrameElement>(null);

  // Wait for a short pause in the typing, so the page doesn't flicker on every key.
  useEffect(() => {
    const timer = window.setTimeout(() => setShown(code), 300);
    return () => window.clearTimeout(timer);
  }, [code]);

  useEffect(() => {
    try {
      if (code === starter) localStorage.removeItem(SAVED_KEY);
      else localStorage.setItem(SAVED_KEY, code);
    } catch {
      // Storage is off: the box still works, it just won't remember.
    }
  }, [code, starter]);

  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      if (e.source === frameRef.current?.contentWindow && e.data === PRESSED) setPressed(true);
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, []);

  const steps = useMemo(() => {
    const words = heading(shown);
    const paint = colour(shown);
    return [
      { label: 'Change the words', done: words !== '' && words !== heading(starter) },
      { label: 'Change the colour', done: paint !== colour(starter) && CSS.supports('color', paint) },
      { label: 'Press your button', done: pressed },
    ];
  }, [shown, starter, pressed]);
  const won = steps.every((s) => s.done);

  const type = (next: string) => {
    setCode(next);
    setUndo(null);
    setSaved(false);
  };

  const startAgain = () => {
    setUndo(code);
    setCode(starter);
    setPressed(false);
    setSaved(false);
  };

  const save = () => {
    const url = URL.createObjectURL(new Blob([page(code)], { type: 'text/html' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'my-first-page.html';
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
    setSaved(true);
  };

  const button = 'inline-flex min-h-11 items-center rounded-lg px-4 text-base font-semibold outline-none focus-visible:ring-2 focus-visible:ring-white';

  return (
    <div data-testid="make-it-now" className="not-prose my-6 rounded-2xl border border-purple-500/40 bg-white/5 p-4">
      <ol className="!m-0 !mb-4 flex !list-none flex-col gap-2 sm:flex-row sm:flex-wrap sm:gap-x-6 !p-0">
        {steps.map((s, i) => (
          <li key={s.label} aria-label={`${s.label}: ${s.done ? 'done' : 'to do'}`} className="!m-0 flex items-center gap-2 text-base text-gray-100">
            <span
              aria-hidden
              className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-sm font-bold ${s.done ? 'bg-emerald-400 text-black' : 'bg-white/15 text-white'}`}
            >
              {s.done ? <Check size={15} strokeWidth={3} /> : i + 1}
            </span>
            {s.label}
          </li>
        ))}
      </ol>

      <div className="grid gap-4 md:grid-cols-2">
        <label className="flex min-w-0 flex-col gap-1.5">
          <span className="text-sm font-semibold text-purple-200">Your code</span>
          <textarea
            value={code}
            onChange={(e) => type(e.target.value)}
            rows={16}
            spellCheck={false}
            autoCapitalize="off"
            autoComplete="off"
            autoCorrect="off"
            style={{ fontVariantLigatures: 'none' }}
            className="w-full flex-1 resize-y rounded-lg border border-white/15 bg-black/40 p-3 font-mono text-base leading-relaxed text-gray-100 outline-none focus-visible:ring-2 focus-visible:ring-purple-400"
          />
        </label>
        <div className="flex min-w-0 flex-col gap-1.5">
          <span className="text-sm font-semibold text-purple-200" aria-hidden>Your page</span>
          {/* No allow-same-origin: whatever is typed here can't touch the site or the account. */}
          <iframe
            ref={frameRef}
            title="Your page"
            sandbox="allow-scripts"
            srcDoc={page(shown, REPORT)}
            className="min-h-[18rem] w-full flex-1 rounded-lg border border-white/15 bg-white"
          />
        </div>
      </div>

      <div role="status">
        {won ? (
          <p className="mt-4 rounded-lg border border-emerald-500/40 bg-emerald-500/10 p-3 text-lg font-bold text-emerald-200">
            🎉 You just changed real code. You made this!
          </p>
        ) : null}
        {saved ? <p className="mt-3 text-base text-gray-100">Saved. Look in your Downloads for my-first-page.html and open it.</p> : null}
      </div>
      {won ? <Confetti /> : null}

      <div className="mt-4 flex flex-wrap gap-3">
        <button type="button" onClick={save} className={`${button} bg-purple-600 text-white hover:bg-purple-500`}>Save my page</button>
        {undo !== null ? (
          <button type="button" onClick={() => type(undo)} className={`${button} border border-white/20 text-gray-100 hover:text-white`}>Put mine back</button>
        ) : (
          <button type="button" onClick={startAgain} disabled={code === starter} className={`${button} border border-white/20 text-gray-100 hover:text-white disabled:opacity-50`}>
            Start again
          </button>
        )}
      </div>
    </div>
  );
}
