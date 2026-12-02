import React from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";
import { C } from "../brand/tokens";
import { pop } from "../lib/anim";

/** Four corner brackets that snap in to frame the shot. Decorative, so they may sit near the edges. */
export const Viewfinder: React.FC<{ inset?: number; top?: number; bottom?: number; at?: number }> = ({
  inset = 56,
  top = 120,
  bottom = 1700,
  at = 0.15,
}) => {
  const frame = useCurrentFrame();
  const { fps, width } = useVideoConfig();
  const p = pop(frame, fps, at, 14);
  const out = (1 - p) * 70;
  const len = 96;
  const s = 10;
  const corner = (x: number, y: number, dx: number, dy: number, key: string) => (
    <path
      key={key}
      d={`M${x + dx * out} ${y + dy * out - dy * len} L${x + dx * out} ${y + dy * out} L${x + dx * out - dx * len} ${y + dy * out}`}
      fill="none"
      stroke={C.ink}
      strokeWidth={s}
      strokeLinecap="round"
      strokeLinejoin="round"
      opacity={Math.min(1, p * 1.5)}
    />
  );
  const r = width - inset;
  return (
    <svg style={{ position: "absolute", inset: 0 }} width={width} height={1920} viewBox={`0 0 ${width} 1920`}>
      {corner(inset, top, -1, -1, "tl")}
      {corner(r, top, 1, -1, "tr")}
      {corner(inset, bottom, -1, 1, "bl")}
      {corner(r, bottom, 1, 1, "br")}
    </svg>
  );
};
