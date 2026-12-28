// The certificate itself. Light paper on purpose: it has to print well.
interface Props {
  name: string;
  lessons: number;
  finishedOn: string;
}

export default function CourseCertificate({ name, lessons, finishedOn }: Props) {
  return (
    <div
      id="course-certificate"
      data-testid="certificate"
      className="mx-auto w-full max-w-3xl rounded-2xl p-3"
      style={{ background: '#ffffff', color: '#1A0A2E' }}
    >
      <div className="rounded-xl px-6 py-8 text-center sm:px-12 sm:py-10" style={{ border: '3px solid #7B2FBE' }}>
        {/* The scribble that turns into steps: same drawing as the picture on shared links. */}
        <svg viewBox="730 40 430 440" className="mx-auto h-32 w-auto" fill="none" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path
            stroke="#7B2FBE"
            strokeWidth="9"
            d="M 742 112 C 860 40, 1010 60, 1000 150 S 800 250, 790 150 S 960 20, 1060 110 S 1010 290, 900 250 S 790 70, 920 70 S 1100 190, 1010 240 S 760 240, 830 130 S 1030 110, 1040 200 S 930 310, 850 290 C 790 276, 770 330, 770 372 L 770 452 L 862 452 L 862 412 L 954 412 L 954 372 L 1046 372 L 1046 332 L 1128 332"
          />
          <circle cx="1128" cy="332" r="24" fill="#0B8F5F" />
          <path d="M1117 333l8 8 15-16" stroke="#ffffff" strokeWidth="6" />
        </svg>
        <p className="mt-4 text-base font-semibold" style={{ color: '#7B2FBE' }}>
          Certificate of completion
        </p>
        <p className="mt-3 break-words font-display text-3xl font-bold sm:text-5xl">{name || 'Your name here'}</p>
        <p className="mx-auto mt-4 max-w-md text-lg">
          finished all {lessons} lessons of the <strong className="inline-block">Hyper Vibe Coding Course</strong>
        </p>
        <p className="mt-2 text-base">{finishedOn}</p>
        <p className="mt-6 text-sm" style={{ color: '#4A3B66' }}>
          Built for brains that build differently · hypervibe.online
        </p>
      </div>
    </div>
  );
}
