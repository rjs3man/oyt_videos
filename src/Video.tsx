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
      <Audio src={staticFile(`voice/${id}.wav`)} />
    </AbsoluteFill>
  );
};
