import { level, session } from "@/content/session";

const total = session.reduce((sum, s) => sum + s.seconds, 0);

/** The whole workout as bars: width is time, height and colour are intensity. */
export function SessionChart({ caption }: { caption: string }) {
  const starts = session.map((_, i) => session.slice(0, i).reduce((sum, s) => sum + s.seconds, 0));
  return (
    <figure className="session">
      <svg viewBox={`0 0 ${total} 100`} preserveAspectRatio="none" aria-hidden="true">
        {session.map((s, i) => (
          <rect
            key={i}
            className={`zone-${s.zone}`}
            x={starts[i]}
            y={100 - level[s.zone] * 20}
            width={Math.max(s.seconds - 3, 2)}
            height={level[s.zone] * 20}
          />
        ))}
      </svg>
      <figcaption>{caption}</figcaption>
    </figure>
  );
}
