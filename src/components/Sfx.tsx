import React from "react";
import { Audio } from "@remotion/media";
import { Sequence, staticFile, useVideoConfig } from "remotion";

/** Overall effects level, so effects sit under the voice. */
const SFX_GAIN = 0.6;

export type SfxName = "clap" | "pop" | "tick" | "flip" | "rewind" | "ice" | "stamp" | "ding" | "beep" | "boing";

/** Play a sound effect from public/sfx (made by scripts/sound.py) at `at` seconds into the current scene. */
export const Sfx: React.FC<{ name: SfxName; at: number; volume?: number }> = ({ name, at, volume = 0.5 }) => {
  const { fps } = useVideoConfig();
  if (at < 0) return null;
  return (
    <Sequence from={Math.round(at * fps)} durationInFrames={Math.round(1.6 * fps)} layout="none" name={`sfx:${name}`}>
      <Audio src={staticFile(`sfx/${name}.wav`)} volume={volume * SFX_GAIN} />
    </Sequence>
  );
};
