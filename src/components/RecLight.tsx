import React from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";
import { C, headline } from "../brand/tokens";

/** The small REC light: the only place recording red is used (besides the logo period). */
export const RecLight: React.FC<{ on: boolean; style?: React.CSSProperties }> = ({ on, style }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const lit = on && (frame / fps) % 1 < 0.62;
  return (
    <div
      style={{
        position: "absolute",
        display: "flex",
        alignItems: "center",
        gap: 14,
        padding: "10px 22px 10px 16px",
        borderRadius: 999,
        background: C.bg,
        border: `5px solid ${C.ink}`,
        ...style,
      }}
    >
      <div
        style={{
          width: 30,
          height: 30,
          borderRadius: 999,
          background: lit ? C.rec : C.line,
          boxShadow: lit ? `0 0 0 6px rgba(200, 40, 28, 0.18)` : "none",
        }}
      />
      <span style={{ ...headline, fontSize: 36, color: on ? C.ink : C.inkMuted }}>REC</span>
    </div>
  );
};
