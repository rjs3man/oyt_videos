import React from "react";
import { C, headline } from "../brand/tokens";
import { clock } from "../lib/anim";

/** Prep countdown ring in teal. `remaining` and `total` in seconds. */
export const PrepRing: React.FC<{ remaining: number; total: number; style?: React.CSSProperties }> = ({
  remaining,
  total,
  style,
}) => {
  const size = 190;
  const r = 78;
  const circ = 2 * Math.PI * r;
  const frac = Math.max(0, Math.min(1, remaining / total));
  return (
    <div style={{ position: "absolute", width: size, height: size, ...style }}>
      <svg viewBox="0 0 190 190" width={size} height={size}>
        <circle cx={95} cy={95} r={90} fill={C.bg} stroke={C.ink} strokeWidth={6} />
        <circle cx={95} cy={95} r={r} fill="none" stroke={C.tealSoft} strokeWidth={14} />
        <circle
          cx={95}
          cy={95}
          r={r}
          fill="none"
          stroke={C.teal}
          strokeWidth={14}
          strokeLinecap="round"
          strokeDasharray={`${circ * frac} ${circ}`}
          transform="rotate(-90 95 95)"
        />
      </svg>
      <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
        <div style={{ ...headline, fontSize: 52, color: C.teal, lineHeight: 1, fontVariantNumeric: "tabular-nums" }}>
          {clock(Math.ceil(remaining))}
        </div>
        <div style={{ ...headline, fontSize: 22, color: C.inkMuted, letterSpacing: "0.12em", marginTop: 6 }}>PREP</div>
      </div>
    </div>
  );
};

/** Answer timer pill: elapsed / limit. */
export const AnswerTimer: React.FC<{ elapsed: number; limit: number; style?: React.CSSProperties }> = ({
  elapsed,
  limit,
  style,
}) => (
  <div
    style={{
      position: "absolute",
      padding: "12px 26px",
      borderRadius: 999,
      background: C.ink,
      color: C.bg,
      ...headline,
      fontSize: 40,
      fontVariantNumeric: "tabular-nums",
      ...style,
    }}
  >
    {clock(Math.min(elapsed, limit))} <span style={{ color: C.line, fontWeight: 600 }}>/ {clock(limit)}</span>
  </div>
);
