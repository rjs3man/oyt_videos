import React from "react";
import { AbsoluteFill, Easing, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { C, BODY_FONT } from "../brand/tokens";
import { lerp, pop, ramp } from "../lib/anim";
import type { SceneProps } from "../lib/types";
import { Chip, Headline, LockBadge, QuestionCard, Stamp } from "../components/Bits";
import { Bubble, CatWalk, DreamClouds, LensTile, SneezeBurst } from "../components/Bubbles";
import { CharacterBadge } from "../components/Character";
import { RecLight } from "../components/RecLight";
import { Slate } from "../components/Slate";
import { AnswerTimer, PrepRing } from "../components/Timer";
import { WebcamFrame } from "../components/WebcamFrame";
import { Sfx } from "../components/Sfx";

const FRAME_LEFT = 81;
const FRAME_TOP = 600;

/**
 * A composable webcam scene, driven entirely by the script JSON:
 * character, slate, REC light, timer, bubble, question card, stamp, chip and privacy badge.
 */
export const Stage: React.FC<SceneProps> = ({ scene }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = frame / fps;
  const D = scene.durationSec;
  const sp0 = scene.speechStartSec - scene.startSec;
  const sp1 = sp0 + scene.speechSec;
  const f = (sec: number) => Math.round(sec * fps);
  const linear = (t: number) => t;
  const progress = ramp(frame, [0, f(D)], [0, 1], linear);

  const ch = scene.character ?? {};
  const mood = ch.mood ?? "tense";
  const t0 = ch.tension ?? (mood === "tense" ? 0.85 : 0);
  const tension = lerp(t0, ch.tensionTo ?? t0, progress);
  const talking = ch.talking === "speech" ? s > sp0 && s < sp1 - 0.1 : Boolean(ch.talking);
  const ice =
    ch.ice === true ? 1 : ch.ice === "form" ? Math.min(1, ramp(frame, [f(sp1 - 0.25), f(sp1 + 0.25)], [0, 1], Easing.out(Easing.back(1.4)))) : ch.ice === "melt" ? 1 - ramp(frame, [f(0.15), f(1.2)], [0, 1], linear) : 0;
  const poseAt = ch.poseAt === undefined ? sp1 : ch.poseAt < 0 ? scene.durationSec + ch.poseAt : ch.poseAt;
  const pose = ch.poseTo && s >= poseAt ? ch.poseTo : ch.pose;
  const sneeze = ch.pose === "sneeze" ? ramp(frame, [f(sp0 + 0.2), f(sp1 + 0.2)], [0, 1], linear) : 0;

  const bubbleShow = scene.bubble ? (scene.bubbleFrom ? 1 : Math.min(1, pop(frame, fps, scene.bubble === "ramble" || scene.bubble === "bullets" ? 0.15 : 0.6, 10))) : 0;
  const bubbleP = ramp(frame, [f(0.2), f(Math.max(0.5, D - 0.3))], [scene.bubbleFrom ?? 0, 1], linear);

  const rec = scene.rec === "stop" ? s < D * 0.72 : Boolean(scene.rec);
  const timer = scene.timer;
  const timerVal = timer ? interpolate(frame, [0, f(D * 0.75)], [timer.from, timer.to], { extrapolateRight: "clamp", easing: timer.kind === "answer" && timer.to - timer.from > 20 ? Easing.in(Easing.quad) : linear }) : 0;

  const card = pop(frame, fps, 0.5);
  const flip = ramp(frame, [f(1.0), f(1.5)], [0, 1], Easing.inOut(Easing.cubic));
  const stampP = pop(frame, fps, Math.max(0.6, D * 0.72), 9);
  const badgeP = pop(frame, fps, sp0 + (sp1 - sp0) * 0.5);

  return (
    <AbsoluteFill>
      {scene.headline ? <Headline text={scene.headline} /> : null}
      <WebcamFrame
        style={{ left: FRAME_LEFT, top: FRAME_TOP }}
        daylight={scene.window === "night" ? 0 : 1}
        setting={scene.setting}
        character={{ mood, tension, pose, talking, sweat: ch.sweat ? ramp(frame, [f(0.4), f(1.2)]) : 0, ice, sneeze, tie: ch.tie, look: ch.look }}
        overlay={
          <>
            {scene.dream ? <DreamClouds show={ramp(frame, [0, f(0.6)])} /> : null}
            {scene.lens ? <LensTile show={Math.min(1, pop(frame, fps, 0.3))} /> : null}
            {scene.bubble ? <Bubble kind={scene.bubble} show={bubbleShow} p={bubbleP} lines={scene.bubbleLines} /> : null}
            {sneeze >= 0.6 ? <SneezeBurst p={(sneeze - 0.6) / 0.4} /> : null}
            {scene.cat ? <CatWalk p={ramp(frame, [f(Math.max(0, sp0 - 0.2)), f(sp1 + 0.4)], [0, 1], linear)} /> : null}
          </>
        }
      />
      {scene.card ? (
        <div style={{ position: "absolute", left: 220, top: 960, scale: String(card), opacity: Math.min(1, card * 2) }}>
          <QuestionCard flip={flip} text={scene.card} />
        </div>
      ) : null}
      {scene.cards && scene.cards.length ? (
        (() => {
          // Each card gets an equal share of the narration and flips over at the start of its share.
          const n = scene.cards.length;
          const t0 = Math.max(0.3, sp0 + (sp1 - sp0) * 0.35);
          const per = Math.max(0.5, (sp1 + 0.2 - t0) / n);
          const k = Math.min(n - 1, Math.max(0, Math.floor((s - t0) / per)));
          const local = s - t0 - k * per;
          const flipK = s < t0 ? 0 : ramp(Math.round(local * fps), [0, f(0.35)], [0, 1], Easing.inOut(Easing.cubic));
          const show = pop(frame, fps, Math.max(0.2, t0 - 0.4));
          return (
            <div style={{ position: "absolute", left: 220, top: 960, scale: String(show), opacity: Math.min(1, show * 2) }}>
              <QuestionCard flip={flipK} text={scene.cards[k]} label="THE QUESTION" />
            </div>
          );
        })()
      ) : null}
      {scene.cards ? scene.cards.map((_, k, all) => {
        const t0 = Math.max(0.3, sp0 + (sp1 - sp0) * 0.35);
        const per = Math.max(0.5, (sp1 + 0.2 - t0) / all.length);
        return <Sfx key={`cf${k}`} name="flip" at={t0 + k * per} volume={0.35} />;
      }) : null}
      {scene.dream ? (
        <div style={{ position: "absolute", right: 70, top: 1196, padding: "8px 18px", borderRadius: 999, background: C.bg, border: `4px solid ${C.line}`, fontFamily: "sans-serif", fontWeight: 800, fontSize: 30, color: C.teal, letterSpacing: "0.08em" }}>
          DAYDREAM
        </div>
      ) : null}
      {scene.rec !== undefined ? <RecLight on={rec} style={{ left: 118, top: 1176 }} /> : null}
      {timer?.kind === "answer" ? <AnswerTimer elapsed={timerVal} limit={timer.limit ?? 60} style={{ right: 50, top: 560 }} /> : null}
      {timer?.kind === "prep" ? <PrepRing remaining={timerVal} total={timer.limit ?? timer.from} style={{ right: 50, top: 500 }} /> : null}
      {scene.slate ? (
        <Slate text={scene.slate} note={scene.slateNote} timecodeSec={s} clapAt={0.35} style={{ left: 24, top: 418, rotate: "-6deg", transformOrigin: "0 0", scale: String(0.82 * pop(frame, fps, 0)) }} />
      ) : null}
      {scene.stamp && stampP > 0.01 ? (
        <div style={{ position: "absolute", top: 1010, left: 0, right: 0, display: "flex", justifyContent: "center" }}>
          <Stamp text={scene.stamp} p={Math.min(1, stampP)} style={{ position: "relative" }} />
        </div>
      ) : null}
      {scene.chip ? <Chip text={scene.chip} filled={false} style={{ right: 60, top: 1180 }} /> : null}
      {scene.badge && badgeP > 0.01 ? (
        <div style={{ position: "absolute", top: 1258, left: 0, right: 0, display: "flex", justifyContent: "center" }}>
          <LockBadge text={scene.badge} style={{ position: "relative", scale: String(badgeP) }} />
        </div>
      ) : null}
      {scene.bubble && !scene.bubbleFrom ? <Sfx name="pop" at={scene.bubble === "ramble" || scene.bubble === "bullets" ? 0.15 : 0.6} volume={0.3} /> : null}
      {scene.card ? <Sfx name="flip" at={1.0} volume={0.4} /> : null}
      {ch.ice === "form" ? <Sfx name="ice" at={sp1 - 0.25} volume={0.6} /> : null}
      {ch.pose === "sneeze" ? <Sfx name="boing" at={sp0 + 0.2 + 0.6 * (sp1 - sp0)} volume={0.35} /> : null}
      {scene.stamp ? <Sfx name="stamp" at={Math.max(0.6, D * 0.72)} volume={0.6} /> : null}
      {scene.rec === "stop" ? <Sfx name="ding" at={D * 0.72 - 0.1} volume={0.3} /> : null}
      {scene.badge ? <Sfx name="pop" at={sp0 + (sp1 - sp0) * 0.5} volume={0.3} /> : null}
    </AbsoluteFill>
  );
};

const BrowserIcon: React.FC = () => (
  <svg viewBox="0 0 64 52" width={72} height={58}>
    <rect x={3} y={3} width={58} height={46} rx={8} fill={C.bg} stroke={C.ink} strokeWidth={5} />
    <path d="M3 16 H61" stroke={C.ink} strokeWidth={5} />
    <circle cx={12} cy={10} r={2.5} fill={C.ink} />
    <circle cx={20} cy={10} r={2.5} fill={C.ink} />
  </svg>
);

const SafeIcon: React.FC = () => (
  <svg viewBox="0 0 64 52" width={72} height={58}>
    <path d="M20 22 V16 a12 12 0 0 1 24 0 V22" fill="none" stroke={C.ink} strokeWidth={5} strokeLinecap="round" />
    <rect x={10} y={22} width={44} height={28} rx={7} fill={C.tealSoft} stroke={C.ink} strokeWidth={5} />
    <circle cx={32} cy={35} r={4} fill={C.ink} />
  </svg>
);

/** "choice": two stacked option cards; a doodled hand taps the picked one. */
export const Choice: React.FC<SceneProps> = ({ scene }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const D = scene.durationSec;
  const options = scene.options ?? [];
  const pick = scene.pick ?? 0;
  const f = (sec: number) => Math.round(sec * fps);
  const tapAt = D * 0.62;
  const tapped = frame >= f(tapAt);
  const cardTop = (i: number) => 640 + i * 200;
  // Hand hovers over each option, then settles on the pick.
  const handY = interpolate(frame, [f(0.6), f(D * 0.3), f(D * 0.45), f(tapAt - 0.15)], [cardTop(0) + 200, cardTop(0) + 90, cardTop(1) + 90, cardTop(pick) + 90], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.inOut(Easing.cubic),
  });
  const press = frame >= f(tapAt - 0.1) && frame < f(tapAt + 0.12) ? 0.92 : 1;
  return (
    <AbsoluteFill>
      {scene.headline ? <Headline text={scene.headline} /> : null}
      {options.map((opt, i) => {
        const p = pop(frame, fps, 0.2 + i * 0.15);
        const chosen = tapped && i === pick;
        return (
          <div
            key={opt}
            style={{
              position: "absolute",
              left: 90,
              width: 900,
              top: cardTop(i),
              height: 168,
              boxSizing: "border-box",
              display: "flex",
              alignItems: "center",
              gap: 28,
              padding: "0 40px",
              borderRadius: 32,
              border: `7px solid ${chosen ? C.teal : C.ink}`,
              background: chosen ? C.tealSoft : C.bg,
              scale: String(p * (chosen ? press : 1)),
              opacity: tapped && !chosen ? 0.55 : 1,
              fontFamily: BODY_FONT,
              fontWeight: 800,
              fontSize: 46,
              lineHeight: 1.15,
              color: C.ink,
            }}
          >
            {i === 0 ? <BrowserIcon /> : <SafeIcon />}
            <div style={{ flex: 1 }}>{opt}</div>
            <div
              style={{
                width: 56,
                height: 56,
                borderRadius: 999,
                border: `6px solid ${chosen ? C.teal : C.ink}`,
                background: chosen ? C.teal : C.bg,
                boxSizing: "border-box",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              {chosen ? (
                <svg viewBox="0 0 24 24" width={30} height={30}>
                  <path d="M4 12.5 L10 18 L20 6" fill="none" stroke={C.bg} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              ) : null}
            </div>
          </div>
        );
      })}
      {/* doodled pointing hand */}
      <svg viewBox="0 0 100 120" width={110} height={132} style={{ position: "absolute", left: 830, top: handY, scale: String(press), opacity: ramp(frame, [f(0.5), f(0.8)]) }}>
        <path
          d="M38 8 c0 -8 14 -8 14 0 V52 l4 -14 c2 -7 13 -4 11 3 l-1 8 c2 -6 12 -4 11 3 l-1 6 c2 -5 11 -3 10 4 l-3 26 c-2 14 -12 26 -30 26 c-16 0 -26 -8 -32 -22 l-10 -24 c-3 -7 7 -12 11 -5 l9 15 Z"
          fill={C.bg}
          stroke={C.ink}
          strokeWidth={6}
          strokeLinejoin="round"
        />
      </svg>
      <div style={{ position: "absolute", top: 1012, left: 0, right: 0, display: "flex", justifyContent: "center", alignItems: "flex-end", gap: 10 }}>
        <div style={{ scale: String(pop(frame, fps, 0.4)) }}>
          <CharacterBadge mood="calm" pose={tapped ? "thumbs" : "think"} size={214} />
        </div>
      </div>
      {scene.badge ? (
        <div style={{ position: "absolute", top: 1258, left: 0, right: 0, display: "flex", justifyContent: "center" }}>
          <LockBadge text={scene.badge} style={{ position: "relative", scale: String(pop(frame, fps, tapAt + 0.2)) }} />
        </div>
      ) : null}
      {options.map((_, i) => (
        <Sfx key={i} name="pop" at={0.2 + i * 0.15} volume={0.25} />
      ))}
      <Sfx name="tick" at={tapAt} volume={0.5} />
      {scene.badge ? <Sfx name="pop" at={tapAt + 0.2} volume={0.3} /> : null}
    </AbsoluteFill>
  );
};
