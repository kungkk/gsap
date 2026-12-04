# Vow — Cinematic Transitions

A local wedding-portrait transition studio with 10 seekable GSAP transitions, local sample art, image upload, on-device preset saving, and MP4 export.

## Start the studio

Install Node.js 20 or later and FFmpeg with the libx264 encoder:

1. Run npm install.
2. If Google Chrome is not installed, run npx playwright install chromium.
3. Run npm start.
4. Open http://127.0.0.1:4173.

Set FFMPEG_PATH before starting the server if FFmpeg is not on PATH. The app and sample portraits work without external images, fonts, or CDN scripts after package and browser installation.

The Export MP4 button renders a 1080p frame sequence from fixed GSAP timeline positions, then encodes it as H.264 MP4 with FFmpeg. This avoids MediaRecorder codec differences. Exports use the selected transition, duration, intensity, and current uploaded portraits. Chrome or Playwright Chromium and FFmpeg are required for server-side export.

## Use your portraits and save a preset

Use the Portrait A and Portrait B buttons to upload local images. Choose the duration and intensity and select a transition, then choose Save settings. The app stores the preset and image data in this browser on this device using IndexedDB. Nothing is uploaded to a service. Browser storage can be cleared through the browser's site data controls.

## Reusable GSAP transition API

transitions.js exposes window.VowTransitions.names and window.VowTransitions.createTransition(index, elements, options). It returns a paused GSAP timeline. Use progress(0.5), progress(1), pause(), play(), and kill() from a HyperFrames composition.

The elements object requires from and to. Optional targets are overlay, veil, bloom, frame, split, and bokeh. They activate the matching overlays; bokeh is a container with circle children. The options are duration in seconds (default 2.4) and intensity from 0 to 1 (default 0.6). Indexes are zero-based and follow names.

Example:

    const timeline = VowTransitions.createTransition(0, {
      from: document.querySelector("#portrait-a"),
      to: document.querySelector("#portrait-b"),
      overlay: document.querySelector("#light-leak")
    }, { duration: 2.8, intensity: 0.65 });
    timeline.progress(0.45);

## Renderer check

Run npm run verify:renderer to seek every transition to 0, 25, 50, 75, and 100 percent in Chromium. It checks all 50 states for browser errors and valid rendered bounds.

## HyperFrames renderer check

The server export path uses the same Chromium renderer and seeks the animation timeline frame by frame. It captures a 1920×1080 stage at 30 fps. For a HyperFrames composition, use the same viewport and local images, wait for both images to decode, then map frame progress to timeline.progress(progress). Check the output at 0, 0.25, 0.5, 0.75, and 1 before producing a final film; browser engines can differ slightly in CSS filters and backdrop-filter.

The vendored GSAP 3.15.1 bundle is from the official GreenSock repository and retains its copyright and license notice. See https://gsap.com/licensing for license terms.

## Files

- index.html — responsive preview interface.
- styles.css — responsive visual styling.
- app.js — controls, uploads, local preset storage, and renderer bridge.
- transitions.js — reusable GSAP transition library.
- vendor/gsap.min.js — local GSAP bundle.
- server.mjs — local server and MP4 export endpoint.
- assets/portrait-a.svg, assets/portrait-b.svg — local sample portrait illustrations.
