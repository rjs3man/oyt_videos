import React from "react";
import { C } from "../brand/tokens";
import { Character, CharacterProps } from "./Character";
import { Desk, Room } from "./Room";

export const FRAME_W = 900;
export const FRAME_H = 680;

/**
 * The webcam view: a rounded frame with the room, the character and the desk.
 * `overlay` is drawn in the same 900×680 SVG space on top (thought bubble, etc.).
 */
export const WebcamFrame: React.FC<{
  character: CharacterProps;
  daylight?: number;
  setting?: "home" | "office";
  overlay?: React.ReactNode;
  style?: React.CSSProperties;
  children?: React.ReactNode;
}> = ({ character, daylight = 1, setting = "home", overlay, style, children }) => (
  <div
    style={{
      position: "absolute",
      width: FRAME_W,
      height: FRAME_H,
      borderRadius: 40,
      border: `9px solid ${C.ink}`,
      overflow: "hidden",
      background: C.wall,
      boxSizing: "content-box",
      ...style,
    }}
  >
    <svg viewBox={`0 0 ${FRAME_W} ${FRAME_H}`} width={FRAME_W} height={FRAME_H} style={{ display: "block" }}>
      <Room daylight={daylight} setting={setting} />
      <Character {...character} />
      <Desk setting={setting} />
      {overlay}
    </svg>
    {children}
  </div>
);
