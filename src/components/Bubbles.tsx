import React from "react";
import { useCurrentFrame } from "remotion";
import { BODY_FONT, C, HEAD_FONT } from "../brand/tokens";
import { ramp, wobbleCircle, wobblePath, wobblePoly } from "../lib/anim";
import { ThoughtBubble } from "./Bits";

// All bubbles draw in the webcam's 900×680 SVG space, to the right of the head.

export type BubbleKind = "tumbleweed" | "question" | "crickets" | "ramble" | "bullets";

const ink = { stroke: C.ink, strokeWidth: 7, strokeLinecap: "round", strokeLinejoin: "round" } as const;

/** Speech bubble: a rounded box with a tail pointing at the mouth. */
const SpeechBox: React.FC<{ x: number; y: number; w: number; h: number; seed: string; children?: React.ReactNode }> = ({ x, y, w, h, seed, children }) => {
  const frame = useCurrentFrame();
  return (
    <g>
      <path
        d={wobblePoly(seed, frame, [[x + 24, y], [x + w - 24, y], [x + w, y + 24], [x + w, y + h - 24], [x + w - 24, y + h], [x + 70, y + h], [x - 20, y + h + 40], [x + 34, y + h], [x + 24, y + h], [x, y + h - 24], [x, y + 24]], 1.4, true)}
        fill={C.bg}
        {...ink}
      />
      {children}
    </g>
  );
};

const RAMBLE = ["So, basically…", "and also…", "which reminds me…", "oh, and one more…", "anyway, so…", "wait, where was I…", "and another thing…", "so, um…"];

/** Ramble: the bubble keeps filling, line after line, older lines scrolling off the top. */
const Ramble: React.FC<{ p: number }> = ({ p }) => {
  const x = 548;
  const y = 64;
  const w = 334;
  const h = 236;
  const lineH = 48;
  const shown = 1 + p * (RAMBLE.length - 1); // fractional: the newest line slides in
  const n = Math.floor(shown);
  const slide = shown - n;
  const scroll = Math.max(0, shown - 4) * lineH;
  return (
    <SpeechBox x={x} y={y} w={w} h={h} seed="ramble">
      <clipPath id="rambleClip">
        <rect x={x + 8} y={y + 10} width={w - 16} height={h - 20} />
      </clipPath>
      <g clipPath="url(#rambleClip)">
        {RAMBLE.slice(0, Math.min(RAMBLE.length, n + 1)).map((t, i) => (
          <text
            key={t}
            x={x + 22}
            y={y + 52 + i * lineH - scroll}
            fontFamily={BODY_FONT}
            fontWeight={800}
            fontSize={29}
            fill={i >= n - 1 ? C.teal : C.ink}
            opacity={i === n ? slide : 1}
          >
            {t}
          </text>
        ))}
      </g>
    </SpeechBox>
  );
};

/** Bullets: three clear points tick in, one by one. */
const Bullets: React.FC<{ p: number }> = ({ p }) => {
  const frame = useCurrentFrame();
  return (
    <SpeechBox x={560} y={40} w={320} h={210} seed="bullets">
      {[0, 1, 2].map((i) => {
        const on = Math.max(0, Math.min(1, p * 3.4 - i));
        const y = 92 + i * 56;
        return (
          <g key={i} opacity={on > 0 ? 1 : 0.25}>
            <circle cx={604} cy={y - 10} r={20} fill={on > 0 ? C.teal : C.line} />
            <text x={604} y={y} textAnchor="middle" fontFamily={HEAD_FONT} fontWeight={900} fontSize={26} fill={C.bg}>
              {i + 1}
            </text>
            <path
              d={wobblePath(`bl${i}`, frame, [[640, y - 10], [700, y - 14], [770, y - 8], [840 - i * 30, y - 12]], 1)}
              stroke={C.ink}
              strokeWidth={9}
              strokeLinecap="round"
              fill="none"
              pathLength={1}
              strokeDasharray="1 1"
              strokeDashoffset={1 - on}
            />
          </g>
        );
      })}
    </SpeechBox>
  );
};

/** Thought bubble with ? marks popping in. */
const Questions: React.FC<{ show: number; p: number }> = ({ show, p }) => {
  const frame = useCurrentFrame();
  const cx = 690;
  const cy = 128;
  return (
    <g transform={`translate(${cx} ${cy}) scale(${show}) translate(${-cx} ${-cy})`}>
      <path d={wobbleCircle("q3", frame, 560, 292, 9, 1)} fill={C.bg} {...ink} strokeWidth={6} />
      <path d={wobbleCircle("q2", frame, 592, 250, 15, 1)} fill={C.bg} {...ink} strokeWidth={6} />
      <ellipse cx={cx} cy={cy} rx={170} ry={98} fill={C.bg} stroke={C.ink} strokeWidth={7} />
      {[0, 1, 2].map((i) => {
        const on = Math.max(0, Math.min(1, p * 4 - i));
        return (
          <text
            key={i}
            x={610 + i * 80}
            y={160 - (i % 2) * 24}
            textAnchor="middle"
            fontFamily={HEAD_FONT}
            fontWeight={900}
            fontSize={90}
            fill={i === 1 ? C.teal : C.ink}
            opacity={on}
            transform={`rotate(${(i - 1) * 12} ${610 + i * 80} ${130})`}
          >
            ?
          </text>
        );
      })}
    </g>
  );
};

/** Thought bubble: "chirp… chirp…" (no one nods back). */
const Crickets: React.FC<{ show: number; p: number }> = ({ show, p }) => {
  const frame = useCurrentFrame();
  const cx = 690;
  const cy = 128;
  return (
    <g transform={`translate(${cx} ${cy}) scale(${show}) translate(${-cx} ${-cy})`}>
      <path d={wobbleCircle("c3", frame, 560, 292, 9, 1)} fill={C.bg} {...ink} strokeWidth={6} />
      <path d={wobbleCircle("c2", frame, 592, 250, 15, 1)} fill={C.bg} {...ink} strokeWidth={6} />
      <ellipse cx={cx} cy={cy} rx={170} ry={98} fill={C.bg} stroke={C.ink} strokeWidth={7} />
      {["chirp.", "chirp."].map((t, i) => (
        <text
          key={i}
          x={i === 0 ? 600 : 690}
          y={i === 0 ? 118 : 172}
          fontFamily={BODY_FONT}
          fontStyle="italic"
          fontWeight={800}
          fontSize={44}
          fill={C.inkMuted}
          opacity={ramp(frame, [0, 1], [0, 1]) * Math.max(0, Math.min(1, p * 3 - i))}
        >
          {t}
        </text>
      ))}
    </g>
  );
};

export const Bubble: React.FC<{ kind: BubbleKind; show: number; p: number }> = ({ kind, show, p }) => {
  if (show <= 0) return null;
  if (kind === "tumbleweed") return <ThoughtBubble show={show} roll={p} />;
  if (kind === "question") return <Questions show={show} p={p} />;
  if (kind === "crickets") return <Crickets show={show} p={p} />;
  const scale = (node: React.ReactNode) => <g opacity={Math.min(1, show * 1.5)}>{node}</g>;
  if (kind === "ramble") return scale(<Ramble p={p} />);
  return scale(<Bullets p={p} />);
};

/** "ACHOO!" burst next to the head (webcam coordinates). */
export const SneezeBurst: React.FC<{ p: number }> = ({ p }) => {
  const frame = useCurrentFrame();
  if (p <= 0) return null;
  const s = Math.min(1, p * 4);
  return (
    <g transform={`translate(706 128) scale(${0.6 + 0.4 * s}) rotate(-8)`} opacity={Math.min(1, (1.6 - p) * 2)}>
      {[0, 1, 2, 3, 4].map((i) => {
        const a = (-70 + i * 35) * (Math.PI / 180);
        return (
          <path
            key={i}
            d={wobblePath(`burst${i}`, frame, [[-190 + Math.cos(a) * 40, 60 + Math.sin(a) * 40], [-190 + Math.cos(a) * 80, 60 + Math.sin(a) * 80]], 1)}
            stroke={C.ink}
            strokeWidth={7}
            strokeLinecap="round"
          />
        );
      })}
      <text x={0} y={30} textAnchor="middle" fontFamily={HEAD_FONT} fontWeight={900} fontSize={80} fill={C.teal} stroke={C.bg} strokeWidth={10} paintOrder="stroke">
        ACHOO!
      </text>
    </g>
  );
};

/** Picture-in-picture tile of "the other side": just a camera lens. */
export const LensTile: React.FC<{ show: number }> = ({ show }) => {
  const frame = useCurrentFrame();
  if (show <= 0) return null;
  const x = 672;
  const y = 430;
  return (
    <g opacity={Math.min(1, show * 2)} transform={`translate(${x + 100} ${y + 75}) scale(${show}) translate(${-x - 100} ${-y - 75})`}>
      <rect x={x} y={y} width={200} height={150} rx={18} fill={C.ink} />
      <circle cx={x + 100} cy={y + 75} r={46} fill={C.bg} />
      <circle cx={x + 100} cy={y + 75} r={30} fill={C.ink} />
      <circle cx={x + 100} cy={y + 75} r={13} fill={C.teal} />
      <circle cx={x + 90} cy={y + 64} r={6 + (Math.floor(frame / 10) % 2)} fill={C.bg} />
      <rect x={x} y={y} width={200} height={150} rx={18} fill="none" stroke={C.ink} strokeWidth={7} />
    </g>
  );
};
