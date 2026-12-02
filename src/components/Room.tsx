import React from "react";
import { interpolateColors, useCurrentFrame } from "remotion";
import { C, STROKE } from "../brand/tokens";
import { wobbleCircle, wobblePath, wobblePoly } from "../lib/anim";

/** A corner office: floor-to-ceiling window onto a doodled city skyline, a tall plant. Daydream territory. */
const Office: React.FC = () => {
  const frame = useCurrentFrame();
  const buildings: [number, number, number][] = [
    [60, 120, 70], [140, 70, 60], [210, 150, 80], [300, 40, 70], [380, 110, 60], [450, 20, 90], [550, 90, 70], [630, 140, 60], [700, 60, 80], [790, 130, 60],
  ];
  return (
    <g>
      <rect x={0} y={0} width={900} height={680} fill={C.wall} />
      <rect x={30} y={24} width={840} height={420} rx={10} fill={C.tealSoft} />
      <clipPath id="officeWin">
        <rect x={30} y={24} width={840} height={420} rx={10} />
      </clipPath>
      <g clipPath="url(#officeWin)">
        <circle cx={760} cy={92} r={34} fill={C.bg} stroke={C.ink} strokeWidth={6} />
        {buildings.map(([x, top, w], i) => (
          <g key={i}>
            <path d={wobblePoly(`bld${i}`, frame, [[x, 450], [x, 160 + top], [x + w, 160 + top], [x + w, 450]], 1.2, true)} fill={C.bg} stroke={C.ink} strokeWidth={6} />
            {Array.from({ length: Math.floor((290 - top) / 34) }, (_, r) =>
              [0, 1].map((c) => (
                <rect key={`${r}-${c}`} x={x + 12 + c * (w / 2 - 6)} y={180 + top + r * 34} width={w / 2 - 22} height={14} rx={3} fill={(i + r + c) % 3 === 0 ? C.teal : C.line} opacity={0.8} />
              )),
            )}
          </g>
        ))}
      </g>
      <path d={wobblePoly("owin", frame, [[30, 24], [870, 24], [870, 444], [30, 444]], 1.2, true)} fill="none" stroke={C.ink} strokeWidth={9} strokeLinejoin="round" />
      <path d={wobblePath("omul1", frame, [[310, 24], [310, 444]], 1)} stroke={C.ink} strokeWidth={6} fill="none" />
      <path d={wobblePath("omul2", frame, [[590, 24], [590, 444]], 1)} stroke={C.ink} strokeWidth={6} fill="none" />
      {/* tall plant */}
      <path d={wobblePoly("opot", frame, [[96, 592], [88, 520], [152, 520], [144, 592]], 1, true)} fill={C.tealSoft} stroke={C.ink} strokeWidth={6} strokeLinejoin="round" />
      {[[-40, -120], [-10, -150], [25, -130], [45, -90], [-50, -70]].map(([dx, dy], i) => (
        <path key={i} d={wobblePath(`oleaf${i}`, frame, [[120, 520], [120 + dx * 0.5, 520 + dy * 0.6], [120 + dx, 520 + dy]], 1.5)} stroke={C.ink} strokeWidth={6} fill="none" strokeLinecap="round" />
      ))}
    </g>
  );
};

/** The generic room behind the webcam view: window (day 1 → night 0), a shelf, the desk and a mug. */
export const Room: React.FC<{ daylight: number; setting?: "home" | "office" }> = ({ daylight, setting = "home" }) => {
  const frame = useCurrentFrame();
  if (setting === "office") return <Office />;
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
export const Desk: React.FC<{ setting?: "home" | "office" }> = ({ setting = "home" }) => {
  const frame = useCurrentFrame();
  return (
    <g>
      <rect x={-10} y={592} width={920} height={100} fill={setting === "office" ? C.tealSoft : C.line} />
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
