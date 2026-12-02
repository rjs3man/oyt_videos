import React, { useMemo } from "react";
import type { Caption } from "@remotion/captions";
import { useCurrentFrame, useVideoConfig } from "remotion";
import { C, BODY_FONT } from "../brand/tokens";

/**
 * Burned-in captions: one short phrase at a time (phrases end where a caption has pageBreakAfter),
 * the spoken word highlighted in teal. Sits in the band above the bottom 20% of the frame.
 */
export const CaptionTrack: React.FC<{ captions: Caption[]; top?: number }> = ({ captions, top = 1340 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const ms = (frame / fps) * 1000;
  const pages = useMemo(() => {
    const result: Caption[][] = [];
    let cur: Caption[] = [];
    // Phrases end at pageBreakAfter (scripts/captions.mjs); if a file has none, fall back to 4 words.
    const marked = captions.some((c) => c.pageBreakAfter);
    for (const c of captions) {
      cur.push(c);
      if (marked ? c.pageBreakAfter : cur.length >= 4) {
        result.push(cur);
        cur = [];
      }
    }
    if (cur.length) result.push(cur);
    return result;
  }, [captions]);
  const i = pages.findIndex((p, k) => {
    const start = p[0].startMs - 60;
    const nextStart = pages[k + 1]?.[0].startMs ?? Infinity;
    const end = Math.min(nextStart - 60, p[p.length - 1].endMs + 700);
    return ms >= start && ms < end;
  });
  if (i < 0) return null;
  const page = pages[i];
  // Exactly one highlighted word: the latest word that has started.
  let active = -1;
  page.forEach((tok, k) => {
    if (ms >= tok.startMs - 40) active = k;
  });
  return (
    <div style={{ position: "absolute", top, left: 80, right: 80, height: 180, display: "flex", alignItems: "center", justifyContent: "center", textAlign: "center" }}>
      <div style={{ fontFamily: BODY_FONT, fontWeight: 800, fontSize: 64, lineHeight: 1.15, color: C.ink, textWrap: "balance" }}>
        {page.map((tok, k) => {
          return (
            <span key={`${tok.startMs}-${k}`} style={{ color: k === active ? C.teal : C.ink }}>
              {tok.text}
            </span>
          );
        })}
      </div>
    </div>
  );
};
