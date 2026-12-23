# Prompt previews

Short looping videos for prompts in the prompt library, made once on a local machine and committed in
`prompt-library/media/<source>/`. `prompt-library/previews.json` lists them; `tools/prompt-library.mjs`
checks that every listed file exists. CI only copies them into the site.

A preview is only made when it shows the source's own work, not our guess at it:

| Source | How | Script |
|---|---|---|
| showheyohtaki/motion-prompt (MIT) | Each element's Canvas 2D reference implementation (`api/v1/en/e/NNN.txt` + `api/v1/kit/<pack>.js`) is a pure function of time; it is drawn frame by frame at 30 fps and encoded to H.264, 960x540. | `render-motion-prompt.mjs <checkout>` |
| Vincentwei1021/mg-styles-15 (MIT, films included) | The author's own films, scaled to 960x540 (vertical 540x960), audio dropped because the soundtracks use samples under their own licences. | `mg-styles-15-films.mjs` |
| Seokwoooo/lucian-uxui-prompt (MIT) | The repository's own gallery is built from a checkout (`src/build.mjs`); each element runs its own `@demo` steps (a scripted cursor) full screen in headless Chrome, dark theme, English copy; one run is recorded with the DevTools screencast and cropped to the element. | `record-lucian.mjs <checkout>` |
| apenasdouglas/ai-motion-library (MIT) | The author's four demo GIFs are 2x3 grids, one cell per effect; each of the 24 effects gets its own cell, scaled 2x. The scene recipes have no demo and keep the generated cover. | `ai-motion-library-gifs.mjs` |
| anstapnever/snow-globe, ezjones/cab-9-chase, millZach/agent-demos (MIT) | The authors' own films made with Claude Opus 5.6, whole length, audio dropped: `ffmpeg -an -vf "scale=960:540,fps=24" -crf 30 -maxrate 1100k` (854x480, `-crf 32 -maxrate 800k` for the two fast films), poster = one frame at 640 px wide. | by hand, 2026-12-23 |
| lumtekvn/lumreels (MIT) | The project's own sample videos from reels.lumtek.net, scaled to 432x768, audio dropped: `ffmpeg -an -vf "scale=432:768,fps=30" -crf 30 -maxrate 700k`; poster at 5.5 s. | by hand, 2026-12-23 |
| heygen-com/hyperframes registry blocks (Apache-2.0) | We render every template ourselves from its source at the pinned commit. Name tags and four small graphics are then cropped to a 960x540 part of the frame so they can be read. | `hyperframes-templates.mjs` |
| deenukhan/animation-styles, acooldora/launch-video-skills, fournarin/claymation (MIT) | The authors' own films, whole length, no sound: `ffmpeg -an -vf "scale=540:676" -crf 27 -maxrate 1000k` (854x480 for wide films, 432x768 for vertical ones). | by hand, 2026-12-24 |
| anstapnever/astra-animation-styles (MIT) | The author's animated WebP previews, decoded frame by frame in Chrome with their own timing and encoded at 24 fps. | by hand, 2026-12-24 |
| VaneAi888/dinggao-ui (MIT, free components), RayVelez27/instalanding.ai (MIT) | The author's own page on a virtual clock in headless Chrome, 30 fps; pages that wait for a visitor get a few scripted clicks, drags or scrolls. Small controls are cropped to the middle of the page. | `record-pages.mjs <folder with both checkouts>` |
| GovinduSasanka/opus-motion-library (MIT) | We render each motion from the author's Remotion code with its default settings, 854x480, 30 fps, at most 10 seconds. | `render-opus-motions.mjs <checkout>` |
| kokonut-labs/kokonutui (MIT, free components) | The demo on each component's docs page, on a virtual clock in headless Chrome with a scripted pointer; small parts are shown larger. | `kokonut-harness.py`, then `record-kokonut.mjs <address>` |
| lewislulu/html-ppt-skill, krisuuu2/code-animation-skill (MIT) | Each slide effect alone on a dark page with its default colours; the four films are drawn one exact frame after another. | `record-canvas.mjs <folder with both checkouts>` |
| tugrawork-creator/saas-motion-kit (MIT) | Seven are the author's finished films, muted, from the repository's releases. For the other 103 we photograph the four key frames on the author's theme page and show them one after another. | `saas-key-frames.mjs <checkout>` |
| manfye/blender-film-making (films CC BY 4.0) | The author's three films, muted, 960 px wide. | ffmpeg |

Not done: AI CSS Animations (the site's videos are not covered by its CC0 statement for prompts, so they
are linked, not copied), youtube-ai-motion-graphics, film-director and athemeroy (pipeline and research prompts, no
per-prompt demo of their own).

`previews.json` fields: `video`, `poster` (paths under `prompt-library/`), `width`, `height`,
`duration_s`, `loop`, `how` (`rendered`, `author-film`, `recorded-demo` or `author-gif`), `from` (the exact source files and commit),
`credit`.
