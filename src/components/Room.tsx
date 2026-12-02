import React from "react";
import { interpolateColors, useCurrentFrame } from "remotion";
import { C, STROKE } from "../brand/tokens";
import { wobbleCircle, wobblePath, wobblePoly } from "../lib/anim";

/** The generic room behind the webcam view: window (day 1 → night 0), a shelf, the desk and a mug. */
export const Room: React.FC<{ daylight: number }> = ({ daylight }) => {
  const frame = useCurrentFrame();
  const ink = { stroke: C.ink, strokeWidth: STROKE, strokeLinecap: "round", strokeLinejoin: "round", fill: "none" } as const;
  const sky = interpolateColors(daylight, [0, 1], [C.ink, C.tealSoft]);
  const sunY = 130 + (1 - daylight) * 150;
  const moonY = 130 + daylight * 150;
  const steam = (i: number) => {
    const y0 = 500 - ((frame * 1.2 + i * 30) % 60);
    return wobblePath(`st${i}`, frame, [[740 + i * 26, y0], [732 + i * 26, y0 - 22], [744 + i * 26, y0 - 44]], 1.5);
  };
  return (
    <g>
      <rect x={0} y={0} width={900} height={680} fill={C.wall} />
      {/* window */}
      <clipPath id="win">
        <rect x={74} y={64} width={212} height={176} rx={8} />
      </clipPath>
      <rect x={74} y={64} width={212} height={176} rx={8} fill={sky} />
      <g clipPath="url(#win)">
        <path d={wobbleCircle("sun", frame, 222, sunY, 24, 1.5)} fill={C.bg} stroke={C.ink} strokeWidth={6} />
        <g stroke={C.ink} strokeWidth={5} strokeLinecap="round">
          {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
            const a = (i / 8) * Math.PI * 2 + frame * 0.01;
            return <line key={i} x1={222 + Math.cos(a) * 34} y1={sunY + Math.sin(a) * 34} x2={222 + Math.cos(a) * 46} y2={sunY + Math.sin(a) * 46} />;
          })}
        </g>
        <circle cx={140} cy={moonY} r={26} fill={C.bg} />
        <circle cx={152} cy={moonY - 8} r={22} fill={sky} />
        {[[230, 96], [250, 170], [196, 200], [110, 206]].map(([x, y], i) => (
          <circle key={i} cx={x} cy={y + (1 - daylight) * 0 + daylight * 200} r={Math.floor(frame / 8 + i) % 3 === 0 ? 3 : 4.5} fill={C.bg} />
        ))}
      </g>
      <path d={wobblePoly("winf", frame, [[74, 64], [286, 64], [286, 240], [74, 240]], 1.2, true)} {...ink} strokeWidth={8} />
      <path d={wobblePath("winv", frame, [[180, 64], [180, 240]], 1)} {...ink} strokeWidth={6} />
      <path d={wobblePath("winh", frame, [[74, 152], [286, 152]], 1)} {...ink} strokeWidth={6} />
      {/* shelf, books, plant */}
      <path d={wobblePath("shelf", frame, [[640, 214], [846, 214]], 1)} {...ink} strokeWidth={8} />
      <path d={wobblePoly("b1", frame, [[662, 212], [662, 140], [688, 140], [688, 212]], 1)} {...ink} strokeWidth={6} />
      <path d={wobblePoly("b2", frame, [[694, 212], [694, 156], [716, 156], [716, 212]], 1)} {...ink} strokeWidth={6} />
      <path d={wobblePoly("b3", frame, [[724, 212], [744, 150], [764, 156], [746, 212]], 1)} {...ink} strokeWidth={6} />
      <path d={wobblePoly("pot", frame, [[786, 212], [780, 172], [830, 172], [824, 212]], 1, true)} fill={C.tealSoft} {...{ stroke: C.ink, strokeWidth: 6, strokeLinejoin: "round" }} />
      <path d={wobblePath("lf1", frame, [[805, 172], [790, 140], [776, 128]], 1.2)} {...ink} strokeWidth={6} />
      <path d={wobblePath("lf2", frame, [[805, 172], [808, 136], [812, 112]], 1.2)} {...ink} strokeWidth={6} />
      <path d={wobblePath("lf3", frame, [[805, 172], [826, 146], [846, 136]], 1.2)} {...ink} strokeWidth={6} />
      {/* mug */}
      <g {...ink} strokeWidth={6} opacity={0.9}>
        <path d={steam(0)} />
        <path d={steam(1)} />
      </g>
    </g>
  );
};

/** Desk drawn in front of the character. */
export const Desk: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <g>
      <rect x={-10} y={592} width={920} height={100} fill={C.line} />
      <path d={wobblePath("desk", frame, [[-10, 592], [910, 592]], 1)} stroke={C.ink} strokeWidth={STROKE} strokeLinecap="round" />
      <path
        d={wobblePoly("mug", frame, [[724, 590], [722, 512], [800, 512], [798, 590]], 1, true)}
        fill={C.bg}
        stroke={C.ink}
        strokeWidth={7}
        strokeLinejoin="round"
      />
      <path d={wobblePath("mugh", frame, [[800, 530], [826, 536], [826, 562], [800, 568]], 1)} fill="none" stroke={C.ink} strokeWidth={7} strokeLinecap="round" />
    </g>
  );
};
