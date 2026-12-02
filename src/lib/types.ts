import type { Caption } from "@remotion/captions";

export type Scene = {
  id: string;
  type: "question" | "freeze" | "wrap" | "rewind" | "practice" | "real" | "end";
  narration: string;
  headline?: string;
  startSec: number;
  durationSec: number;
  speechStartSec: number;
  speechSec: number;
  // Optional, per scene type:
  slate?: string;
  slateNote?: string;
  question?: string;
  prepSec?: number;
  answerSec?: number;
  window?: "day" | "night";
  stamp?: string;
  chip?: string;
  takes?: string[];
  playbackRate?: string;
  checklist?: string[];
  lockLine?: string;
  logo?: string;
  button?: string;
  url?: string;
  note?: string;
};

export type Timing = {
  id: string;
  title: string;
  format: { width: number; height: number; fps: number };
  durationSec: number;
  scenes: Scene[];
};

export type TakeProps = {
  id: string;
  timing: Timing | null;
  captions: Caption[] | null;
};

/** Scene-local helpers: seconds since the scene started, and when the speech starts/ends. */
export type SceneProps = { scene: Scene };
