# Zynsta Studio guide

## Start another video

From http://127.0.0.1:4317 click **New video**. Each upload creates a fresh project, even for the same filename. Use Library to reopen a saved project or expand File locations to see its original and working directory. The header dropdown also switches projects. If you have unsaved edits, accept the save prompt or cancel to stay. Opening a different project does not delete the old one. To restart the app, double-click Start Zynsta.command.

## What runs where

| Step | Implementation | Data and cost |
|---|---|---|
| Interface and project list | index.html, live.js, motion-ui.js and server.mjs | The Node service listens only on 127.0.0.1. Files are stored on disk without a database. |
| Import | import.mjs, archive.mjs | Browser sends the recording to the Mac. ZIPs are staged temporarily and the chosen clip is extracted. |
| Media preparation | prepare.mjs | Bundled FFprobe checks tracks and duration. FFmpeg makes playback media and a 16 kHz mono speech WAV. |
| Speech recognition | transcribe.mjs | Transformers.js runs English Whisper Base locally on CPU with remote model loading disabled. Saves word timestamps. |
| Optional transcription | groq.mjs, cloud.sh, compare.mjs, vocabulary.txt | Only explicit cloud commands send the extracted audio and vocabulary to Groq. Separate provider billing can apply. |
| Edit decisions | director.mjs, timeline.mjs, src/explain.mjs | Local matching rules or saved motion.json determine which programmed diagram appears. Silence cuts use source times. |
| Optional planning | suggest.mjs | Plan with Codex sends the edited transcript, brief, image labels and timing to the signed-in CLI after confirmation. It returns a proposed list of diagrams. It uses your Codex allowance. |
| Picture and sound | FaceTrack.swift, src/framing.mjs, audio.mjs, timeline.mjs | Apple Vision detects faces. Local code smooths framing and reduces steady noise. FFmpeg levels speech. |
| Preview and render | src/player.jsx, src/Edit.jsx, src/Motion.jsx, src/TokenStory.tsx, explainer/Plate.tsx | React and Remotion draw the camera, captions and SVGs frame by frame. No image generation service runs during regular exports. |
| Export | preview.mjs, src/index.jsx, download.mjs | Chrome renders locally. Remotion and FFmpeg produce a portrait H.264/AAC MP4. Dashboard exports also attempt a copy in Downloads. |
| Standalone demo | explainer/ | Separate widescreen LLM composition with previously generated narration. Ordinary uploads keep the speaker's voice. |

The project SKILL.md guides Codex when you ask it to edit. The local server does not execute the skill on upload. Changing the file alone does not change the renderer. Asking Codex in chat for new diagrams or edits uses Codex usage. Local rendering and playback do not spend Codex tokens. Initial setup downloads dependencies and models. No automatic upload to LinkedIn is configured.

## Storage relative to your clone

- input/ contains imported copies. Command-line jobs can reference recordings elsewhere, including iCloud.
- projects/take-…/ contains review.json (source path), transcript.json, speech.wav, media/, optional settings.json, motion.json, faces.json, timeline.json and preview-*.mp4 exports. Keep this folder to reopen edits.
- ~/Downloads/ contains separate exported copies. Downloading again can create duplicates.
- models/ contains local model weights. node_modules/ contains installed software. .cache/ can contain temporary recordings, browser test data and planner responses. Treat the whole project directory as private.
- In Finder press Shift–Command–G and paste a folder path. Avoid deleting input or project folders while managing disk space. No automatic cleanup of saved projects is enabled.
