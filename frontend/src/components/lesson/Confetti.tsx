// One short burst, CSS only. Not shown at all to people who ask for less motion.
const COLOURS = ['#A855F7', '#00D4FF', '#10F5A0', '#D946EF', '#FCD34D'];

// Fixed pattern instead of random, so re-rendering never makes the pieces jump.
const PIECES = Array.from({ length: 48 }, (_, i) => ({
  left: (i * 37) % 100,
  delay: ((i * 53) % 90) / 100,
  duration: 2.4 + ((i * 29) % 16) / 10,
  drift: ((i * 41) % 120) - 60,
  colour: COLOURS[i % COLOURS.length],
  round: i % 3 === 0,
}));

export default function Confetti() {
  return (
    <div aria-hidden data-testid="confetti" className="hfz-confetti pointer-events-none fixed inset-0 z-40 overflow-hidden">
      {PIECES.map((p, i) => (
        <span
          key={i}
          style={
            {
              left: `${p.left}%`,
              width: p.round ? 10 : 8,
              height: p.round ? 10 : 16,
              borderRadius: p.round ? '50%' : 2,
              background: p.colour,
              animationDelay: `${p.delay}s`,
              animationDuration: `${p.duration}s`,
              '--drift': `${p.drift}px`,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
}
