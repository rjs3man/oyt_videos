import React, { useMemo } from "react";
import { Caption, createTikTokStyleCaptions } from "@remotion/captions";
import { useCurrentFrame, useVideoConfig } from "remotion";
import { C, BODY_FONT } from "../brand/tokens";

/**
 * Burned-in captions: short phrases, the spoken word highlighted in teal.
 * Sits in the band above the bottom 20% of the frame.
 */
export const CaptionTrack: React.FC<{ captions: Caption[]; top?: number }> = ({ captions, top = 1340 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const ms = (frame / fps) * 1000;
  const { pages } = useMemo(
    () => createTikTokStyleCaptions({ captions, combineTokensWithinMilliseconds: 1000 }),
    [captions],
  );
  const page = pages.find((p, i) => ms >= p.startMs && ms < (pages[i + 1]?.startMs ?? p.startMs + p.durationMs + 400));
  if (!page || ms > page.startMs + page.durationMs + 400) return null;
  return (
    <div
      style={{
        position: "absolute",
        top,
        left: 80,
        right: 80,
        height: 180,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        textAlign: "center",
      }}
    >
      <div
        style={{
          fontFamily: BODY_FONT,
          fontWeight: 800,
          fontSize: 62,
          lineHeight: 1.15,
          color: C.ink,
          whiteSpace: "pre-wrap",
          textWrap: "balance",
        }}
      >
        {page.tokens.map((tok) => {
          const active = ms >= tok.fromMs && ms < tok.toMs;
          return (
            <span key={tok.fromMs} style={{ color: active ? C.teal : C.ink }}>
              {tok.text}
            </span>
          );
        })}
      </div>
    </div>
  );
};
