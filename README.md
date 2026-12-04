# Vow — Cinematic Transitions

A responsive, standalone wedding portrait transition demo. Open `index.html` in a modern browser with an internet connection; GSAP, fonts, and the sample portraits are loaded from CDNs/Unsplash. For an offline demo, download GSAP into the folder and replace the CDN script URL with `./gsap.min.js`, and use local portrait files.

## Replace the portrait slots

In `index.html`, replace the two entries in the `photos` array with your own image URLs or relative paths, for example `./images/portrait-a.jpg` and `./images/portrait-b.jpg`. Keep the existing `<img id="imageA">` and `<img id="imageB">` elements, or change their `src` values directly. Use images with matching orientation and crop. Remote images need to permit cross-origin loading only if you later capture pixels from a canvas; ordinary display does not require that.

## Transition library

The demo exposes `window.VowTransitions` with a `names` list and a `createTransition(index, elements, options)` method. The returned GSAP timeline is paused and can be played or sought with `.play()`, `.progress(0.5)`, `.pause()`, and `.kill()`. The interactive preview includes complete, tailored visual treatments for all ten effects; it is also fully seekable via its scrub bar.

`elements` accepts `{ from, to, overlay, veil, bloom, frame, split, bokeh }`, where each value is a DOM element or GSAP target. `from` and `to` are required. The other elements are optional effect layers used by transitions that need them. `bokeh` should be a container with circle children. `options` accepts `duration` (seconds, default `2.4`) and `intensity` (0–1, default `0.6`). A minimal use:

```js
const timeline = VowTransitions.createTransition(0, {
  from: document.querySelector("#portrait-a"),
  to: document.querySelector("#portrait-b"),
  overlay: document.querySelector("#light-leak")
}, { duration: 2.8, intensity: 0.65 });

timeline.progress(0.45); // deterministic still frame
timeline.play();
```

Transition indexes (zero-based) are listed in the `names` array, in this order: Cinematic Fade Reveal, Focus Pull Reveal, Light Leak Sweep, Double Exposure Blend, Film Frame Wipe, Dreamy Veil Reveal, Ken Burns Crossfade, Split-Screen Reveal, Golden Hour Bloom, Soft Bokeh Dissolve.

## HyperFrames integration

Load GSAP and this page's library code in the HyperFrames project, then create one timeline per cut and map the frame's normalized progress to `timeline.progress(progress)`. A normalized value of `0` is the outgoing frame; `1` is the incoming frame. Avoid relying on wall-clock playback in a frame renderer. Seekable GSAP tweens, fixed input images, and seeded/static effect parameters are suitable for deterministic rendering. This demo's Soft Bokeh Dissolve uses a fixed set of circles, so its visuals do not change between renders. If replacing that effect with randomized particle creation, use a seeded random source and create all particles before rendering.

Renderer caveats: CSS `filter`, `clip-path`, and `backdrop-filter` support varies across headless/browser renderers. `backdrop-filter` on the veil is decorative and can be removed if unsupported. Keep all portrait assets local or at stable URLs available to the render machine, wait for images and fonts to load before capture, and ensure the renderer uses the same viewport and device scale. Cross-origin images can taint canvas-based capture; local assets avoid this. Test a handful of progress points in the actual HyperFrames renderer, as it may capture frames before remote resources finish loading.

## Files

- `index.html` — complete demo, responsive styling, preview UI, and transition implementations.
- `README.md` — setup, image replacement, API, and renderer notes.
