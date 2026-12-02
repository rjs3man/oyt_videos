import React from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";
import { C, headline, BODY_FONT } from "../brand/tokens";
import { pop, ramp } from "../lib/anim";
import { CharacterBadge } from "./Character";
import { Headline } from "./Bits";
import { Sfx } from "./Sfx";

/** End card on off-white: the waving character, the wordmark (red period), a teal button and the URL. */
export const EndCard: React.FC<{ logo: string; button: string; url: string; note?: string; tagline?: string }> = ({ logo, button, url, note, tagline }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const a = pop(frame, fps, 0.05);
  const b = pop(frame, fps, 0.35);
  const c = ramp(frame, [Math.round(0.6 * fps), Math.round(0.9 * fps)]);
  const press = frame > 1.4 * fps && frame < 1.6 * fps ? 0.95 : 1;
  return (
    <>
      <Sfx name="ding" at={0.05} volume={0.25} />
      <Sfx name="pop" at={0.35} volume={0.35} />
      {tagline ? <Headline text={tagline} at={0.05} size={80} /> : null}
      <div style={{ position: "absolute", top: tagline ? 470 : 250, left: 0, right: 0, display: "flex", justifyContent: "center", scale: String(a) }}>
        <CharacterBadge mood="calm" pose="wave" size={tagline ? 250 : 360} />
      </div>
      <div
        style={{
          position: "absolute",
          top: tagline ? 780 : 690,
          left: 60,
          right: 60,
          textAlign: "center",
          ...headline,
          fontSize: 104,
          fontStretch: "108%",
          whiteSpace: "nowrap",
          lineHeight: 1,
          color: C.ink,
          scale: String(0.9 + 0.1 * a),
          opacity: a,
        }}
      >
        {logo}
        <span style={{ color: C.rec }}>.</span>
      </div>
      <div style={{ position: "absolute", top: tagline ? 930 : 880, left: 0, right: 0, display: "flex", justifyContent: "center" }}>
        <div
          style={{
            padding: "30px 64px",
            borderRadius: 999,
            background: C.teal,
            color: C.bg,
            ...headline,
            fontSize: 60,
            scale: String(b * press),
            boxShadow: `0 10px 0 ${C.ink}`,
          }}
        >
          {button}
        </div>
      </div>
      <div
        style={{
          position: "absolute",
          top: tagline ? 1100 : 1060,
          left: 0,
          right: 0,
          textAlign: "center",
          fontFamily: BODY_FONT,
          fontWeight: 800,
          fontSize: 58,
          color: C.ink,
          opacity: c,
        }}
      >
        {url}
        {note ? <div style={{ fontWeight: 600, fontSize: 44, color: C.inkMuted, marginTop: 14 }}>{note}</div> : null}
      </div>
    </>
  );
};
