# Superprompt: make new Own Your Take videos

Paste everything below the line into a new Claude Code cloud session that has the `oyt-videos` repository
attached (for example `rjs3man/oyt_videos`). Edit the **Ideas** list first, or leave it and Claude will pick.

---

You are making new short vertical videos for **Own Your Take** (https://ownyourtake.com), a web app for
rehearsing one-way video interviews. This repository (`oyt-videos`) already contains the whole production
pipeline: Remotion animation with a stick-figure character, the **Aiden** voice from Voicebox (local,
open source), word-timed captions checked against the script, original music and sound effects, and
verification tools. Read `CLAUDE.md` and follow the `oyt-video` skill (`.claude/skills/oyt-video/SKILL.md`)
for every video. Use only the free, local tools already in the repo; don't sign up for anything or add a
paid service. If something seems to need one, stop and ask me.

## Ideas for this batch

Make **3** new videos (`take-06`, `take-07`, `take-08`, continuing the numbering) from these ideas. If a line
says "you pick", choose a fresh one from the idea bank below.

1. <your idea here — one sentence, e.g. "the Wi-Fi drops mid-answer">
2. <your idea here>
3. you pick

Idea bank (relatable one-way-interview moments): your notes taped under the webcam and your eyes keep
darting down; a roommate or pet wanders into frame; the "Tell me about yourself" ramble; the over-rehearsed
robot who sounds like a script; the forgotten example (your best story vanishes); one retake left and you
panic; "Why this firm?" when you've applied to twelve; the night before vs. the morning of; checking yourself
in the preview instead of answering; the 2-minute answer you have to say in 45 seconds.

## What good looks like (the bar is `script/take-01.json`, "The Freeze", in Aiden's voice)

- A **strong, personal narrative**: second person ("you"), present tense, one specific moment that goes
  wrong in a funny, human way, told like a friend telling a story. Sensory details (the red light, the timer
  ticking, your own face on screen). A beat of silence after the punchline.
- **Stakes in every video**, early: the job you really want is on the line. Aspirational, never fear-based,
  and never a promise that practice gets you the job.
- The arc from the skill: hook with stakes → the moment → the sting → "Okay. Rewind." → practice with
  Own Your Take → the calm real take → (ownership line) → the call to action.
- **Emphasise the call to action about the dream job.** Every video ends: "Your dream job deserves your best
  take. Own it, with Own Your Take, today. Try us at Own Your Take dot com.", with the first sentence as the end
  card's big headline and an "Own it today" button. The story
  should make viewers feel why they want this: the job they really want, and walking into it prepared.
- Short, punchy sentences with lots of punctuation; 35–60 seconds; headlines of 2–6 words.
- Aiden directed in plain English per scene (`voiceInstructions`) for the comic beats.
- Reuse the existing scene types and gags; if a story needs a new visual (a pet, notes under the webcam),
  build it as a small reusable component in the same hand-drawn stick-figure style and brand colours.

## Steps

1. Set up: `bash scripts/setup.sh`, then `bash scripts/voicebox.sh` (first run downloads the Aiden model,
   about 4 GB). On a CPU-only machine, voicing takes roughly 5 seconds of compute per second of speech.
2. **Before building**, show me each script as a short table (scene, headline, narration, visual idea) and
   wait for my OK. Keep it to the facts and rules in the skill.
3. Build each video with `npm run make -- take-NN`.
4. Verify each with `node scripts/verify.mjs take-NN`: it must say `Captions OK`. Then look at
   `out/check/take-NN-captions.png` and `out/check/take-NN-scenes.png` yourself, and transcribe any line the
   voice check flags. Fix and re-run until clean. In particular the brand name must be heard as "Own Your
   Take" (not "On Your Take").
5. Write each video's Instagram `social` block (caption, hashtags, alt text) and run
   `node scripts/posting-kit.mjs`, so `posting/` is ready for whoever posts (see `POSTING.md`).
6. Present all finished videos on one simple page (an Artifact: one card per video with its title, one-line
   story and length) and also send me the MP4s.
7. Commit with clear messages (scripts, any new components, the posting kit) and push to `main`.
8. Finish with a short summary: what each video is about, lengths, anything you couldn't verify.

## Rules that override any idea

- Practice, not judgment: no scores, grades, predictions or "improve your odds of getting hired".
- Never claim analysis of face, emotion, eye contact, posture, voice, accent or personality.
- No interview-platform names or look-alikes, no company or school names/logos, no testimonials or stats.
- Only these product facts: free to start at ownyourtake.com; recordings belong to the user; users choose to
  keep answers in their browser or save them encrypted to their account.
- The character is a gender-neutral stick-figure cartoon, never presented as a real user.
