import React from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";
import { C, headline, BODY_FONT } from "../brand/tokens";
import { ramp, wobbleCircle, wobblePath } from "../lib/anim";

/** The hidden question card: shows "?" on its back, then flips (flip 0→1) to the question. */
export const QuestionCard: React.FC<{ flip: number; text: string; label?: string; style?: React.CSSProperties }> = ({ flip, text, label = "QUESTION 1 OF 1", style }) => {
  const deg = flip * 180;
  const face: React.CSSProperties = {
    position: "absolute",
    inset: 0,
    borderRadius: 28,
    border: `7px solid ${C.ink}`,
    backfaceVisibility: "hidden",
    display: "flex",
    flexDirection: "column",
    justifyContent: "center",
    padding: "0 40px",
    boxSizing: "border-box",
  };
  return (
    <div style={{ position: "absolute", width: 640, height: 250, perspective: 1400, ...style }}>
      <div style={{ position: "absolute", inset: 0, transformStyle: "preserve-3d", transform: `rotateY(${deg}deg)` }}>
        <div style={{ ...face, background: C.tealSoft, alignItems: "center" }}>
          <div style={{ ...headline, fontSize: 150, color: C.teal, lineHeight: 1 }}>?</div>
        </div>
        <div style={{ ...face, background: C.bg, transform: "rotateY(180deg)" }}>
          <div style={{ ...headline, fontSize: 26, letterSpacing: "0.14em", color: C.teal, marginBottom: 12 }}>{label}</div>
          <div style={{ fontFamily: BODY_FONT, fontWeight: 700, fontSize: 44, lineHeight: 1.18, color: C.ink }}>{text}</div>
        </div>
      </div>
    </div>
  );
};

/** Empty thought bubble with a tumbleweed rolling through. Drawn in webcam (900×680) coordinates. */
export const ThoughtBubble: React.FC<{ show: number; roll: number }> = ({ show, roll }) => {
  const frame = useCurrentFrame();
  if (show <= 0) return null;
  const cx = 690;
  const cy = 128;
  const tx = 600 + roll * 190;
  const ink = { stroke: C.ink, strokeWidth: 7, strokeLinecap: "round", strokeLinejoin: "round" } as const;
  return (
    <g transform={`translate(${cx} ${cy}) scale(${show}) translate(${-cx} ${-cy})`}>
      <path d={wobbleCircle("tb3", frame, 560, 292, 9, 1)} fill={C.bg} {...ink} strokeWidth={6} />
      <path d={wobbleCircle("tb2", frame, 592, 250, 15, 1)} fill={C.bg} {...ink} strokeWidth={6} />
      <ellipse cx={cx} cy={cy} rx={170} ry={98} fill={C.bg} stroke={C.ink} strokeWidth={7} />
      <clipPath id="bubble">
        <ellipse cx={cx} cy={cy} rx={160} ry={88} />
      </clipPath>
      <g clipPath="url(#bubble)">
        {/* ground line */}
        <path d={wobblePath("gr", frame, [[540, 176], [840, 176]], 1)} {...ink} strokeWidth={4} opacity={0.4} fill="none" />
        {/* tumbleweed */}
        <g transform={`translate(${tx} ${150 - Math.abs(Math.sin(roll * Math.PI * 4)) * 26}) rotate(${roll * 720})`}>
          <path d={wobbleCircle("tw1", frame, 0, 0, 24, 3)} fill="none" {...ink} strokeWidth={5} />
          <path d={wobbleCircle("tw2", frame, 4, -3, 14, 3)} fill="none" {...ink} strokeWidth={4} />
          <path d={wobblePath("tw3", frame, [[-18, 8], [0, -14], [18, 10]], 2)} fill="none" {...ink} strokeWidth={4} />
        </g>
        {/* dust */}
        {[0, 1, 2].map((i) => (
          <circle key={i} cx={tx - 36 - i * 20} cy={170 - i * 2} r={5 - i} fill={C.inkFaint} />
        ))}
      </g>
    </g>
  );
};

/** Big headline in Mona Sans, wide and heavy. Words wrapped in *stars* get a teal scribble underline. */
export const Headline: React.FC<{ text: string; at?: number; top?: number; size?: number }> = ({ text, at = 0.08, top = 236, size = 86 }) /* at < 0: fully shown from frame 0 */ => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const p = at < 0 ? 1 : ramp(frame, [Math.round(at * fps), Math.round((at + 0.4) * fps)]);
  // Keep hyphenated words together ("mid-sentence") with an invisible word joiner.
  const parts = text.replace(/(\w)-(\w)/g, "$1-\u2060$2").split(/(\*[^*]+\*)/g).filter(Boolean);
  return (
    <div
      style={{
        position: "absolute",
        top,
        left: 90,
        right: 90,
        textAlign: "center",
        color: C.ink,
        ...headline,
        fontSize: size,
        lineHeight: 1.04,
        opacity: p,
        translate: `0px ${(1 - p) * 40}px`,
        textWrap: "balance",
      }}
    >
      {parts.map((part, i) =>
        part.startsWith("*") ? (
          <span key={i} style={{ position: "relative", display: "inline-block", color: C.teal, whiteSpace: "nowrap" }}>
            {part.slice(1, -1)}
            <svg
              viewBox="0 0 100 12"
              preserveAspectRatio="none"
              style={{ position: "absolute", left: 0, bottom: -4, width: "100%", height: 16, overflow: "visible" }}
            >
              <path
                d={wobblePath(`ul${i}`, frame, [[2, 8], [30, 4], [62, 9], [98, 4]], 1)}
                stroke={C.teal}
                strokeWidth={5}
                fill="none"
                strokeLinecap="round"
                pathLength={1}
                strokeDasharray="1 1"
                strokeDashoffset={1 - ramp(frame, [Math.round((at + 0.3) * fps), Math.round((at + 0.7) * fps)])}
              />
            </svg>
          </span>
        ) : (
          <span key={i}>{part}</span>
        ),
      )}
    </div>
  );
};

/** Small pill label, e.g. ◀◀ REWIND or PRACTICE. */
export const Chip: React.FC<{ text: string; filled?: boolean; style?: React.CSSProperties }> = ({ text, filled = true, style }) => (
  <div
    style={{
      position: "absolute",
      padding: "12px 26px",
      borderRadius: 999,
      background: filled ? C.teal : C.bg,
      color: filled ? C.bg : C.teal,
      border: `5px solid ${C.teal}`,
      ...headline,
      fontSize: 36,
      letterSpacing: "0.06em",
      whiteSpace: "nowrap",
      ...style,
    }}
  >
    {text}
  </div>
);

/** Rubber stamp (ink only). */
export const Stamp: React.FC<{ text: string; p: number; style?: React.CSSProperties }> = ({ text, p, style }) => (
  <div
    style={{
      position: "absolute",
      padding: "14px 30px",
      border: `8px solid ${C.ink}`,
      borderRadius: 18,
      color: C.ink,
      background: "rgba(247, 249, 250, 0.9)",
      ...headline,
      fontSize: 60,
      letterSpacing: "0.04em",
      whiteSpace: "nowrap",
      opacity: Math.min(1, p * 2),
      scale: String(1.45 - 0.45 * p),
      rotate: "-8deg",
      ...style,
    }}
  >
    {text}
  </div>
);

const LockIcon: React.FC<{ size: number }> = ({ size }) => (
  <svg viewBox="0 0 40 48" width={size} height={(size * 48) / 40}>
    <path d="M10 20 V13 a10 10 0 0 1 20 0 V20" fill="none" stroke={C.teal} strokeWidth={5} strokeLinecap="round" />
    <rect x={4} y={20} width={32} height={25} rx={6} fill={C.teal} />
    <circle cx={20} cy={31} r={3.5} fill={C.bg} />
  </svg>
);

/** Privacy line with a lock. */
export const LockBadge: React.FC<{ text: string; style?: React.CSSProperties }> = ({ text, style }) => (
  <div
    style={{
      position: "absolute",
      display: "flex",
      alignItems: "center",
      gap: 16,
      padding: "14px 30px 14px 22px",
      borderRadius: 999,
      background: C.bg,
      border: `5px solid ${C.ink}`,
      fontFamily: BODY_FONT,
      fontWeight: 800,
      fontSize: 42,
      color: C.ink,
      whiteSpace: "nowrap",
      ...style,
    }}
  >
    <LockIcon size={34} />
    {text}
  </div>
);

/** Playback scrubber with a speed chip, plus the self-review checklist ticking off. */
export const ReviewPanel: React.FC<{ progress: number; rate: string; items: string[]; ticked: number; style?: React.CSSProperties }> = ({
  progress,
  rate,
  items,
  ticked,
  style,
}) => (
  <div style={{ position: "absolute", width: 900, ...style }}>
    <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
      <svg viewBox="0 0 40 40" width={46} height={46}>
        <path d="M10 6 L34 20 L10 34 Z" fill={C.ink} strokeLinejoin="round" stroke={C.ink} strokeWidth={4} />
      </svg>
      <div style={{ position: "relative", flex: 1, height: 16, borderRadius: 999, background: C.line }}>
        <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: `${progress * 100}%`, borderRadius: 999, background: C.teal }} />
        <div
          style={{
            position: "absolute",
            left: `calc(${progress * 100}% - 18px)`,
            top: -10,
            width: 36,
            height: 36,
            borderRadius: 999,
            background: C.bg,
            border: `6px solid ${C.teal}`,
            boxSizing: "border-box",
          }}
        />
      </div>
      <div style={{ padding: "6px 18px", borderRadius: 999, background: C.tealSoft, color: C.teal, ...headline, fontSize: 36 }}>{rate}</div>
    </div>
    <div style={{ display: "grid", gridTemplateColumns: items.length === 4 ? "1fr 1fr" : "1fr 1fr 1fr", rowGap: 14, columnGap: 10, marginTop: 26 }}>
      {items.map((item, i) => {
        const on = Math.max(0, Math.min(1, ticked - i));
        return (
          <div key={item} style={{ display: "flex", alignItems: "center", gap: 12, fontFamily: BODY_FONT, fontWeight: 700, fontSize: 40, color: C.ink }}>
            <div
              style={{
                width: 40,
                height: 40,
                flex: "0 0 40px",
                borderRadius: 10,
                border: `5px solid ${on > 0 ? C.teal : C.ink}`,
                background: on > 0 ? C.teal : C.bg,
                boxSizing: "border-box",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <svg viewBox="0 0 24 24" width={26} height={26}>
                <path
                  d="M4 12.5 L10 18 L20 6"
                  fill="none"
                  stroke={C.bg}
                  strokeWidth={4}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  pathLength={1}
                  strokeDasharray="1 1"
                  strokeDashoffset={1 - on}
                />
              </svg>
            </div>
            {item}
          </div>
        );
      })}
    </div>
  </div>
);
