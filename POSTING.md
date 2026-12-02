# Posting Own Your Take videos to Instagram

Everything needed to post is in `posting/` (built by `node scripts/posting-kit.mjs`). One folder per video:

| File | What it is |
|---|---|
| `video.mp4` | The Reel. 1080×1920 (9:16), H.264 + AAC, captions already burned in. |
| `cover.jpg` | The Reel cover (choose "Add from camera roll" when setting the cover). |
| `caption.txt` | Paste as the Instagram caption: the copy first, hashtags at the end. |
| `alt.txt` | Paste into Advanced settings → Accessibility → Write alt text. |

## Getting the files

The kit lives in the private GitHub repository `rjs3man/oyt_videos`, folder `posting/`.
- **A person:** once the owner adds you as a collaborator, open the repository on GitHub, then `posting/take-NN/`;
  click each file and use "Download raw file". To get everything at once, use Code → Download ZIP.
- **An AI agent with GitHub access:** clone the repository and read this file; the folder names and files are
  stable, so `posting/<id>/video.mp4`, `cover.jpg`, `caption.txt` and `alt.txt` are always there for each video.
- New videos made later (with the `oyt-video` skill) add new `posting/take-NN/` folders in the same shape.

## How to post each one

1. New post → **Reel** → upload `video.mp4`. Don't trim, re-crop or speed it up.
2. **Audio:** keep the original audio (narration, music and effects are all original and cleared). Don't add a
   trending sound on top; it would bury the voice.
3. **Captions:** the video already has captions burned in. Leave Instagram's auto-captions off, or they will
   appear twice.
4. **Text and stickers:** don't add any. The videos keep the top 10% and bottom 20% clear for Instagram's own
   buttons; extra stickers would cover the story.
5. **Cover:** upload `cover.jpg`.
6. **Caption:** paste `caption.txt` as is. The link in the caption isn't clickable on Instagram, so make sure
   ownyourtake.com is the link in the profile bio.
7. **Alt text:** paste `alt.txt`.
8. Share to the feed as well as Reels. Post one video at a time, a few days apart. A suggested order is
   The Dream Job, The Freeze, The Ramble, The Blooper, The Lens.

## Rules (these come from the brand guide; don't change the copy)

- Don't add claims. Never say or imply that Own Your Take scores, grades, predicts or improves anyone's odds of
  getting a job or an offer. "Your dream job deserves your best take" is the call to action; "get the job" is not.
- Don't say it analyses faces, emotions, eye contact, posture, voice or accent. It doesn't.
- Don't tag or name interview platforms, companies, banks, consulting firms or schools, in the caption, the
  hashtags or the comments.
- No testimonials, user counts or ratings unless the owner provides real, permitted ones.
- In replies to comments: the only product facts are that it's free to start at ownyourtake.com, recordings
  belong to the user, and users choose to keep answers in their browser or save them encrypted to their account.
  Send anything else to the owner.
