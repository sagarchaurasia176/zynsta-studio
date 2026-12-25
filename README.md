# Zynsta Studio

Turn a short English recording into a vertical video for LinkedIn. Zynsta transcribes your speech, trims long pauses and adds captions and animated diagrams. Review the edit and export a **1080 × 1920 MP4 at 30 fps**.

Runs locally on an **Apple Silicon Mac**. No API key required.

![Zynsta Studio showing the presenter in a circle below an animated diagram of server and AI costs](https://res.cloudinary.com/dc3mdr2ol/image/upload/v1798192922/Screenshot_2026-12-25_at_14.58.02_v8fsda.png)

## Quick start

Install [Node.js 26](https://nodejs.org/en/download) and [Google Chrome](https://www.google.com/chrome/). If you need Apple's Command Line Tools, run `xcode-select --install` first.

```sh
git clone https://github.com/sagarchaurasia176/zynsta-studio.git
cd zynsta-studio
bash setup.sh
npm start
```

Open **[http://127.0.0.1:4317](http://127.0.0.1:4317)**. Click **New video**, choose a clip, check the transcript and click **Export MP4**. Finder opens with your finished video selected.

Next time, double-click **Start Zynsta.command** or [set up the `zynsta` shortcut](GUIDE.md#launch-from-any-directory). Press **Control+C** in Terminal to stop the server.

<details>
<summary>See the audio-only editor with captions and animated diagrams</summary>

![Zynsta Studio showing the transcript, animated token diagram and editing controls for a sample lesson](docs/studio-demo.png)

</details>

## Privacy

Recordings and edits stay on your Mac by default. Optional [Groq transcription](GUIDE.md#optional-groq-transcription) sends audio and vocabulary to Groq. Optional [Codex planning](GUIDE.md#optional-codex-planning) sends transcript text, timing and editing instructions, including image labels.

[Full guide](GUIDE.md) · [Motion and images](GUIDE.md#motion-and-images) · [Troubleshooting](GUIDE.md#troubleshooting)
