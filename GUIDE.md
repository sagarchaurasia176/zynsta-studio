# Zynsta Studio user guide

[Back to the quick start](README.md)

Turn a short English talking-head recording into a **video for LinkedIn** on an Apple Silicon Mac. Import a clip, correct its transcript, preview the edit and export a **1080 × 1920 MP4 at 30 fps**. Zynsta keeps your voice and uses animated diagrams, image overlays and a small presenter window to illustrate what you say.

**Start locally with no API key.** Whisper transcribes speech on your Mac. FFmpeg processes audio and video. React and Remotion draw the captions, presenter and graphics. Groq transcription and Codex planning are separate, optional actions.

[Install](#install) · [One-command launch](#launch-from-any-directory) · [Edit a video](#edit-a-video) · [Motion and images](#motion-and-images) · [Codex](#optional-codex-planning) · [Groq](#optional-groq-transcription) · [Commands](#command-reference) · [Storage](#storage-and-deletion) · [Troubleshooting](#troubleshooting)

## Install

### Requirements

| Component | What to install or check |
| --- | --- |
| Computer | Apple Silicon Mac. The media tools use macOS ARM64 binaries. Windows, Linux, Intel Macs and Docker are outside the current setup. |
| Development tools | Git and Apple's Command Line Tools, including the Swift compiler for face tracking. |
| JavaScript | [Node.js](https://nodejs.org/en/download) 26 for macOS ARM64 with npm. Development versions were Node 26.15.1 and npm 11.21.3. |
| Browser | Install [Google Chrome](https://www.google.com/chrome/) in `/Applications`. The export command uses that exact location. |
| Disk | Allow about 1 GB for installed packages plus about 77 MB for the speech model, based on the development Mac. Leave several more GB for recordings, working copies and exports. |
| Internet | Needed for initial setup, optional services and remote image links. Local transcription reads the downloaded model from disk. |

The app runs in a writable folder on your internal drive or an attached SSD. No S3 account, database, Ollama installation or separate FFmpeg installation is required. Keep the drive mounted while Zynsta runs.

If the Apple tools are missing, run this once and finish the macOS installer before continuing.

```sh
xcode-select --install
```

Check your environment in Terminal. The Node check should show version 26, `darwin` and `arm64`.

```sh
git --version
swiftc --version
node -p 'process.version + " " + process.platform + " " + process.arch'
npm --version
test -x "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" && echo "Chrome found"
```

### Clone and start

Open Terminal where you want to keep the project and run these commands. If you use an external SSD, navigate to it first.

```sh
git clone https://github.com/sagarchaurasia176/zynsta-studio.git
cd zynsta-studio
bash setup.sh
npm start
```

Open **[http://127.0.0.1:4317](http://127.0.0.1:4317)**. Use that exact address. The server checks the hostname and can reject `localhost`. Keep Terminal open while working. Press **Control+C** in the Terminal running the server to stop it. Closing the browser tab alone leaves the server running.

[setup.sh](setup.sh) creates the media folders, runs `npm ci`, downloads missing [Whisper Base English](https://huggingface.co/Xenova/whisper-base.en) files and checks their SHA-256 hashes against [docs/models.sha256](docs/models.sha256). You only need to run setup again when dependencies change or the installation needs repair.

### Launch from any directory

For later sessions, double-click **Start Zynsta.command** in Finder or use the shortcut below. The launcher opens the existing server if it is already running. Otherwise it starts the server and opens the browser. No login service runs in the background.

**Optional one-time setup for zsh.** Open a new Terminal in the cloned repository, or stop the server with Control+C first. Run this block from the folder containing `package.json`. It saves the launcher's full path in your zsh configuration, including paths that contain spaces. If you already have a `zynsta` command, the block leaves it alone.

```zsh
if whence zynsta >/dev/null 2>&1; then
  echo "zynsta already exists. Run whence -v zynsta to inspect it."
elif [[ -f "$PWD/Start Zynsta.command" ]]; then
  rc="${ZDOTDIR:-$HOME}/.zshrc"
  printf '\n# Zynsta Studio\nfunction zynsta() { print "http://127.0.0.1:4317"; /bin/zsh %q; }\n' \
    "$PWD/Start Zynsta.command" >> "$rc"
  echo "Open a new Terminal window and type zynsta."
else
  echo "Open Terminal in the Zynsta repository first."
fi
```

In a **new Terminal window**, from any directory, run

```sh
zynsta
```

If you move the repository, edit the path in the `# Zynsta Studio` block of your `.zshrc`. Remove that block to uninstall the shortcut. Open a new Terminal after either change.

## Edit a video

1. **Import.** Choose **New video**, select a recording or drop it on the page. Choose **Generate complete edit** for narration-driven motion or **Local only** to skip Codex. Each upload makes a new project. The progress panel shows the current operation. Wait for **Edited preview ready**.
2. **Correct the transcript.** Open **Transcript** in the playback bar or press **/** outside a text field. Search for a phrase and press Return to play the first matching line. Close the drawer with **×** or **Esc** for a larger preview. Click a timestamp to seek and click a word to edit it. Check names and technical terms carefully. Corrections keep the original word timing and leave the recording unchanged.

   Search for one word to reveal **Replace all**. Matches ignore capitalization and preserve surrounding punctuation. **Undo replace** reverses the latest batch before saving. Press **⌘S** or **Ctrl+S** to save.

   **TXT** downloads the full corrected transcript. **SRT** downloads timed captions for the selected export size, including your current corrections. Both include lines hidden by search. Save first after enabling pause trimming so caption timing uses the new cuts.
3. **Compare versions.** Use the selector over the player to switch between **Original video**, **Edited preview** and saved exports. Click, tap or drag anywhere on the waveform to seek. Hover to see a timestamp. Use the waveform to review cuts and the **1×** menu to change playback speed from 0.5× to 2×. This only affects viewing. Exports retain their normal speed.
   Hover over the waveform to see the time and nearby transcript line. Purple ticks in the edited preview mark cuts. Press **B** outside a text field to pause and switch between the original and edited preview at the same spoken moment. If the original is inside a removed pause, the preview jumps to the next retained frame. Earlier exports have independent timelines.

4. **Adjust the edit.** Toggle **Tools** in the playback bar to open or close the editing drawer. Click section headings to collapse controls. Use a caption color preset or open the custom picker. Click **Save edits** to reprocess framing, cuts and audio. Save before switching projects or refreshing. Use Command+S to save, Space to play or pause, and the left and right arrow keys to skip five seconds when the page has focus.
5. **Review graphics.** Open **Motion editor**, adjust cue times and labels, then choose **Done → Save edits**. Check the first and last scenes, your face position and caption readability.
6. **Export MP4.** Keep the Mac awake and the server running through rendering and encoding. The dashboard selects the new version and attempts to copy it to Downloads. **Your video is ready** appears before Finder opens with the MP4 selected. Click **Done** immediately to skip Finder. If the copy fails, use **Download MP4**.
7. **Publish manually.** Review the exported file with sound and upload it yourself. Zynsta does not post to LinkedIn or add a watermark. Use footage and images you have permission to publish. Re-encoding may change metadata, and the app cannot guarantee how a platform will label a video.

### Faster previews and exports

Choose **Editing tools → Video → Aspect ratio**. Vertical (9:16) is the default. Portrait (4:5) exports at 1080 × 1350, square (1:1) at 1080 × 1080, and landscape (16:9) at 1920 × 1080. Landscape puts graphics beside the presenter. Review the framing and choose **Save edits** to remember the ratio for this project. Switching formats leaves the duration unchanged.

Use **Editing tools → Video → Export size** to change quality. For vertical video, the default 1080 × 1920 at 30 fps is intended for publishing. The 720 × 1280 draft runs at 15 fps for quick reviews. Motion looks less smooth in drafts. Set the size back to 1080p before the final export. Both modes keep speech at normal speed.

Each project remembers processed audio, detected pauses and its last successful render. Exporting the same edit makes another file from that render. Changing just the thumbnail replaces the cover on a copy. Changing captions, media, effects, timing or resolution triggers a fresh render. A deleted or modified output is never required to continue editing.

If the server is busy preparing another edit, preview requests retry for up to 30 seconds. For a longer wait, choose **Edited preview** again when that task finishes. You do not need to save to retry.

### Video thumbnails

**Editing tools → Thumbnail** defaults to **Auto**. Zynsta compares sample frames from the edited video for detail and exposure. For manual control, pause **Edited preview** and click **Use frame**. This pins a position on the edited timeline. Reselect it after changing cuts if the moment moves.

**Export MP4** embeds the thumbnail without inserting any opening frames. The dashboard also saves a matching JPEG in Downloads and offers **Download JPEG**. Some players ignore embedded artwork. Use the JPEG when a platform asks for a cover image. To retrieve a previous thumbnail, select the export and click **View exported thumbnail**. Older exports without embedded artwork get an automatic JPEG on demand. They remain unchanged. Separate JPEG copies in Downloads remain until you remove them.

### Inputs and controls

Use a vertical recording with clear English speech, ideally **1–3 minutes**. Each recording needs an audio track and must be **10 minutes or shorter**. Nonvertical footage can have bars. Audio-only projects display a waveform.

| Input | Accepted extensions |
| --- | --- |
| Video | MP4, MOV, M4V, WebM, MKV, AVI |
| Audio | M4A, MP3, WAV, AAC, FLAC, OGG, Opus, CAF |
| ZIP in the dashboard | Pick one supported video if the archive contains several. Extract encrypted archives in Finder first. |

Codec support varies. The importer checks available disk space and reserves 1 GB. Rendering, ZIP extraction and separate Downloads copies need additional space.

| Editing tools | Effect |
| --- | --- |
| Presenter | Choose **Circle** or **Rounded box** for the smaller presenter during visuals. |
| Face framing and presenter zoom | Follow a single face and add subtle zoom. Disable framing for screens, slides or unreliable multi-person shots. |
| Motion graphics and playback line | Toggle diagrams and image overlays, or the thin progress line on the video. |
| Captions | Show or hide phrases. Choose Bold, Editorial or Mono and an accent color. |
| Level voice | Target −16 LUFS with FFmpeg. |
| Reduce steady noise | Apply local noise reduction to 48 kHz mono audio. Disable it if speech sounds thin or you want to retain stereo. |
| Trim long pauses | Detect gaps below −38 dB lasting at least 650 ms and keep roughly 160 ms on each edge. Detected words are protected. |

## AI Director

Select **AI Director** in Editing tools. Choose **Technical** for diagrams and connected technical examples, **Storytelling** for a violet palette and illustrated chapters, or **Cinematic** for warm tones and more presenter-first compositions. Set intensity, caption visibility, face framing and pause trimming before generation. At high intensity, detailed examples can fill the frame while your original narration continues.

**Generate complete edit** plans and saves a sequence. **Local only** uses the on-device rules without Codex or image recognition. For a matching LLM lesson that uses the sky example, Technical can show a running example through prompt, token IDs, vectors, context and prediction. The token IDs are specific to the Whisper English tokenizer. The vectors and weights are illustrations. For other subjects the director uses the general animation library.

Use the colored strip under Visual style to jump to each scene. Green shows a full graphic, blue puts graphics above the presenter and violet puts the presenter above the graphic. Landscape uses side-by-side layouts. In **AI & motion** each scene has an optional layout override. Changing the style or intensity updates the preview. Generate again to replan the pacing. **Classic inset** keeps the old renderer. Audio-only projects retain the waveform layout.

### Background music

Under **Editing tools → Background music**, click **Add song** and select a local MP3, WAV, M4A, AAC, FLAC or OGG file you have permission to use. Choose a track at least one second long and up to 100 MB. Play **Edited preview** to hear your voice and music together.

Music starts at 12% volume with a three-second fade at each end. **Lower during speech** reduces the music level by 40% while you speak. Short tracks loop to fit and keep playing across cuts. Adjust the mix, replace the track or remove it, then **Save edits** or **Export MP4**. Imported audio stays in the project folder. Your original recording stays unchanged.

## Motion and images

### Automatic card text and subtitles

Open **AI & motion** to see the nearby speech under each card. Missing titles, supported steps and terminal text are filled automatically from the timed transcript, including on older projects. Fields with a green outline follow changes to speech or timing. Typing your own value overrides that field. Clear it to restore automatic text. The same subtitle grouping is used in the player, SRT and video export. **Show subtitles in video** controls visibility without deleting the transcript.

### Add a diagram

The local planner matches phrases and keywords in the transcript. It can miss unfamiliar topics. For precise control, pause **Original video** at a spoken idea, choose **Motion editor → Add card** and enter a start time in **original recording seconds**, before silence cuts.

For example, if you describe uploading a video at 12.5 seconds, set the time to `12.5`, choose `flow`, enter `How the editor works` and type `Upload | Edit | Preview` in the steps field. The boxes appear progressively above the presenter.

| Style | Use it for |
| --- | --- |
| `flow`, `compare`, `list` | Connected steps, two alternatives or a stack of components. Use two or three labels of up to 16 characters and a title up to 32 characters for the larger diagram layout. |
| `network`, `bars`, `tokens`, `metric`, `terminal` | Network layers, illustrative vectors, text pieces, a stated number or a code fragment. |
| `prompt`, `tokenize`, `embedding`, `layers`, `attention`, `predict`, `generate` | A specific LLM lesson using a sky question. Use these only when the example fits. |
| `overview`, `typing`, `split`, `pieces`, `stack`, `context`, `odds`, `append`, `loop` | A next-word prediction walkthrough using “The sky is…”. |

General cards usually last up to 4.4 seconds. Connected diagrams can bridge gaps up to 5.5 seconds. Technical scenes can run up to 8 seconds. A later cue can shorten a scene. Title-only cards are suppressed. Use **Restore automatic** to discard the custom plan on the next save. Imported images retain their placement. Remove a photo with its × button.

### Add a photo or screenshot

1. Pause the original or edited preview at the right moment. Click the image button beside **Motion editor**.
2. Describe the image first, for example `Processor close-up`. Enter an optional exact spoken phrase before importing to place it at that phrase. If the phrase is missing or repeated, choose a more precise phrase or clear it to use the paused time. Choose a local file for immediate import, or paste a **direct public HTTPS image URL** and click **Add link**. A web page URL will usually fail.
3. Use a still JPEG, PNG or WebP up to 10 MiB and 32 megapixels. If the website blocks downloads, use a permitted local copy. The website receives a request from your Mac.
4. Adjust the source second. Click the thumbnail to check the image in the edited preview. User images take priority over diagrams, including when Motion graphics is disabled. Click **Done → Save edits**. The project keeps a resized WebP for future exports even if you remove its card.

## Optional Codex planning

**AI Director** saves an edited preview from the transcript. Drop a recording and photos together, or click the button at the top of Editing tools for an existing video. Add up to 16 photos (JPEG, PNG or WebP, 10 MB each) and choose **Generate complete edit**. No labels or timestamps are required. Existing photos retain their times. The Director replaces previous diagrams and enables motion. It respects your subtitle, framing, pause and audio selections. Export MP4 remains a separate action.

Leave **Auto edit future imports with Codex** checked to run automatically in this browser. Turn it off under **Library**. Local transcription, preview and ordinary rendering do not require Codex.

**What goes to Codex.** Auto edit sends transcript words, source times, directions, reserved photo labels and resized JPEG copies of the newly selected photos through the signed-in CLI. The recording stays local. The editor verifies matching speech, spaces scenes after pause removal, and reports unused pictures. If Codex fails, local rules can still animate the narration. They cannot inspect photo content. Project copies of imported images remain on disk, including unused pictures. Temporary JPEGs are deleted after planning.

Zynsta looks for the Codex executable bundled with the ChatGPT Mac app first, then for `codex` on the server's PATH. If needed, install the [Codex CLI](https://developers.openai.com/codex/cli/). For the standalone CLI, run these commands in Terminal and follow the sign-in prompts. Skip login if already signed in.

```sh
codex --version
codex login
codex login status
```

Restart Zynsta after changing your PATH. For manual control, open **AI & motion**, enter a brief of up to 400 characters and choose **Plan diagrams only**. Here’s a sample brief you can adapt.

> Keep the first sentence full-screen. Show a cost comparison when I mention subscriptions. As I describe uploading, animate Upload → Editor → Preview. Leave room for my processor photo. Keep my face in a circle during the diagrams.

Confirm the request, review the proposed replacement plan, then choose **Done → Save edits**. Select **Circle** in the presenter control separately. The planner selects existing visual components. It does not generate photos, browse for images or change the recorded audio.

**Diagram-only data and usage.** The request includes edited transcript words, timestamps, your brief, editing guidance and any image labels, IDs and placement times. The planner does not attach the recording, image files or source URLs. Anything you type in a label or brief is included. The signed-in account's usage limits or charges apply.

To customize future plans, edit the **Narration-driven portrait edits** section of [SKILL.md](.agents/skills/video-editor/SKILL.md). Keep the heading intact because [suggest.mjs](suggest.mjs) reads it by name. Request a fresh plan afterward. For local automatic rules, edit [director.mjs](director.mjs) and restart the server. Existing saved plans take precedence.

## Optional Groq transcription

Dashboard imports use local Whisper Base English. To use Groq's `whisper-large-v3` instead, prepare a recording from Terminal. This sends **the extracted WAV audio and the contents of [vocabulary.txt](vocabulary.txt)** to Groq. Replace the example vocabulary with your own names and technical terms first. Provider charges or limits may apply.

1. Create your own key in the [Groq console](https://console.groq.com/keys).
2. From the repository folder, run the command below with your actual recording path. Keep the final `--groq` flag.
3. Paste the key **only at the hidden prompt** and press Return. The prompt displays no characters. The helper passes the key through standard input for this run. It does not load a `.env` file.

```sh
npm run groq -- "/path/to/my recording.mov" --groq
```

Check the printed model or the project's `review.json`. If the cloud request fails, preparation falls back to local Whisper. Open or refresh the dashboard and choose the new project in **Library**. Avoid uploading the same clip again unless you want a second local project.

To compare against Groq without replacing the active transcript, run this on the most recently prepared project. The result goes into `groq.json`.

```sh
bash cloud.sh compare.mjs "$(cat projects/latest)"
```

Never paste keys into the README, source code, a GitHub issue or a shared screenshot. Revoke any exposed key and create a replacement.

## Command reference

Run these from the repository root. The optional `zynsta` shortcut works from any directory. Quote paths with spaces. CLI preparation accepts a recording path directly, including a path outside the repository. Use the dashboard for ZIPs.

| Command | Purpose |
| --- | --- |
| `bash setup.sh` | Install locked dependencies and check the Whisper model. Stop the server first when reinstalling. |
| `npm start` | Run the Zynsta dashboard on port 4317. |
| `npm run prepare-video -- "/path/to/video.mov"` | Prepare a new local project, transcribe it and update `projects/latest`. |
| `npm run groq -- "/path/to/video.mov" --groq` | Prepare a project with optional cloud transcription. |
| `cat projects/latest` | Print the last prepared project path. Switching projects in the UI does not change this file. |
| `npm run studio` | Launch the separate Remotion development preview for the last prepared project. |
| `npm run render` | Render that project to a new MP4 in its folder. Only the dashboard automatically tries to copy it to Downloads. |
| `node test.mjs` | Test timeline cuts, motion selection, framing, image safeguards and a simulated Codex response without an API key. |
| `shasum -a 256 -c docs/models.sha256` | Verify installed model files independently. |
| `npm run explainer` | Render the separate 1920 × 1080 LLM demonstration using `explainer/public/voice.wav`. See the [storyboard](explainer/Storyboard.md). |

To preview or render a specific project, replace `take-ABC123` with an existing folder name. Use a relative path without a trailing slash. Stop Remotion Studio with Control+C before running the final command in the same Terminal.

```sh
ls -d projects/take-*
node preview.mjs plan projects/take-ABC123
npm run studio -- projects/take-ABC123
npm run render -- projects/take-ABC123
```

### Local HTTP interface

The dashboard uses the Node server in [server.mjs](server.mjs). These routes are internal and may change. With Zynsta running, use a second Terminal for read-only checks.

```sh
curl -fsS http://127.0.0.1:4317/job
curl -fsS http://127.0.0.1:4317/list
curl -fsS 'http://127.0.0.1:4317/take?id=take-ABC123'
```

| Route | Purpose |
| --- | --- |
| `GET /job`, `GET /list`, `GET /take?id=…` | Processing status, local project inventory and a project's settings, transcript, cues and exports. |
| `GET /media`, `GET /download` | Stream project media or download an export using the project ID and file name. |
| `POST /upload`, `POST /choose` | Import a recording or select a video from a ZIP. |
| `POST /draft`, `POST /save`, `POST /render` | Prepare a preview, save edits or create an MP4. |
| `POST /image`, `POST /suggest`, `POST /auto`, `POST /find-photo` | Import an image, request a plan, save an automatic edit or find a photo. |
| `POST /reveal`, `POST /delete-permanently` | Reveal a Downloads copy or review and confirm permanent deletion. |

Use the UI for changes. The server checks the Host header and requires the matching Origin on POST requests. It has no user login or tenant isolation. Keep it on the loopback address. Do not expose it to the public internet. Project responses can contain local paths and private transcripts.

## Storage and deletion

The repository folder is also the working directory. **Back up your recordings and projects before deleting or replacing a clone.** Git ignores local projects, so a new clone will not restore them.

| Location | Contents |
| --- | --- |
| `input/` | Dashboard imports and extracted clips. A CLI project can reference a source elsewhere. |
| `projects/take-…/review.json` | Source path, duration, transcription model and review reminders. |
| `projects/take-…/transcript.json` | Text and timed words. The first save preserves a copy in `original.json`. |
| `projects/take-…/speech.wav` and `media/` | Transcription audio, playback media, processed voice and imported images. |
| `projects/take-…/settings.json`, `motion.json`, `faces.json`, `timeline.json` | Saved controls, custom cards, face samples and the generated render plan. Some files appear only after a feature runs. |
| `projects/take-…/preview-*.mp4` | Individual exports. Rendering again creates a new file. |
| `~/Downloads/Zynsta-*.mp4` | Separate copies created on dashboard export. |
| `models/whisper/`, `node_modules/`, `.cache/` | Model, dependencies and local working data. The cache can include recordings and planner responses. |

In **Library**, open **File locations** to see project paths. In Finder use **Shift+Command+G** to open a path. From Terminal in the repository, run `open projects` or `open input`.

- To remove **one export**, select the version above the player, then choose **Delete export**.
- To remove a **whole project**, open **Library → Delete project**. This includes the project's media, transcript, settings and all exports inside its folder.
- For **other copies**, review optional imported and matching Downloads copies separately. They start unchecked. Renamed or modified Downloads files can remain. Review the paths before choosing **Delete permanently**. Selected files bypass Trash. This cannot be undone. Files already in Trash are untouched.

## How the code fits together

| Stage | Main files |
| --- | --- |
| Dashboard and playback | [index.html](index.html), [ui/studio.js](ui/studio.js), [live.js](live.js), [src/player.jsx](src/player.jsx) |
| Upload and preparation | [import.mjs](import.mjs), [archive.mjs](archive.mjs), [prepare.mjs](prepare.mjs) |
| Recognition | [transcribe.mjs](transcribe.mjs) runs quantized English Whisper on CPU with overlapping chunks. [groq.mjs](groq.mjs) handles the optional cloud request. |
| Timing, voice and framing | [timeline.mjs](timeline.mjs), [audio.mjs](audio.mjs), [FaceTrack.swift](FaceTrack.swift), [src/framing.mjs](src/framing.mjs) |
| Motion and images | [motion-ui.js](motion-ui.js), [director.mjs](director.mjs), [suggest.mjs](suggest.mjs), [images.mjs](images.mjs), [src/Diagram.jsx](src/Diagram.jsx) |
| Composition and export | [src/Edit.jsx](src/Edit.jsx), [src/index.jsx](src/index.jsx), [preview.mjs](preview.mjs), [download.mjs](download.mjs) |
| File removal | [trash.mjs](trash.mjs) |

### Custom motion plans

Prefer the Motion editor. If editing a project's `motion.json` directly, back up the existing file, stop editing that project in the dashboard, and use an array like this one for a clip longer than 6 seconds.

```json
[
  {"at": 1.2, "type": "flow", "title": "Editing pipeline", "items": ["Upload", "Edit", "Preview"]},
  {"at": 5.6, "type": "compare", "title": "Two approaches", "items": ["Manual", "Automated"]}
]
```

Use up to 150 cues. Each start must be at least zero and less than the original duration. Validation allows a title of up to 54 characters and four items of up to 32 characters each. Shorter labels fit better. Import images through the UI so the app can create the matching asset ID. Refresh the dashboard to load external changes.

## Troubleshooting

| Symptom | What to check |
| --- | --- |
| Browser shows 403 or cannot connect | Run `npm start` in the project directory. Open `http://127.0.0.1:4317` exactly. If the launcher opened too early, refresh after the server prints the URL. |
| Port 4317 is already in use | Try the existing dashboard. Inspect the listener with `lsof -nP -iTCP:4317 -sTCP:LISTEN`. Stop your own previous server with Control+C before restarting. |
| `zynsta` is unknown | Open a new zsh window, run `whence -v zynsta` and verify the launcher path and SSD mount. |
| Model verification fails | Check the failing filename with `shasum -a 256 -c docs/models.sha256`. Move only the damaged model file aside and rerun `bash setup.sh`. Setup skips downloading files already present. |
| Media binary missing or wrong architecture | Check `node -p process.arch` prints `arm64`. Run setup on this Mac instead of copying another machine's dependencies. |
| Import fails | Download cloud-only files to disk, check free space and duration, and try an H.264 MP4 with AAC audio. An audio track is required. |
| Poor captions or too few diagrams | Correct the transcript, check **Motion graphics**, then add cards manually or request a Codex plan. Review saved custom cards before restoring automatic mode. |
| Face tracking unavailable | Check `swiftc --version` and install the Apple Command Line Tools. If detection fails, the editor can keep the source framing. |
| Codex unavailable | Check sign-in and the executable used by [suggest.mjs](suggest.mjs). Run `codex exec --help` to check support for the requested flags. Local motion editing still works. |
| Export or download fails | Verify Chrome's installation path, free disk space and macOS folder permissions. Check the server Terminal for errors. If rendering finished, look in the project folder or use the header download button. |

## Build an AI storyboard

After import, review any uncertain transcript words. Open **AI & motion**, optionally describe your visual direction, then choose **Build storyboard**. The signed-in Codex CLI receives transcript text, timings, existing image labels and your direction. Planning uses speech, not video or photo analysis.

Each request shows its source time and spoken phrase. Choose **Upload** beside a request to place your own still there. Edit search terms before using **Find missing images online** to fill remaining requests. Openverse receives the terms. The editor downloads matching stills from their hosts and stores source details as `<asset>.source.json` in the project. Check the linked source, rights and visual relevance before using a result. Replace or skip individual images as needed.

Choose **Apply draft** to enable captions, graphics and face framing. Existing photos stay in place. Review the cards, click **Done**, preview and **Save edits** before exporting. Unapplied storyboard requests are temporary. The manual image and automatic diagram tools remain available without Codex.
