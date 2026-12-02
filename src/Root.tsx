import React from "react";
import { CalculateMetadataFunction, Composition, staticFile } from "remotion";
import type { TakeProps, Timing } from "./lib/types";
import { Take } from "./Video";

// Everything comes from data files written by the pipeline:
//   public/voice/<id>.timing.json   (scripts/voice.py: the script + measured scene timing)
//   public/captions/<id>.json       (scripts/captions.mjs: whisper.cpp word timings)
const calculateMetadata: CalculateMetadataFunction<TakeProps> = async ({ props, abortSignal }) => {
  const timing: Timing = await fetch(staticFile(`voice/${props.id}.timing.json`), { signal: abortSignal }).then((r) => r.json());
  const captionsRes = await fetch(staticFile(`captions/${props.id}.json`), { signal: abortSignal });
  const captions = captionsRes.ok ? await captionsRes.json() : null;
  const { fps, width, height } = timing.format;
  return {
    fps,
    width,
    height,
    durationInFrames: Math.ceil(timing.durationSec * fps),
    defaultOutName: props.id,
    props: { ...props, timing, captions },
  };
};

export const RemotionRoot: React.FC = () => (
  <Composition
    id="Take"
    component={Take}
    durationInFrames={30 * 26}
    fps={30}
    width={1080}
    height={1920}
    defaultProps={{ id: "take-01", timing: null, captions: null } satisfies TakeProps}
    calculateMetadata={calculateMetadata}
  />
);
