import type { Caption } from "@remotion/captions";
import type { Pose } from "../components/Character";
import type { BubbleKind } from "../components/Bubbles";

export type Scene = {
  id: string;
  type: "stage" | "choice" | "question" | "freeze" | "wrap" | "rewind" | "practice" | "real" | "end";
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
  /** Question scene only: show the card face-up and the prep timer running from the first frame (a scroll-stopping hook). */
  hook?: boolean;
  answerSec?: number;
  window?: "day" | "night";
  stamp?: string;
  chip?: string;
  takes?: string[];
  playbackRate?: string;
  checklist?: string[];
  lockLine?: string;
  logo?: string;
  /** End card: big headline above the logo (the call to action). */
  tagline?: string;
  button?: string;
  url?: string;
  note?: string;
  /** Extra silence after the narration, in seconds. */
  holdSec?: number;
  // "stage": a composable webcam scene.
  character?: {
    mood?: "tense" | "calm";
    /** 0 calm … 1 tense, at the start and (optionally) the end of the scene. */
    tension?: number;
    tensionTo?: number;
    pose?: Pose;
    /** Switch to this pose partway through the scene (stage only). */
    poseTo?: Pose;
    /** When poseTo starts: seconds into the scene; negative counts back from the scene's end. Default: speech end. */
    poseAt?: number;
    /** true: talks the whole scene; "speech": only while the narrator speaks. */
    talking?: boolean | "speech";
    sweat?: boolean;
    /** true: frozen in ice; "form": freezes as the narration ends; "melt": thaws. */
    ice?: boolean | "form" | "melt";
    /** Dressed for the office: collar and tie. */
    tie?: boolean;
    /** -1..1: where the eyes look (1 = toward the right). */
    look?: number;
  };
  /** Where the webcam scene is: the bedroom desk (default) or a corner office (the dream). */
  setting?: "home" | "office";
  /** Soft daydream clouds around the frame, with a small "daydream" label. */
  dream?: boolean;
  /** Custom lines for the "ramble" bubble. */
  bubbleLines?: string[];
  /** A cat strolls across the desk during the narration. */
  cat?: boolean;
  /** Several question cards that flip in turn (e.g. "Why banking?", "Why consulting?"). */
  cards?: string[];
  /** REC light: true = on; "stop" = turns off near the end. */
  rec?: boolean | "stop";
  timer?: { kind: "prep" | "answer"; from: number; to: number; limit?: number };
  bubble?: BubbleKind;
  /** 0–1: where the bubble animation starts (e.g. 0.6 to continue a ramble from the previous scene). */
  bubbleFrom?: number;
  badge?: string;
  card?: string;
  lens?: boolean;
  // "practice"
  poses?: Pose[];
  // "rewind"
  melt?: boolean;
  // "choice"
  options?: string[];
  pick?: number;
};

export type Timing = {
  id: string;
  title: string;
  format: { width: number; height: number; fps: number };
  durationSec: number;
  scenes: Scene[];
  /** Optional small label at the very top (for comparison drafts, e.g. "Voice: af_bella"). */
  label?: string;
};

export type TakeProps = {
  id: string;
  timing: Timing | null;
  captions: Caption[] | null;
};

/** Scene-local helpers: seconds since the scene started, and when the speech starts/ends. */
export type SceneProps = { scene: Scene };
