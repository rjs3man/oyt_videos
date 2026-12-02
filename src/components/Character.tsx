import React from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";
import { C, STROKE } from "../brand/tokens";
import { jit, lerp, lerpPt, Pt, wobbleCircle, wobblePath, wobblePoly } from "../lib/anim";

export type Pose = "rest" | "talk" | "wave" | "thumbs" | "think" | "flail" | "sneeze";

export type CharacterProps = {
  /** tense: stiff raised shoulders, wide eyes. calm: relaxed and smiling. */
  mood: "tense" | "calm";
  /** Fine control between calm (0) and tense (1); defaults from mood. */
  tension?: number;
  pose?: Pose;
  /** Animate the mouth as if speaking. */
  talking?: boolean;
  /** 0–1: the small sweat drop. */
  sweat?: number;
  /** 0–1: a block of ice grows around them (the freeze gag). */
  ice?: number;
  /** -1..1: where the pupils look. */
  look?: number;
  /** 0–1 progress of the sneeze gag (pose "sneeze"): wind-up "ah…" until 0.6, then "CHOO". */
  sneeze?: number;
  /** Dressed for the corner office: collar and tie. */
  tie?: boolean;
};

/**
 * A gender-neutral stick figure, drawn in the 900×680 webcam coordinate space,
 * sitting behind a desk whose top edge is at y=590. Hand-drawn "boil" wobble.
 */
export const Character: React.FC<CharacterProps> = ({
  mood,
  tension,
  pose = "rest",
  talking = false,
  sweat = 0,
  ice = 0,
  look = 0,
  sneeze = 0,
  tie = false,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = tension ?? (mood === "tense" ? 0.85 : 0);
  const sec = frame / fps;
  const frozen = ice >= 0.98;

  // Breathing when calm, a nervous tremble when tense, still when frozen.
  const bob = frozen ? 0 : Math.sin(sec * Math.PI * 0.8) * 4 * (1 - t) + jit("trem", frame, 1.4 * t);
  const shiver = frozen ? jit("shiver", Math.floor(frame / 1) * 4, 4) : 0;

  const hx = 450;
  const sneezing = pose === "sneeze";
  const windUp = sneezing ? Math.min(1, sneeze / 0.6) : 0;
  const choo = sneezing && sneeze >= 0.6;
  const hy = 240 + t * 16 + bob - windUp * 14 * (choo ? 0 : 1) + (choo ? 18 * Math.max(0, 1 - (sneeze - 0.6) * 3) : 0);
  const headR = 80;
  // Stiff shoulders: tense = high and flat; calm = lower and sloped.
  const sy = 372 - t * 26 + bob;
  const slope = lerp(20, 0, t);
  const Ls: Pt = [398, sy + slope];
  const Rs: Pt = [502, sy + slope];
  const neck: Pt = [hx, hy + headR];

  const restCalmL: [Pt, Pt] = [[352, sy + 110], [326, 584]];
  const restTenseL: [Pt, Pt] = [[374, sy + 92], [432, sy + 168]];
  const mirror = ([x, y]: Pt): Pt => [900 - x, y];
  const restL: [Pt, Pt] = [lerpPt(restCalmL[0], restTenseL[0], t), lerpPt(restCalmL[1], restTenseL[1], t)];
  const restR: [Pt, Pt] = [mirror(restL[0]), mirror(restL[1])];

  let armL = restL;
  let armR = restR;
  let thumb = false;
  const w = Math.sin(sec * Math.PI * 5);
  if (pose === "talk") {
    armR = [[598, sy + 72], [648 + 14 * Math.sin(sec * 7), sy - 6 + 10 * Math.cos(sec * 5)]];
  } else if (pose === "wave") {
    armR = [[604, sy + 10], [660 + 26 * w, sy - 120]];
  } else if (pose === "thumbs") {
    armR = [[606, sy + 56], [612, sy - 24]];
    thumb = true;
  } else if (pose === "think") {
    armR = [[566, sy + 104], [486, hy + 70]];
  } else if (pose === "sneeze") {
    // Sneeze into the elbow.
    armL = choo ? [[402, hy + 70], [448, hy + 58]] : restL;
    armR = [[586, sy + 96], [520 + windUp * 10, hy + 70 - windUp * 20]];
  } else if (pose === "flail") {
    armL = [[322, sy - 40], [292 + 18 * w, sy - 150]];
    armR = [[578, sy - 40], [608 - 18 * w, sy - 150]];
  }

  const ink = { stroke: C.ink, strokeWidth: STROKE, strokeLinecap: "round", strokeLinejoin: "round", fill: "none" } as const;

  // Face
  const eyeL: Pt = [hx - 30, hy - 4];
  const eyeR: Pt = [hx + 30, hy - 4];
  const wide = t > 0.45 || ice > 0;
  const happy = !wide && (pose === "wave" || pose === "thumbs");
  const dart = wide && !frozen ? jit("dart", Math.floor(frame / 3) * 4, 4) : 0;
  const px = look * 5 + dart;

  const brow = (side: -1 | 1) => {
    const outer: Pt = [hx + side * 48, hy - (wide ? 30 : 36)];
    const inner: Pt = [hx + side * 16, hy - (wide ? 44 : 38)];
    return <path d={wobblePath(`brow${side}`, frame, [outer, inner], 1.2)} {...ink} strokeWidth={6} />;
  };

  let mouth: React.ReactNode;
  if (sneezing && !choo) {
    mouth = <ellipse cx={hx} cy={hy + 42} rx={10 + windUp * 6} ry={6 + windUp * 14} fill={C.ink} />;
  } else if (choo) {
    mouth = null;
  } else if (ice > 0.3) {
    mouth = <path d={wobbleCircle("mo", frame, hx, hy + 40, 10, 1)} {...ink} strokeWidth={6} />;
  } else if (talking) {
    const open = 4 + 11 * Math.abs(Math.sin(sec * 11));
    mouth = <ellipse cx={hx} cy={hy + 40} rx={15} ry={open} fill={C.ink} />;
  } else if (t > 0.45) {
    const pts: Pt[] = [-26, -15, -5, 5, 15, 26].map((dx, i) => [hx + dx, hy + 40 + (i % 2 === 0 ? -4 : 4)]);
    mouth = <path d={wobblePath("mz", frame, pts, 1)} {...ink} strokeWidth={6} />;
  } else {
    mouth = <path d={wobblePath("ms", frame, [[hx - 28, hy + 30], [hx, hy + 50], [hx + 28, hy + 30]], 1)} {...ink} strokeWidth={7} />;
  }

  const eye = (c: Pt, key: string) =>
    sneezing && sneeze > 0.35 ? (
      <path
        key={key}
        d={wobblePath(key, frame, [[c[0] - 13 * (key === "eL" ? 1 : -1), c[1] - 8], [c[0] + 13 * (key === "eL" ? 1 : -1), c[1]], [c[0] - 13 * (key === "eL" ? 1 : -1), c[1] + 8]], 1)}
        {...ink}
        strokeWidth={6}
      />
    ) : happy ? (
      <path key={key} d={wobblePath(key, frame, [[c[0] - 12, c[1] + 4], [c[0], c[1] - 8], [c[0] + 12, c[1] + 4]], 1)} {...ink} strokeWidth={6} />
    ) : wide ? (
      <g key={key}>
        <circle cx={c[0]} cy={c[1]} r={15} fill={C.bg} stroke={C.ink} strokeWidth={5} />
        <circle cx={c[0] + px} cy={c[1] + 1} r={6} fill={C.ink} />
      </g>
    ) : (
      <circle key={key} cx={c[0] + px * 0.5} cy={c[1]} r={8} fill={C.ink} />
    );

  const drop = Math.min(1, sweat);
  const dx = hx + 92;
  const dy = hy - 34 + drop * 22;

  // Ice block grows from the desk up.
  const iceTop = lerp(600, 118, Math.min(1, ice));

  return (
    <g transform={`translate(${shiver} 0)`}>
      {/* body */}
      <path d={wobblePath("body", frame, [neck, [hx, 470], [hx, 600]])} {...ink} />
      <path d={wobblePath("sh", frame, [Ls, [hx, sy], Rs])} {...ink} />
      {tie ? (
        <g>
          <path d={wobblePath("collarL", frame, [[hx - 30, sy - 4], [hx - 4, sy + 22]], 1)} {...ink} strokeWidth={7} />
          <path d={wobblePath("collarR", frame, [[hx + 30, sy - 4], [hx + 4, sy + 22]], 1)} {...ink} strokeWidth={7} />
          <path d={`M${hx - 10} ${sy + 14} L${hx + 10} ${sy + 14} L${hx + 6} ${sy + 30} L${hx - 6} ${sy + 30} Z`} fill={C.ink} />
          <path d={`M${hx - 6} ${sy + 30} L${hx + 6} ${sy + 30} L${hx + 16} ${sy + 118} L${hx} ${sy + 138} L${hx - 16} ${sy + 118} Z`} fill={C.teal} stroke={C.ink} strokeWidth={5} strokeLinejoin="round" />
        </g>
      ) : null}
      <path d={wobblePath("armL", frame, [Ls, armL[0], armL[1]])} {...ink} />
      <path d={wobblePath("armR", frame, [Rs, armR[0], armR[1]])} {...ink} />
      <circle cx={armL[1][0]} cy={armL[1][1]} r={11} fill={C.ink} />
      <circle cx={armR[1][0]} cy={armR[1][1]} r={11} fill={C.ink} />
      {thumb ? <path d={wobblePath("thumb", frame, [[armR[1][0], armR[1][1]], [armR[1][0] - 2, armR[1][1] - 34]])} {...ink} strokeWidth={10} /> : null}
      {/* head */}
      <path d={wobbleCircle("head", frame, hx, hy, headR, 2.2)} fill={C.bg} stroke={C.ink} strokeWidth={STROKE} />
      <path d={wobblePath("tuft", frame, [[hx - 8, hy - headR + 2], [hx + 8, hy - headR - 26], [hx + 26, hy - headR - 16]], 1.5)} {...ink} strokeWidth={7} />
      {brow(-1)}
      {brow(1)}
      {eye(eyeL, "eL")}
      {eye(eyeR, "eR")}
      {mouth}
      {/* stress marks */}
      {t > 0.6 && ice < 0.3 && Math.floor(frame / 6) % 2 === 0 ? (
        <g {...ink} strokeWidth={6}>
          <path d={wobblePath("s1", frame, [[hx - 96, hy - 96], [hx - 82, hy - 78]], 1)} />
          <path d={wobblePath("s2", frame, [[hx - 118, hy - 70], [hx - 98, hy - 62]], 1)} />
        </g>
      ) : null}
      {/* sweat drop */}
      {drop > 0 ? (
        <path
          d={`M${dx} ${dy - 24} Q${dx + 17} ${dy + 4} ${dx} ${dy + 12} Q${dx - 17} ${dy + 4} ${dx} ${dy - 24} Z`}
          fill={C.tealSoft}
          stroke={C.teal}
          strokeWidth={5}
          opacity={Math.min(1, drop * 3)}
        />
      ) : null}
      {/* the freeze */}
      {ice > 0 ? (
        <g>
          <path
            d={wobblePoly("ice", frame, [[262, 600], [262, iceTop + 16], [278, iceTop], [622, iceTop], [638, iceTop + 16], [638, 600]], 1.6)}
            fill={C.ice}
            stroke={C.teal}
            strokeWidth={7}
            strokeLinejoin="round"
          />
          {ice > 0.9 ? (
            <g stroke={C.bg} strokeWidth={9} strokeLinecap="round" opacity={0.9}>
              <path d={`M300 ${iceTop + 50} L300 ${iceTop + 120}`} />
              <path d={`M300 ${iceTop + 150} L300 ${iceTop + 172}`} />
              <path d={`M600 ${iceTop + 260} L600 ${iceTop + 360}`} />
            </g>
          ) : null}
        </g>
      ) : null}
    </g>
  );
};

/** The character on its own (for the end card), with a little desk. */
export const CharacterBadge: React.FC<CharacterProps & { size: number }> = ({ size, ...rest }) => (
  <svg viewBox="200 60 500 560" width={size} height={(size * 560) / 500} style={{ overflow: "visible" }}>
    <Character {...rest} />
    <path d="M220 596 L680 596" stroke={C.ink} strokeWidth={STROKE} strokeLinecap="round" />
  </svg>
);
