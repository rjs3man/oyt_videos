import React from "react";
import { useCurrentFrame } from "remotion";
import { BODY_FONT, C, HEAD_FONT } from "../brand/tokens";
import { ramp, wobbleCircle, wobblePath, wobblePoly } from "../lib/anim";
import { ThoughtBubble } from "./Bits";

// All bubbles draw in the webcam's 900×680 SVG space, to the right of the head.

export type BubbleKind = "tumbleweed" | "question" | "crickets" | "ramble" | "bullets" | "office";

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
const Ramble: React.FC<{ p: number; lines?: string[] }> = ({ p, lines: custom }) => {
  const RAMBLE_LINES = custom && custom.length ? custom : RAMBLE;
  const x = 548;
  const y = 64;
  const w = 334;
  const h = 236;
  const lineH = 48;
  const shown = 1 + p * (RAMBLE_LINES.length - 1); // fractional: the newest line slides in
  const n = Math.floor(shown);
  const slide = shown - n;
  const scroll = Math.max(0, shown - 4) * lineH;
  return (
    <SpeechBox x={x} y={y} w={w} h={h} seed="ramble">
      <clipPath id="rambleClip">
        <rect x={x + 8} y={y + 10} width={w - 16} height={h - 20} />
      </clipPath>
      <g clipPath="url(#rambleClip)">
        {RAMBLE_LINES.slice(0, Math.min(RAMBLE_LINES.length, n + 1)).map((t, i) => (
          <text
            key={t}
            x={x + 22}
            y={y + 52 + i * lineH - scroll}
            fontFamily={BODY_FONT}
            fontWeight={800}
            fontSize={Math.min(29, (w - 44) / (t.length * 0.56))} // long custom lines shrink to fit the bubble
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

/** Thought bubble with the dream: a tiny city skyline. */
const OfficeDream: React.FC<{ show: number }> = ({ show }) => {
  const frame = useCurrentFrame();
  const cx = 690;
  const cy = 128;
  const b: [number, number, number][] = [[588, 60, 34], [626, 30, 30], [660, 75, 36], [700, 15, 32], [736, 50, 34], [774, 80, 30]];
  return (
    <g transform={`translate(${cx} ${cy}) scale(${show}) translate(${-cx} ${-cy})`}>
      <path d={wobbleCircle("od3", frame, 560, 292, 9, 1)} fill={C.bg} {...ink} strokeWidth={6} />
      <path d={wobbleCircle("od2", frame, 592, 250, 15, 1)} fill={C.bg} {...ink} strokeWidth={6} />
      <ellipse cx={cx} cy={cy} rx={170} ry={98} fill={C.tealSoft} stroke={C.ink} strokeWidth={7} />
      <clipPath id="odClip">
        <ellipse cx={cx} cy={cy} rx={160} ry={88} />
      </clipPath>
      <g clipPath="url(#odClip)">
        {b.map(([x, top, w], i) => (
          <g key={i}>
            <rect x={x} y={70 + top} width={w} height={140} fill={C.bg} stroke={C.ink} strokeWidth={5} />
            {[0, 1, 2].map((r) => (
              <rect key={r} x={x + 8} y={84 + top + r * 22} width={w - 16} height={9} rx={2} fill={(i + r) % 2 ? C.teal : C.line} />
            ))}
          </g>
        ))}
      </g>
    </g>
  );
};

/** Daydream clouds around the webcam frame (900×680 space). */
export const DreamClouds: React.FC<{ show: number }> = ({ show }) => {
  const frame = useCurrentFrame();
  if (show <= 0) return null;
  const puffs: [number, number, number][] = [];
  for (let x = 0; x <= 900; x += 90) puffs.push([x, -6, 46], [x + 45, 686, 46]);
  for (let y = 60; y <= 620; y += 90) puffs.push([-6, y, 44], [906, y + 45, 44]);
  return (
    <g opacity={show}>
      {puffs.map(([x, y, r], i) => (
        <path key={i} d={wobbleCircle(`dc${i}`, frame, x, y, r, 2)} fill={C.bg} stroke={C.line} strokeWidth={5} />
      ))}
    </g>
  );
};

export const Bubble: React.FC<{ kind: BubbleKind; show: number; p: number; lines?: string[] }> = ({ kind, show, p, lines }) => {
  if (show <= 0) return null;
  if (kind === "office") return <OfficeDream show={show} />;
  if (kind === "tumbleweed") return <ThoughtBubble show={show} roll={p} />;
  if (kind === "question") return <Questions show={show} p={p} />;
  if (kind === "crickets") return <Crickets show={show} p={p} />;
  const scale = (node: React.ReactNode) => <g opacity={Math.min(1, show * 1.5)}>{node}</g>;
  if (kind === "ramble") return scale(<Ramble p={p} lines={lines} />);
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

/** A doodled cat strolling across the desk, left to right (p 0→1), tail up, legs ticking. */
export const CatWalk: React.FC<{ p: number }> = ({ p }) => {
  const frame = useCurrentFrame();
  if (p <= 0 || p >= 1) return null;
  const x = -160 + p * 1220;
  const y = 588;
  const step = Math.sin(frame * 0.5);
  const bob = Math.abs(step) * 3;
  const ink2 = { stroke: C.ink, strokeWidth: 7, strokeLinecap: "round", strokeLinejoin: "round", fill: "none" } as const;
  return (
    <g transform={`translate(${x} ${y - bob})`}>
      {/* tail */}
      <path d={wobblePath("ctail", frame, [[-62, -70], [-92, -110], [-80, -150], [-60, -158]], 1.5)} {...ink2} strokeWidth={8} />
      {/* legs */}
      {[-48, -26, 30, 52].map((lx, i) => (
        <path key={i} d={`M${lx} -40 L${lx + (i % 2 === 0 ? 1 : -1) * step * 10} 0`} {...ink2} />
      ))}
      {/* body */}
      <path d={wobbleCircle("cbody", frame, 0, -62, 1, 0)} fill="none" />
      <ellipse cx={0} cy={-62} rx={70} ry={34} fill={C.bg} stroke={C.ink} strokeWidth={7} />
      {/* head */}
      <path d={wobbleCircle("chead", frame, 78, -96, 30, 1.5)} fill={C.bg} stroke={C.ink} strokeWidth={7} />
      <path d="M58 -116 L62 -146 L80 -124 Z" fill={C.bg} stroke={C.ink} strokeWidth={6} strokeLinejoin="round" />
      <path d="M84 -124 L102 -146 L102 -114 Z" fill={C.bg} stroke={C.ink} strokeWidth={6} strokeLinejoin="round" />
      <circle cx={72} cy={-98} r={4} fill={C.ink} />
      <circle cx={92} cy={-98} r={4} fill={C.ink} />
      <path d="M78 -88 Q82 -84 86 -88" {...ink2} strokeWidth={4} />
      {[-1, 1].map((d) => (
        <path key={d} d={`M${82 + d * 6} -90 L${82 + d * 34} ${-94 + d * 4}`} stroke={C.ink} strokeWidth={3} strokeLinecap="round" />
      ))}
    </g>
  );
};
