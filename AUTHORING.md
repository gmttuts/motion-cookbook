# Authoring an entry

Every entry is one folder, `entries/<id>/`. The two reference entries are `kinetic-title` (original) and `lower-third-mask` (adapted from an Apache-2.0 source). Copy the closer one and change it. For a Remotion entry, copy `kinetic-title-remotion` and read [Remotion entries](#remotion-entries). For an fframes (Rust) entry, copy `kinetic-title-fframes` and read [fframes entries](#fframes-entries).

```
entries/<id>/
  entry.json          manifest, checked against schema/entry.schema.json
  prompt.md           remix prompt, "## Tiếng Việt" and "## English" sections
  NOTICE.md           adapted or vendored entries only: source, commit, every change
  upstream/           adapted entries only: the unmodified source file and its LICENSE
  demo/               a HyperFrames project that reproduces the demo exactly
    index.html        root composition, data-composition-id="main"
    hyperframes.json  meta.json  package.json
    assets/fonts/     every font the demo uses, as files
  baseline/           written by the build (small JPEG frames, kept in git)
  verification.json   written by the build
```

## Rules for the demo

**One composition, two languages.**
- `demo/index.html` declares its variables in `data-composition-variables` on `<html>`.
- One of them is `lang`, an enum with options `vi` and `en`, default `vi`.
- The script reads variables with `window.__hyperframes.getVariables()` and picks its copy from a `COPY = { vi, en }` table.
- The build renders both languages from the same file.

**Vietnamese text.** These rules come from tests across HyperFrames, Remotion and fframes.
1. `normalize("NFC")` every string that reaches the screen, including variables.
2. Split text for animation with `Intl.Segmenter(lang, { granularity: "grapheme" })`. Never use `split("")` or per-code-unit loops.
3. Ship fonts as files in `demo/assets/fonts/`. Every `@font-face` family needs a file whose `unicode-range` covers U+1EA0-1EF9. The validator rejects families without one.
   - `shared/fonts/` has Be Vietnam Pro 400/600/800, Latin and Vietnamese subsets, OFL-1.1. Copy what you use, plus `BeVietnamPro-OFL.txt`.
   - Roboto-style "latin" subsets render Vietnamese in a fallback font **with no warning**.
4. Masks leave room around the glyphs.
   - `overflow: hidden` reveals: about 0.32em above the caps (stacked marks: Ẩ, Ỗ, Ữ) and 0.18em below the baseline (dot below, descenders).
   - `clip-path: inset()` clips to the element's own box. The padding must be on the clipped element itself, not on a wrapper.
5. Hidden text starts far enough outside its mask.
   - With `yPercent: 110–115`, the stacked mark of "Ấ" or the tilde of "ễ" already shows inside the mask at frame 0.
   - Start hidden text at `yPercent: 150–160`.
   - Neither `check` nor the clip probe catches this. Look at frame 0 and at the first frame of each reveal.
6. Test with marks that stress the layout: stacked marks on capitals, the dot below, and long words.

Other lessons from the first 12 entries:
- **Initials from Vietnamese names:** drop tone marks but keep letter marks. "Đỗ Ngọc Ánh" becomes "ĐA"; "ĐÁ" reads as the word "đá".
- **Word spacing:** negative tracking plus the horn on ư/ơ can merge words ("tự nhiên"). Add `word-spacing: 0.06em`, and give word masks about 0.08em side padding.
- **Number formats:** use `Intl.NumberFormat(lang)`. vi writes 1.200.000, 9,5 and "199.000 ₫"; en writes 1,200,000 and 9.5. The ₫ sign (U+20AB) is only in the Vietnamese subset, and a fallback is silent.
- **Reading time:** `check`'s `line_unread` counts each Vietnamese syllable as a word, so Vietnamese lines need roughly twice the hold time of their English equivalents. Time the demo for the Vietnamese copy.
- **Vertical video:** `check` tests text against the TikTok, Reels and Shorts safe zones together. The common safe band is about y 288–1248, narrowing to x 120–780 below y 840.
- **Captions:** show the script's words with the recogniser's timings. Whisper hears tones and numbers wrongly ("ma" six times for the six tones; "25/12" as "25 tháng 12"). Align on tone-stripped keys.
- **Caption hard kill:** write `tl.set(el, { opacity: 0 }, end - 0.02)`, without `visibility: "hidden"`. On hyperframes 0.10.49 with software, screenshot capture (GitHub Linux runners, or `--low-memory-mode --no-browser-gpu`) a set that wrote visibility hid the caption group for its whole clip, while macOS renders looked right. Reproduce CI locally with those two flags.
- **SVG stroke drawing:** tweening the CSS property `strokeDashoffset` on a `pathLength="1"` path jumps from hidden to whole in one frame. Tween the attribute instead (`attr: { "stroke-dashoffset": 1 }` → `0`), or use lengths from `getTotalLength()`.
- **Gradients:** large radial glows in saturated colours over near-black can band after encoding. Check the poster at full size.

**HyperFrames contract** (version 0.10.49):
- One paused GSAP timeline registered as `window.__timelines["main"]`.
- No `Date.now()`, unseeded `Math.random()`, timers, network fetches or `repeat: -1`.
- Never put a CSS `transform` on an element GSAP transforms. Set starting states with `fromTo`, not CSS or `gsap.set`.
- Animate transforms and opacity, not `left`, `top`, `width` or `height`.
- Remote resources: only `https://cdn.jsdelivr.net/npm/gsap@3.15.0/dist/...`. Everything else lives in `demo/assets/`, referenced as `assets/...`.
- Intended overflow: `data-layout-allow-overflow` on the element.
- Images: draw them in SVG/CSS, or use files you made. No stock photos, no real brand logos, no real people's photos.

**Block-safe.** The registry ships every demo as a HyperFrames block that people mount inside their own project with `hyperframes add <id>`. `tools/blockify.mjs` rewrites every `data-composition-id="main"` (in the attribute, CSS and JS) and `__timelines["main"]` to the entry id. The build's **mount probe** renders the poster frame standalone and mounted, with `lang: "en"` and every colour variable changed; the two must match. To pass:
- Refer to your own root only as `[data-composition-id="main"]`, in CSS and JS: `const ROOT = document.querySelector('[data-composition-id="main"]')`.
  - Never use `:root`, `html`, `body` or `#root` for anything visible; they belong to the host page once mounted.
  - Keep `html, body { width; height; overflow }` sizing only. Paint the background on the root.
- Declare CSS custom properties on `[data-composition-id="main"] { --accent: ... }`. Never set them on `document.documentElement`.
  - Mounted, HyperFrames wraps the content in an inner `[data-hf-inner-root]` that re-declares the defaults, so a value set only on `ROOT` is hidden. Set it on both:
    ```js
    const setVar = (name, value) => { for (const el of [ROOT, ...ROOT.querySelectorAll(":scope > [data-hf-inner-root]")]) el.style.setProperty(name, value); };
    ```
  - With `setVar`, CSS that derives from the variable (`color-mix()`, gradients, `fill: var(--accent)`) follows it once mounted; no inline copies are needed. A value baked into an SVG attribute (`fill="#ff8a3d"`) does not, so use `fill="currentColor"` or CSS.
- Set `ROOT.lang`, not `document.documentElement.lang`.
- Query your own elements inside the root (`ROOT.querySelector("#title")`). The host page may use the same ids.
  - GSAP string targets such as `"#name"` search the whole page. Build the timeline inside `gsap.context(() => { tl.to("#name", ...) }, ROOT)`, or use element references or `gsap.utils.selector(ROOT)`. Validate rejects unscoped string targets.
- Give the root `overflow: hidden`. Once `body` no longer clips, layers that overscan (`inset: -80px`) spill into the host page.
- Assets go under `assets/` with names unique to the entry (`assets/audio/<id>-vo.wav`), except the shared Be Vietnam Pro files, which are identical everywhere.

**Demos use a fictional brand.** The library uses "Nhịp" (a voice-notes app) or invents another neutral name. No real companies, products, store badges or people. Testimonials and numbers are clearly sample content.

**Length and size.**
- 1920×1080 at 30 fps unless the entry is about vertical video (1080×1920).
- Usually 4–8 seconds. Every entry has a held, readable moment for the poster.

## Rules for entry.json

- `id` is permanent and equals the folder name.
- Every reader-facing text is `{ "vi": ..., "en": ... }`. Write the Vietnamese naturally, not as a translation of the English.
- `variables` must match the demo's declaration exactly: ids, types, defaults and enum options.
- `beats[].at` and `demo.poster_at` and `demo.baseline_at` are seconds inside the demo.
  - Pick `baseline_at` at held moments (2–4 of them), not mid-motion.
  - `poster_at` is the moment that best explains the entry.
- `engine_reason` says why this engine, in one or two sentences, in terms a buyer would understand.
- `relationship`:
  - `original`: written here.
  - `adapted`: also needs `upstream` (repo, path, commit, license, url), `attribution`, `NOTICE.md` and `upstream/` (the unmodified source file plus its LICENSE).
  - Adapt only from MIT, Apache-2.0 or CC0 sources.
  - The HyperFrames registry is Apache-2.0. Pin it at commit `c2c28794160d0334d085ead940a123a3c7a7db35`, raw files at `https://raw.githubusercontent.com/heygen-com/hyperframes/<commit>/registry/<blocks|components>/<name>/...`.
- `accepted_warnings`: `hyperframes check` warning codes you keep on purpose, each with a `why`. Anything else shows as unreviewed.
- `made_by`: the agent and model that wrote it.
- Copy review: `node tools/review-doc.mjs <out.md>` writes every reader-facing sentence, Vietnamese beside English, for a person to review. Reviewed entries go in `reviews.json` (`{ "<id>": { "date": "YYYY-MM-DD" } }`); the site then stops showing "copy not yet reviewed". Remove an entry from it when its copy changes substantially.

## Rules for prompt.md

Two sections, `## Tiếng Việt` and `## English`, each with these parts:
- **Inputs** in `{braces}`
- **Direction**
- **Structure**, with times
- **Build**, including the Vietnamese rules that matter for this entry
- **Check**
- **Don't**

The prompt makes something *like* the demo. `demo/` is the exact version.

## Remotion entries

A Remotion entry has `"engine": "remotion"` and a `demo/` that holds **one `.tsx` file with one exported component**. That file is the exact demo, the Remotion Element the site publishes (`npx remotion elements use <entry page>`), and the component of the downloadable project. So it follows the Element rules:

- Imports only from `remotion`, `react` and `@remotion/*` packages. No relative imports, no other npm packages yet.
- Every variable in `entry.json` is a prop with a default in the signature, and nothing else has one: `export const KineticTitle = ({ lang = "vi", product = "Nhịp", accent = "#ff8a3d" }: Props) => ...`. Validate compares the two.
- Every value comes from `useCurrentFrame()`: no CSS transitions or animations, no `Math.random()` or clocks.
- Fonts from `@remotion/google-fonts/<Font>` with `subsets: ["latin", "vietnamese"]`. Without `"vietnamese"`, accented letters fall back to another font with no warning.
- Remaining text in a `COPY = { vi, en }` table, NFC, grapheme splitting with `Intl.Segmenter`, masks with 0.32em above and 0.18em below: the same rules as HyperFrames.
- Exits count back from `useVideoConfig().durationInFrames`, so a longer `<Sequence>` holds the scene longer.
- Files (a voice-over, an image) go in `demo/public/<id>/` and are referenced as `staticFile("<id>/<file>")` with a literal path. Validate checks that every `staticFile` has a file and every file is used. The Element payload lists them as assets, so `elements use` downloads them into the user's `public/` folder; the zip includes them too.
- Audio: `<Html5Audio src={staticFile(...)} />` from `remotion` (4.0.550 renamed `Audio`).
- A port of an existing brief sets `"same_brief_as": "<hyperframes id>"`; the site then shows both side by side. Port GSAP eases as small functions copied from GSAP's own source (`powerN.out = 1 - (1 - t) ** (N + 1)`; GSAP 3.15's expo is `expoIn(p) = 2 ** (10 * (p - 1)) * p + p ** 6 * (1 - p)`, `expo.out = 1 - expoIn(1 - t)`, not the textbook `1 - 2 ** (-10 * t)`); a faithful port scores SSIM ≥ 0.99 against the HyperFrames poster.

The build uses the pinned harness in `engines/remotion` (`npm ci --prefix engines/remotion` once). Instead of `hyperframes check` it runs `tsc --strict`; the clip probe renders the poster frame with clips off; the mount probe renders the Element's source from the payload inside a `<Sequence>` on a grey host composition, with lang "en" and every colour changed, and compares it with the standalone render.

Remotion has its own licence (free for individuals, organisations of up to 3 people and non-profits; companies of 4 or more need a Company License). The site says so on every Remotion entry.

## fframes entries

An fframes entry has `"engine": "fframes"` and a `demo/` that is **one Rust crate** for [fframes](https://github.com/dmtrKovalenko/fframes) (MIT). Each frame is an SVG tree returned by `render_frame`, drawn by Skia on the GPU (Metal on macOS, Vulkan on Linux) and encoded with FFmpeg. No browser is involved, so a 6 s video renders in about a second. The crate is the exact demo and the downloadable zip; there is no block or Element to mount.

```
demo/
  Cargo.toml          package and [[bin]] named <id>; fframes pinned "=<engine_version>"; an empty [workspace]
  Cargo.lock          committed; the build runs cargo with --locked
  build.rs            rpath for the fframes dylib (copy it)
  src/main.rs         CLI: a clap::Args struct with one flag per variable
  src/lib.rs          the video: copy tables, layout, eases, render_frame
  media/              TTF/OTF fonts (and any png/jpg/audio); embedded with include_media_dir!
  <Font>-OFL.txt      font licence
```

- **Names.** Package and binary are named after the entry id. Every crate builds into one shared target dir, `engines/fframes/target` (gitignored, set the env `FFRAMES_TARGET_DIR` to move it), so the binary name is what keeps entries apart. The empty `[workspace]` table keeps cargo from looking for a parent workspace.
- **Pins.** `fframes`, `fframes_skia_renderer`, `fframes_native_player` and `fframes-dylib` are pinned to `=<engine_version>` (validate checks every `fframes*` crate). Extra crates such as `rustybuzz`, `unicode-segmentation` and `unicode-normalization` are pinned too and listed in `libraries`. No HTTP crates.
- **Variables are flags.** Every variable in `entry.json` is a `#[arg(long, global = true)]` field whose `default_value` equals the default; an enum has a `value_parser = [...]` with the same options. Validate compares them and rejects extra flags. `lang` is required, with `vi` and `en`.
- **Copy.** The rest of the text lives in `VI` and `EN` tables in `src/lib.rs`, NFC. Normalise flag values with `unicode-normalization` too, and split letters with `unicode-segmentation` (`graphemes(true)`), never `chars()`.
- **Fonts.** Full TTF files in `media/` (`shared/fonts/` has Be Vietnam Pro 400/600/800). The woff2 subsets the HTML entries use do not work: fframes only embeds ttf/otf. Validate reads each font's cmap and fails if a Vietnamese letter is missing; `inspect` fails on any "Fallback from" warning.
- **Linux.** Tested on a GitHub Ubuntu 24.04 runner without a GPU (Vulkan through Mesa lavapipe): renders match macOS at SSIM 0.999. Besides the fframes README packages it needs `libfreetype-dev libfontconfig1-dev mesa-vulkan-drivers`, and `FFMPEG_FORCE_BUILD=1` because the prebuilt FFmpeg links libx264 ABI 163 while 24.04 ships 164 (first build about 15 min). On Ubuntu 22.04 the Vulkan instance failed to start. The library still builds on macOS.
- **Measuring text.** `frame.text_width` rounds each character and ignores kerning. To match a browser layout, shape with `rustybuzz` on the font bytes (`MediaProvider::get_all_font_data()`). With `letter-spacing`, Chrome keeps kerning and only turns ligatures off; it also never kerns across two font files (Be Vietnam Pro loads as separate Latin and Vietnamese subsets), so shape in the same runs Chrome uses.
- **Masks** are a `<clipPath>` with 0.32em above the cap height and 0.18em below the baseline, as in HyperFrames. The build cannot switch clips off from outside, so the clip probe does not apply: look at the contact sheet and at the first frame of each reveal yourself. The kinetic-title brief starts letters at yPercent 115, so stacked marks (Ẩ, Ữ) peek out of the mask at frame 0 on every engine; a new brief should start at 150–160 (rule 5).
- **Determinism.** Values depend on `frame.seconds()` only: no clocks, no randomness, no network. Validate scans the `.rs` files for these.
- **Porting GSAP.** Copy the eases as in [Remotion entries](#remotion-entries), and convert CSS layout to absolute coordinates (Be Vietnam Pro: ascender 1000, descender −265 per 1000 units). The `kinetic-title` port scores SSIM 0.992 against the HyperFrames poster.

The build runs `cargo build --release --locked` into the shared target dir (the first build downloads prebuilt Skia and FFmpeg libraries from GitHub and takes a few minutes; later builds take seconds), then `inspect --all-frames --json` per language instead of `hyperframes check`: any error, font fallback, missing glyph or clipped text fails the build. The clip probe and mount probe are recorded as not applicable, with the reason, in `verification.json`; the site shows "not applicable", never a pass. Locally you need Rust and `brew install pkg-config ffmpeg x264 x265 opus nasm ninja`.

Inside the crate: `cargo run --release -- preview --lang vi` opens a real-time window (right-click to leave a review comment), `cargo run --release -- frame 0.9s,3s --lang vi` writes stills, `cargo run --release -- inspect --lang vi` runs the same check as the build.

## The loop

```bash
npm run validate -- <id>                          # schema + manifest/demo agreement, no rendering
node tools/build.mjs <id> --update-baseline       # first build: writes baseline/
node tools/build.mjs <id>                         # every later build compares against it
```

The build runs these steps:
1. `hyperframes check`: lint, runtime, layout, contrast, once per language (Remotion: `tsc --strict`; fframes: `cargo build` and `inspect`).
   - `check` only reads variable defaults, so the build runs it on a copy whose `lang` default is switched.
   - English copy often runs longer than Vietnamese.
2. Renders vi and en.
3. Writes a poster and an 8-frame contact sheet per language to `dist/<id>/`.
4. Compares the baseline frames (SSIM ≥ 0.97).
5. Runs the **clip probe**: re-snapshots the poster frame with every `overflow`, `clip-path` and mask turned off. Any glyph that changes was being cut.
   - `check` measures boxes, not glyphs, so it misses marks cut inside a clip box. The probe does not.

Look at `dist/<id>/contact-vi.jpg`, `contact-en.jpg` and both posters yourself before calling an entry done. A passing build is necessary, not sufficient.

Set environment variables `HYPERFRAMES_NO_TELEMETRY=1 HYPERFRAMES_NO_UPDATE_CHECK=1` (the build does this for you).
