---
name: oyt-video
description: Make an Own Your Take short video (vertical 1080×1920, stick-figure style, Aiden voice, word-timed captions) from a story idea, end to end — write the script, voice it, render, verify every caption and frame, and present it. Use whenever someone asks for a new Own Your Take video, ad, reel, short or script.
---

# Own Your Take video recipe

You are making a short vertical video for **Own Your Take** (ownyourtake.com), a web app for rehearsing
one-way video interviews. The finished look and sound to match is `script/take-01.json` ("The Freeze"),
voiced by Voicebox's **Aiden**. Everything is data: a video is one JSON file in `script/`.

## 0. Ready the machine (once per session)

```bash
bash scripts/setup.sh      # skip if .venv and ../voicebox/.venv already exist
bash scripts/voicebox.sh   # starts Voicebox detached; downloads the Aiden model the first time
```

## 1. Write the story (the part that matters most)

Pick ONE specific, relatable moment of a one-way video interview going wrong (freezing, rambling,
a sneeze, staring at the lens, a forgotten point, the "why this job?" question…). Then follow this arc.
Each beat is one scene of 1–3 short sentences:

1. **Hook, with stakes.** Second person, present tense. Name the format and say the job you really want
   is on the line, in the first scene. ("One-way video interview. The job you really want is on the line.")
2. **The moment.** Sensory and specific: the red light, the timer, your own face on screen. Let it go
   wrong in a funny, human way. A beat of silence (`holdSec`) after the punchline.
3. **The sting.** One line that lands the consequence of the format ("That was your one take."). Facts,
   never threats.
4. **The turn.** "Okay. Rewind." Introduce Own Your Take by name, once or twice.
5. **The practice montage.** Record it. Watch it back. Fix one thing. Go again.
6. **The payoff.** The real take isn't your first. Calm, confident.
7. **Ownership line** (in about half the videos): "And every recording? Yours."
8. **End card, the call to action (always):** narration exactly
   `Your dream job deserves your best take. Own it, with Own Your Take, today. Try us at Own Your Take dot com.`,
   end-scene `"button": "Own it today"`, and the end scene's
   `"tagline": "Your *dream job* deserves your best take."` (big headline above the logo and button).
   Make the dream job the emotional close: it motivates going after the job prepared; it never promises getting it.

Voice of the copy: short, punchy sentences; lots of punctuation (`?` lifts, `...` adds a beat, `!` energy);
contractions; "you". It should sound like a friend telling a funny story, not an announcer. 35–60 seconds.
Read it out loud in your head: if a line sounds like an ad, rewrite it like a person.

### Rules that override any idea (from the brand guide)
- Practice, not judgment. Never say or imply the product scores, grades, predicts, or improves the odds of
  getting the job or an offer. Stakes are fine ("your dream job is on the line"); promises are not.
- Never claim analysis of face, emotion, eye contact, posture, voice, accent or personality.
- No interview-platform names or look-alikes (say "one-way video interview"); no company or school names,
  logos or landmarks; no testimonials, user counts, stats or star ratings.
- Only these product facts: free to start at ownyourtake.com (sign-up needed); recordings belong to the user;
  users choose to keep answers in their browser or save them encrypted to their account.
- Confident, never fearful. The pressure comes from the real interview, not from us.

## 2. Turn it into a script file

Copy `script/_template.json` (or the closest existing take) to `script/take-NN.json`, set `"id"`, and keep
this voice block exactly:

```json
"voice": { "engine": "voicebox", "model": "qwen-custom-voice-1.7B", "pick": "qwen_custom_voice:Aiden",
  "instructions": "Casual, warm and upbeat, like telling a friend a funny story. Quick, natural pacing with real pauses at the punctuation.",
  "maxTries": 3 }
```

Direct the read per scene with `"voiceInstructions"` (plain English): e.g. "Build a little suspense, then go
flat and deadpan on 'Nothing. Totally blank.'", "Energetic and encouraging, punchy.", end card: "Friendly,
inviting call to action, smiling."

Scenes: use `type` `stage` for almost everything and `rewind`, `practice`, `choice`, `end` for those beats.
All fields are documented in README → "Draft a new video". Useful pieces:
`character` (mood, tension→tensionTo, pose: rest/talk/wave/thumbs/think/flail/sneeze, talking "speech",
sweat, ice, tie), `rec`, `timer`, `bubble` (tumbleweed/question/crickets/ramble/bullets/office), `card` or
`cards` (questions that flip), `stamp`, `badge`, `lens`, `setting: "office"` + `dream: true` (the corner-office
daydream), `window` day/night, `holdSec`, `thumbnail: {scene, at}`. Headlines are 2–6 words; wrap one word in
`*stars*` for the teal underline. If the story needs a gag that doesn't exist yet, add it as a small, reusable
component (see `src/components/`) rather than a one-off hack.

## 3. Make it

```bash
npm run make -- take-NN        # voice (Aiden) → captions → render → thumbnail; ~5 s of CPU per second of speech
```

Re-voicing is cached per line: edit one line, and only that line is re-voiced. After a visual-only change use
`npm run make -- take-NN --render-only`.

## 4. Verify like a viewer (never skip)

```bash
node scripts/verify.mjs take-NN
```

- It must print `Captions OK` (every caption matches the script, none too brief to read, none breaking mid-sentence).
- Open `out/check/take-NN-captions.png` and `out/check/take-NN-scenes.png` and look: no clipped or overlapping
  text, nothing important in the top 10% / bottom 20%, the gag reads at phone size.
- Read the voice check. A `WARNING still not heard` needs a listen-by-proxy: transcribe that line alone with
  whisper (`.whisper/build/bin/whisper-cli -m .whisper/ggml-medium.en.bin -f <16 kHz wav> -nt`). If the brand
  name comes out as "On Your Take", add a `voiceInstructions` note ("Say 'Own Your Take' clearly, 'Own' rhymes
  with 'phone'") and re-run. "OwnYourTake" as one word, "buy" for "by" are fine.
- Fix, re-run, re-verify. Report what you checked and anything you could not.

## 5. Instagram copy

Give every script a `"social"` block: `caption` (2–4 short paragraphs in the same voice, ending with
"Your dream job deserves your best take. Own it with Own Your Take today: ownyourtake.com (link in bio)."), `hashtags`
(generic ones only: #interviewprep #videointerview #onewayinterview #jobsearch #internship #careertips …, never
company, school or platform names) and `alt` (one plain sentence describing what happens). Then run
`node scripts/posting-kit.mjs` to build `posting/<id>/` (video, cover, caption, alt). `POSTING.md` tells whoever
posts how to do it and what not to change.

## 6. Present

Put the finished MP4s on one simple page (an Artifact with each video in a card: title, one-line story,
length) and send the MP4 files. Commit with clear messages; don't push anywhere unless asked.
