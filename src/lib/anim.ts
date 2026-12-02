import { Easing, interpolate, random, spring } from "remotion";

/** Clamped interpolate with an ease-out by default. */
export const ramp = (
  frame: number,
  input: [number, number],
  output: [number, number] = [0, 1],
  easing: (t: number) => number = Easing.bezier(0.16, 1, 0.3, 1),
) =>
  interpolate(frame, input, output, {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing,
  });

/** Springy 0→1 starting at `at` (seconds). */
export const pop = (frame: number, fps: number, at: number, damping = 12) =>
  spring({ frame: frame - Math.round(at * fps), fps, config: { damping, mass: 0.6 } });

/** Stick-figure "boil": the drawing changes every BOIL frames, like hand-drawn animation. */
export const BOIL = 4;
export const jit = (seed: string, frame: number, amp: number) =>
  (random(`${seed}-${Math.floor(frame / BOIL)}`) - 0.5) * 2 * amp;

export type Pt = [number, number];

/** A hand-drawn line through points (smoothed, slightly wobbly). */
export const wobblePath = (seed: string, frame: number, pts: Pt[], amp = 1.8) => {
  const p = pts.map(([x, y], i): Pt => [x + jit(`${seed}${i}x`, frame, amp), y + jit(`${seed}${i}y`, frame, amp)]);
  let d = `M${p[0][0].toFixed(1)} ${p[0][1].toFixed(1)}`;
  if (p.length === 2) return `${d} L${p[1][0].toFixed(1)} ${p[1][1].toFixed(1)}`;
  for (let i = 1; i < p.length - 1; i++) {
    const mx = (p[i][0] + p[i + 1][0]) / 2;
    const my = (p[i][1] + p[i + 1][1]) / 2;
    d += ` Q${p[i][0].toFixed(1)} ${p[i][1].toFixed(1)} ${mx.toFixed(1)} ${my.toFixed(1)}`;
  }
  const last = p[p.length - 1];
  return `${d} L${last[0].toFixed(1)} ${last[1].toFixed(1)}`;
};

/** A hand-drawn closed circle. */
export const wobbleCircle = (seed: string, frame: number, cx: number, cy: number, r: number, amp = 2) => {
  const n = 16;
  const p: Pt[] = Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    const rr = r + jit(`${seed}${i}`, frame, amp);
    return [cx + Math.cos(a) * rr, cy + Math.sin(a) * rr];
  });
  let d = "";
  for (let i = 0; i < n; i++) {
    const cur = p[i];
    const next = p[(i + 1) % n];
    const mx = (cur[0] + next[0]) / 2;
    const my = (cur[1] + next[1]) / 2;
    d += i === 0 ? `M${mx.toFixed(1)} ${my.toFixed(1)}` : ` Q${cur[0].toFixed(1)} ${cur[1].toFixed(1)} ${mx.toFixed(1)} ${my.toFixed(1)}`;
  }
  const first = p[0];
  const m1: Pt = [(first[0] + p[1][0]) / 2, (first[1] + p[1][1]) / 2];
  return `${d} Q${first[0].toFixed(1)} ${first[1].toFixed(1)} ${m1[0].toFixed(1)} ${m1[1].toFixed(1)} Z`;
};

export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const lerpPt = (a: Pt, b: Pt, t: number): Pt => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];

/** mm:ss */
export const clock = (sec: number) => {
  const s = Math.max(0, Math.floor(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};

/** HH:MM:SS:FF film timecode. */
export const timecode = (sec: number, fps: number) => {
  const total = Math.max(0, sec);
  const f = Math.floor((total % 1) * fps);
  const s = Math.floor(total) % 60;
  const m = Math.floor(total / 60) % 60;
  const h = Math.floor(total / 3600);
  return [h, m, s, f].map((v) => String(v).padStart(2, "0")).join(":");
};

/** A hand-drawn polyline with straight segments (boxy shapes: windows, mugs, ice). */
export const wobblePoly = (seed: string, frame: number, pts: Pt[], amp = 1.6, closed = false) => {
  const p = pts.map(([x, y], i): Pt => [x + jit(`${seed}${i}x`, frame, amp), y + jit(`${seed}${i}y`, frame, amp)]);
  return p.map(([x, y], i) => `${i === 0 ? "M" : "L"}${x.toFixed(1)} ${y.toFixed(1)}`).join(" ") + (closed ? " Z" : "");
};
