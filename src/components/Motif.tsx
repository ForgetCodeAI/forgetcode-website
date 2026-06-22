import type { CSSProperties } from "react";
import type { Motif as MotifKind } from "../types";

type Variant = "card" | "small" | "figure";

const WAVE_PATH =
  "M6,120 C46,46 86,46 126,120 C166,194 206,194 246,120 C286,46 326,46 360,120";

const fill: CSSProperties = { position: "absolute", inset: 0, width: "100%", height: "100%" };

const STROKE: Record<Variant, { wave: number; graphLine: number; node: number }> = {
  card: { wave: 3.5, graphLine: 2, node: 9 },
  small: { wave: 5, graphLine: 3, node: 12 },
  figure: { wave: 3, graphLine: 2, node: 9 },
};

const MATRIX = [
  { x: 100, y: 28, o: 0.9 }, { x: 146, y: 28, o: 0.25 }, { x: 192, y: 28, o: 0.55 },
  { x: 100, y: 74, o: 0.25 }, { x: 146, y: 74, o: 0.75 }, { x: 192, y: 74, o: 0.9 },
  { x: 100, y: 120, o: 0.6 }, { x: 146, y: 120, o: 0.4 }, { x: 192, y: 120, o: 0.25 },
];

export default function Motif({
  kind,
  color = "#58C4DD",
  variant = "card",
}: {
  kind: MotifKind;
  color?: string;
  variant?: Variant;
}) {
  const sw = STROKE[variant];
  const c = { "--c": color } as CSSProperties;

  if (kind === "wave") {
    return (
      <svg viewBox="0 0 320 180" preserveAspectRatio="none" style={{ ...fill, ...c }}>
        <path
          d={WAVE_PATH}
          fill="none"
          stroke="var(--c)"
          strokeWidth={sw.wave}
          strokeLinecap="round"
          {...(variant === "figure"
            ? {
                strokeDasharray: 520,
                strokeDashoffset: 520,
                style: { animation: "sx-draw 5s ease-in-out infinite alternate" },
              }
            : {})}
        />
      </svg>
    );
  }

  if (kind === "graph") {
    return (
      <svg viewBox="0 0 320 180" style={{ ...fill, ...c }}>
        <g stroke="var(--c)" strokeWidth={sw.graphLine} opacity={0.5}>
          <line x1="68" y1="58" x2="158" y2="40" />
          <line x1="158" y1="40" x2="248" y2="78" />
          <line x1="68" y1="58" x2="118" y2="132" />
          <line x1="118" y1="132" x2="210" y2="142" />
          <line x1="210" y1="142" x2="248" y2="78" />
          <line x1="158" y1="40" x2="118" y2="132" />
        </g>
        <g fill="var(--c)">
          <circle cx="68" cy="58" r={sw.node} />
          <circle cx="158" cy="40" r={sw.node} />
          <circle cx="248" cy="78" r={sw.node} />
          <circle cx="118" cy="132" r={sw.node} />
          <circle cx="210" cy="142" r={sw.node} />
        </g>
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 320 180" style={{ ...fill, ...c }}>
      <g fill="var(--c)">
        {MATRIX.map((m, i) => (
          <rect key={i} x={m.x} y={m.y} width={38} height={38} rx={4} opacity={m.o} />
        ))}
      </g>
    </svg>
  );
}
