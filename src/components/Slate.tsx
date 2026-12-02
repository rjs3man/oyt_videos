import React from "react";
import { Easing, useCurrentFrame, useVideoConfig } from "remotion";
import { C, headline } from "../brand/tokens";
import { ramp, timecode } from "../lib/anim";
import { Sfx } from "./Sfx";

/**
 * Film slate (clapperboard). The clapper claps shut at `clapAt` seconds.
 * `timecodeSec` is what the slate's timecode shows.
 */
export const Slate: React.FC<{
  text: string;
  timecodeSec: number;
  clapAt?: number;
  note?: string;
  style?: React.CSSProperties;
  /** Play the clap sound (off when the parent schedules its own claps). */
  sound?: boolean;
}> = ({ text, timecodeSec, clapAt = 0.3, note, style, sound = true }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const angle = ramp(frame, [Math.round((clapAt - 0.25) * fps), Math.round(clapAt * fps)], [-28, 0], Easing.in(Easing.cubic));
  const kick = ramp(frame, [Math.round(clapAt * fps), Math.round((clapAt + 0.2) * fps)], [1, 0]);
  const W = 300;
  const stripes = Array.from({ length: 7 }, (_, i) => i);
  return (
    <div style={{ position: "absolute", width: W, ...style }}>
      {sound ? <Sfx name="clap" at={clapAt} volume={0.55} /> : null}
      <svg viewBox="0 0 300 250" width={W} height={250} style={{ overflow: "visible", display: "block" }}>
        {/* clapper stick */}
        <g transform={`rotate(${angle} 8 66)`}>
          <clipPath id="stick">
            <rect x={4} y={34} width={292} height={36} rx={6} />
          </clipPath>
          <rect x={4} y={34} width={292} height={36} rx={6} fill={C.bg} />
          <g clipPath="url(#stick)">
            {stripes.map((i) => (
              <path key={i} d={`M${i * 48 - 10} 70 L${i * 48 + 14} 34 L${i * 48 + 38} 34 L${i * 48 + 14} 70 Z`} fill={C.ink} />
            ))}
          </g>
          <rect x={4} y={34} width={292} height={36} rx={6} fill="none" stroke={C.ink} strokeWidth={6} />
        </g>
        {/* board */}
        <rect x={4} y={74} width={292} height={172} rx={12} fill={C.ink} />
        {/* clap burst */}
        {kick > 0 ? (
          <g stroke={C.ink} strokeWidth={7} strokeLinecap="round" opacity={kick}>
            <line x1={310} y1={50} x2={310 + 34 * (1 - kick) + 10} y2={30 - 20 * (1 - kick)} />
            <line x1={316} y1={74} x2={350 + 20 * (1 - kick)} y2={74} />
            <line x1={-8} y1={50} x2={-30 - 20 * (1 - kick)} y2={30 - 20 * (1 - kick)} />
          </g>
        ) : null}
      </svg>
      <div
        style={{
          position: "absolute",
          top: 92,
          left: 0,
          width: W,
          textAlign: "center",
          color: C.bg,
          ...headline,
          fontSize: 58,
          lineHeight: 1,
        }}
      >
        {text}
      </div>
      <div
        style={{
          position: "absolute",
          top: 172,
          left: 0,
          width: W,
          textAlign: "center",
          color: C.tealSoft,
          fontFamily: "monospace",
          fontSize: 30,
          fontWeight: 700,
          letterSpacing: "0.04em",
        }}
      >
        {timecode(timecodeSec, fps)}
      </div>
      {note ? (
        <div
          style={{
            position: "absolute",
            top: 176,
            left: 310,
            padding: "6px 18px",
            borderRadius: 999,
            background: C.teal,
            color: C.bg,
            ...headline,
            fontSize: 34,
            whiteSpace: "nowrap",
          }}
        >
          {note}
        </div>
      ) : null}
    </div>
  );
};
