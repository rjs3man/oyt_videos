import React from "react";
import { AbsoluteFill, Easing, useCurrentFrame, useVideoConfig } from "remotion";
import { C } from "../brand/tokens";
import { jit, lerp, pop, ramp } from "../lib/anim";
import type { Scene, SceneProps } from "../lib/types";
import { Pose } from "../components/Character";
import { Chip, Headline, LockBadge, QuestionCard, ReviewPanel, Stamp, ThoughtBubble } from "../components/Bits";
import { EndCard } from "../components/EndCard";
import { RecLight } from "../components/RecLight";
import { Slate } from "../components/Slate";
import { AnswerTimer, PrepRing } from "../components/Timer";
import { WebcamFrame } from "../components/WebcamFrame";
import { Sfx } from "../components/Sfx";
import { Choice, Stage } from "./Stage";

// Stage layout (1080×1920). Headline 236–~520, stage 600–1290, captions 1340–1520.
const FRAME_LEFT = 81;
const FRAME_TOP = 600;
const SLATE_POS: React.CSSProperties = { left: 24, top: 418, rotate: "-6deg", transformOrigin: "0 0", scale: "0.82" };
const REC_POS: React.CSSProperties = { left: 118, top: 1176 };
const TIMER_POS: React.CSSProperties = { right: 50, top: 560 };

/** Scene-local time helpers. */
const useScene = (scene: Scene) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = frame / fps;
  const sp0 = scene.speechStartSec - scene.startSec;
  const sp1 = sp0 + scene.speechSec;
  const f = (sec: number) => Math.round(sec * fps);
  return { frame, fps, s, sp0, sp1, D: scene.durationSec, f };
};

const Centered: React.FC<{ top: number; children: React.ReactNode }> = ({ top, children }) => (
  <div style={{ position: "absolute", top, left: 0, right: 0, display: "flex", justifyContent: "center" }}>
    <div style={{ position: "relative" }}>{children}</div>
  </div>
);

/** 1. The real interview: hidden question, prep timer. */
const Question: React.FC<SceneProps> = ({ scene }) => {
  const { frame, fps, s, D, f } = useScene(scene);
  const hook = Boolean(scene.hook);
  const enter = hook ? 1 : ramp(frame, [0, f(0.35)]);
  // Hook mode: the card is face-up and readable on frame 1, the prep ring already counting down.
  const cardIn = hook ? 1 : pop(frame, fps, 1.2);
  const flip = hook ? 1 : ramp(frame, [f(1.8), f(2.3)], [0, 1], Easing.inOut(Easing.cubic));
  const ringStart = hook ? 0 : 2.5;
  const ringIn = hook ? 1 : pop(frame, fps, 2.5);
  const prep = scene.prepSec ?? 30;
  // Hook: counts down in real time from just under the limit; otherwise it races to zero over the scene.
  const remaining = hook ? Math.max(0, prep - 1.5 - s) : prep * (1 - ramp(frame, [f(ringStart), f(D)], [0, 1], (t) => t));
  return (
    <AbsoluteFill>
      <Headline text={scene.headline ?? ""} at={hook ? -1 : undefined} />
      <WebcamFrame
        style={{ left: FRAME_LEFT, top: FRAME_TOP, opacity: enter, scale: String(0.94 + 0.06 * enter) }}
        daylight={scene.window === "night" ? 0 : 1}
        character={{ mood: "tense", tension: 0.7, look: Math.sin(s * 3) }}
      />
      <div style={{ position: "absolute", left: 220, top: 960, scale: String(cardIn), opacity: Math.min(1, cardIn * 2) }}>
        <QuestionCard flip={flip} text={scene.question ?? "Tell us about a time you solved a hard problem."} />
      </div>
      {ringIn > 0.01 ? <PrepRing remaining={remaining} total={prep} style={{ ...TIMER_POS, top: 500, scale: String(ringIn) }} /> : null}
      <Slate text={scene.slate ?? "TAKE 01"} note={scene.slateNote} timecodeSec={s} clapAt={hook ? 0.15 : 0.4} style={{ ...SLATE_POS, scale: String(0.82 * (hook ? 1 : pop(frame, fps, 0))) }} />
      {hook ? null : <Sfx name="pop" at={1.2} volume={0.35} />}
      {hook ? null : <Sfx name="flip" at={1.8} volume={0.4} />}
      {hook ? null : <Sfx name="pop" at={2.5} volume={0.3} />}
    </AbsoluteFill>
  );
};

/** 2. The red light comes on… and they freeze. Literally. */
const Freeze: React.FC<SceneProps> = ({ scene }) => {
  const { frame, fps, s, sp1, f } = useScene(scene);
  const ice = ramp(frame, [f(sp1 - 0.25), f(sp1 + 0.25)], [0, 1], Easing.out(Easing.back(1.4)));
  const bubble = pop(frame, fps, 0.9, 10);
  const roll = ramp(frame, [f(1.1), f(scene.durationSec)], [0, 1], (t) => t);
  return (
    <AbsoluteFill>
      <Headline text={scene.headline ?? ""} />
      <WebcamFrame
        style={{ left: FRAME_LEFT, top: FRAME_TOP }}
        daylight={scene.window === "night" ? 0 : 1}
        character={{ mood: "tense", tension: 0.95, sweat: ramp(frame, [f(0.5), f(1.3)]), ice: Math.min(1, ice) }}
        overlay={<ThoughtBubble show={Math.min(1, bubble)} roll={roll} />}
      />
      <RecLight on style={REC_POS} />
      <AnswerTimer elapsed={s} limit={scene.answerSec ?? 60} style={TIMER_POS} />
      <Sfx name="beep" at={0.05} volume={0.25} />
      <Sfx name="pop" at={0.9} volume={0.3} />
      <Sfx name="ice" at={sp1 - 0.25} volume={0.6} />
    </AbsoluteFill>
  );
};

/** 3. The timer runs out. That's a wrap. */
const Wrap: React.FC<SceneProps> = ({ scene }) => {
  const { frame, fps, s, f } = useScene(scene);
  const limit = scene.answerSec ?? 60;
  const elapsed = lerp(4, limit, ramp(frame, [0, f(1.3)], [0, 1], Easing.in(Easing.quad)));
  const done = s >= 1.3;
  const slateIn = pop(frame, fps, 1.3);
  const stamp = pop(frame, fps, 1.75, 9);
  return (
    <AbsoluteFill>
      <Headline text={scene.headline ?? ""} />
      <WebcamFrame
        style={{ left: FRAME_LEFT, top: FRAME_TOP }}
        daylight={scene.window === "night" ? 0 : 1}
        character={{ mood: "tense", tension: 0.95, sweat: 1, ice: 1 }}
      />
      <RecLight on={!done} style={REC_POS} />
      <AnswerTimer elapsed={elapsed} limit={limit} style={TIMER_POS} />
      {slateIn > 0.01 ? (
        <Slate text={scene.slate ?? "TAKE 01"} timecodeSec={60 + s} clapAt={1.6} style={{ left: 390, top: 700, rotate: "4deg", scale: String(slateIn) }} />
      ) : null}
      {stamp > 0.01 ? (
        <Centered top={1040}>
          <Stamp text={scene.stamp ?? "THAT'S A WRAP"} p={Math.min(1, stamp)} style={{ position: "relative" }} />
        </Centered>
      ) : null}
      <Sfx name="ding" at={1.3} volume={0.3} />
      <Sfx name="stamp" at={1.8} volume={0.6} />
    </AbsoluteFill>
  );
};

/** 4. Rewind to the night before: the ice melts backwards, day turns to night. */
const Rewind: React.FC<SceneProps> = ({ scene }) => {
  const { frame, s, f, sp0 } = useScene(scene);
  const rewinding = s < 1.9;
  const shake = rewinding ? jit("rw", frame * 2, 7) : 0;
  const melt = scene.melt ?? true;
  const ice = melt ? 1 - ramp(frame, [f(0.15), f(1.2)], [0, 1], (t) => t) : 0;
  const daylight = 1 - ramp(frame, [f(0.5), f(1.7)]);
  const practiceAt = Math.max(1.9, sp0 + 1.2);
  return (
    <AbsoluteFill>
      <Headline text={scene.headline ?? ""} />
      <div style={{ position: "absolute", inset: 0, translate: `${shake}px 0px` }}>
        <WebcamFrame
          style={{ left: FRAME_LEFT, top: FRAME_TOP }}
          daylight={daylight}
          character={{ mood: "tense", tension: melt ? lerp(0.95, 0.75, 1 - ice) : 0.8, ice, sweat: melt ? ice : 0 }}
        >
          {rewinding
            ? [0, 1, 2].map((i) => (
                <div
                  key={i}
                  style={{
                    position: "absolute",
                    left: 0,
                    right: 0,
                    height: 22 + i * 10,
                    top: ((frame * 23 + i * 260) % 760) - 40,
                    background: C.inkFaint,
                  }}
                />
              ))
            : null}
        </WebcamFrame>
        <Slate text={scene.slate ?? "TAKE 01"} timecodeSec={Math.max(0, 64 - s * 34)} clapAt={-1} style={SLATE_POS} />
        {s < 1.6 ? <AnswerTimer elapsed={(scene.answerSec ?? 60) * (1 - ramp(frame, [0, f(1.4)]))} limit={scene.answerSec ?? 60} style={TIMER_POS} /> : null}
      </div>
      {s < practiceAt ? (
        <Chip text={`◀◀ ${scene.chip ?? "REWIND"}`} style={{ right: 60, top: 1180, opacity: Math.floor(frame / 8) % 2 === 0 ? 1 : 0.75 }} />
      ) : (
        <Chip text="PRACTICE" filled={false} style={{ right: 60, top: 1180, scale: String(Math.min(1, (s - practiceAt) * 8 + 0.4)) }} />
      )}
      <Sfx name="rewind" at={0} volume={0.4} />
      <Sfx name="pop" at={practiceAt} volume={0.3} />
    </AbsoluteFill>
  );
};

const TAKE_POSES: Pose[] = ["flail", "think", "rest", "talk", "talk", "thumbs"];

/** 5. Practice montage: take 02 → 07, playback at 1.5×, self-review ticking off. */
const Practice: React.FC<SceneProps> = ({ scene }) => {
  const { frame, s, D, f } = useScene(scene);
  const takes = scene.takes ?? ["TAKE 02"];
  const per = D / takes.length;
  const i = Math.min(takes.length - 1, Math.floor(s / per));
  const k = takes.length > 1 ? i / (takes.length - 1) : 1;
  const poses = scene.poses ?? TAKE_POSES;
  const pose = scene.poses ? poses[Math.min(poses.length - 1, i)] : poses[Math.min(poses.length - 1, Math.round(k * (poses.length - 1)))];
  return (
    <AbsoluteFill>
      <Headline text={scene.headline ?? ""} />
      <WebcamFrame
        style={{ left: FRAME_LEFT, top: FRAME_TOP, scale: "0.74", transformOrigin: "50% 0%" }}
        daylight={scene.window === "day" ? 1 : 0}
        character={{ mood: k > 0.5 ? "calm" : "tense", tension: lerp(0.8, 0.05, k), pose, talking: pose === "talk" }}
      />
      <RecLight on style={{ left: 214, top: 1030 }} />
      <Slate text={takes[i]} timecodeSec={s} clapAt={i * per + 0.12} sound={false} style={{ ...SLATE_POS, left: 40, top: 500, scale: "0.82" }} />
      {takes.map((_, k) => (
        <Sfx key={`c${k}`} name="clap" at={k * per + 0.12} volume={0.35} />
      ))}
      {(scene.checklist ?? []).map((_, k, all) => (
        <Sfx key={`t${k}`} name="tick" at={0.25 + (k / all.length) * (D - 0.6) + 0.05} volume={0.35} />
      ))}
      <ReviewPanel
        progress={(s % per) / per}
        rate={scene.playbackRate ?? "1.5×"}
        items={scene.checklist ?? []}
        ticked={ramp(frame, [f(0.25), f(D - 0.35)], [0, (scene.checklist ?? []).length], (t) => t)}
        style={{ left: 90, top: 1140 }}
      />
    </AbsoluteFill>
  );
};

/** 6. The real one again. Calm: it's not their first take. */
const Real: React.FC<SceneProps> = ({ scene }) => {
  const { frame, fps, s, sp0, sp1 } = useScene(scene);
  const lockAt = sp0 + (sp1 - sp0) * 0.48;
  const lock = pop(frame, fps, lockAt);
  const talking = s > sp0 && s < sp1 - 0.1;
  return (
    <AbsoluteFill>
      <Headline text={scene.headline ?? ""} />
      <WebcamFrame
        style={{ left: FRAME_LEFT, top: FRAME_TOP }}
        daylight={scene.window === "night" ? 0 : 1}
        character={{ mood: "calm", pose: "talk", talking }}
      />
      <RecLight on style={REC_POS} />
      <AnswerTimer elapsed={s + 2} limit={scene.answerSec ?? 60} style={TIMER_POS} />
      <Slate text={scene.slate ?? "TAKE 08"} note={scene.slateNote} timecodeSec={s} clapAt={0.3} style={{ ...SLATE_POS, scale: String(0.82 * pop(frame, fps, 0)) }} />
      {lock > 0.01 && scene.lockLine ? (
        <Centered top={1258}>
          <LockBadge text={scene.lockLine} style={{ position: "relative", scale: String(lock) }} />
        </Centered>
      ) : null}
      {scene.lockLine ? <Sfx name="pop" at={lockAt} volume={0.3} /> : null}
    </AbsoluteFill>
  );
};

/** 7. End card. */
const End: React.FC<SceneProps> = ({ scene }) => (
  <AbsoluteFill>
    <EndCard logo={scene.logo ?? "Own Your Take"} button={scene.button ?? "Try a free take"} url={scene.url ?? "ownyourtake.com"} note={scene.note} tagline={scene.tagline} />
  </AbsoluteFill>
);

export const SCENES: Record<Scene["type"], React.FC<SceneProps>> = {
  stage: Stage,
  choice: Choice,
  question: Question,
  freeze: Freeze,
  wrap: Wrap,
  rewind: Rewind,
  practice: Practice,
  real: Real,
  end: End,
};
