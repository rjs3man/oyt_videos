import "./brand/fonts";
import React from "react";
import { Audio } from "@remotion/media";
import { AbsoluteFill, Sequence, staticFile, useVideoConfig } from "remotion";
import { C } from "./brand/tokens";
import { CaptionTrack } from "./components/CaptionTrack";
import { Viewfinder } from "./components/Viewfinder";
import type { TakeProps } from "./lib/types";
import { SCENES } from "./scenes/Scenes";

export const Take: React.FC<TakeProps> = ({ id, timing, captions }) => {
  const { fps } = useVideoConfig();
  if (!timing) return null;
  return (
    <AbsoluteFill style={{ background: C.bg }}>
      <Viewfinder />
      {timing.scenes.map((scene) => {
        const SceneComp = SCENES[scene.type];
        const from = Math.round(scene.startSec * fps);
        const to = Math.round((scene.startSec + scene.durationSec) * fps);
        return (
          <Sequence key={scene.id} name={scene.id} from={from} durationInFrames={to - from}>
            <SceneComp scene={scene} />
          </Sequence>
        );
      })}
      {captions ? <CaptionTrack captions={captions} /> : null}
      {timing.label ? (
        <div style={{ position: "absolute", top: 36, left: 0, right: 0, display: "flex", justifyContent: "center" }}>
          <div style={{ padding: "8px 22px", borderRadius: 999, background: C.ink, color: C.bg, fontFamily: "sans-serif", fontWeight: 800, fontSize: 34 }}>
            {timing.label}
          </div>
        </div>
      ) : null}
      <Audio src={staticFile(`voice/${id}.wav`)} />
      <Audio
        src={staticFile("sfx/music.wav")}
        volume={(f) => {
          const sec = f / fps;
          // Duck under the voice, easing in and out over ~0.3 s.
          const gap = Math.min(...timing.scenes.map((sc) => Math.max(0, sc.speechStartSec - sec, sec - (sc.speechStartSec + sc.speechSec))));
          const duck = Math.max(0, 1 - gap / 0.3);
          const fadeIn = Math.min(1, sec / 0.6);
          const fadeOut = Math.min(1, Math.max(0, (timing.durationSec - sec) / 1.2));
          return (0.22 - 0.12 * duck) * fadeIn * fadeOut;
        }}
      />
    </AbsoluteFill>
  );
};
