---
name: motion-cookbook
description: Find a ready-made motion template (title, logo sting, stat, chart, price card, feature list, steps, testimonial, lower third, captions, end card, app UI) in Motion Cookbook, the bilingual Vietnamese/English motion library, and install it into a HyperFrames or Remotion project (or render an fframes Rust crate), then customise and render it. Use when someone wants a product-video scene and a tested template would beat writing one from scratch, or names an entry from the library.
---

# Motion Cookbook

The library is a set of HyperFrames compositions, Remotion components and fframes (Rust) crates for product videos. Each entry's `engine` says which. Some briefs exist on several engines (`same_brief` lists the other entries): pick the one that matches the person's project. Every entry:
- renders in Vietnamese and English from one file, switched by the `lang` variable (a prop in Remotion, a `--lang` flag in fframes);
- exposes its copy and colours as variables;
- is re-checked on every build: layout in both languages, baseline frames, a probe for cut diacritics, and a probe that it still works mounted as a block (the two probes do not apply to fframes entries, and `verification.probes_not_applicable` says why).

## Find an entry

Use the first source that works:

1. **MCP.** If the `motion-cookbook` MCP tools are connected, call `search_entries` with the scene you need, then `get_entry`. The search ignores Vietnamese diacritics. When the library has no fitting entry, or the user asks which skill or prompt collection to use for an engine or kind of video, call `search_directory` (kind `skills` or `prompts`): it lists third-party motion skills, plugins, MCP servers and prompt galleries with install commands and licences. Recommend those by link; do not copy their content. When the user wants a ready prompt for a motion effect (a button animation, a camera move, a kinetic-type style, a 16:9 motion piece), call `search_prompts` (set `vietnamese: true` for Vietnamese text), then `get_prompt`; keep its `attribution` line with the prompt when you reuse or adapt it.
2. **HTTP.** Read `<library>/api/catalog.json`, then `<library>/api/entries/<id>.json`. `<library>/install/<id>.md` has the same content as text.
3. **Overview.** `<library>/llms.txt` lists every entry in one line each.

`<library>` is the library's base URL: `MOTION_COOKBOOK_URL` if it is set, otherwise <!-- library-url -->https://gmtcity.com/motion-cookbook<!-- /library-url -->.

Choose by:
- `video_type`;
- `format` (aspect, duration);
- `good_fit` and `not_for`.

Show the person the preview video (`preview.en.video` or `preview.vi.video`) before installing when they have not picked one.

## Install

The entry's `install` object holds the exact commands. Pick one path.

### A. Into a HyperFrames project (one scene, or several scenes in one video)

1. **Get a project.**
   - With no project yet, download `<library>/dl/starter.zip` and unzip it into a new folder. It has the registry set and an empty root composition whose comment says where scenes go.
   - With an existing project, set `"registry": "<install.registry>"` in its `hyperframes.json`. Note the old value: the field holds one registry, so switch it back afterwards if the person also uses HeyGen's blocks.
2. **Install the block.** Run `install.add` for each entry, for example `npx --yes hyperframes@0.10.49 add kinetic-title --no-clipboard`. It writes `compositions/<id>.html` and the files under `assets/`.
3. **Mount it.** Paste each `install.mount_snippet` into the root composition.
   - Set `data-start` to where the scene goes: the sum of the durations before it.
   - Give each scene its own `data-track-index`.
   - Set the root's `data-duration` to the total.
   - Put the person's values in `data-variable-values`: copy, colours and `lang`.
   - Keep each scene's `data-duration` equal to the entry's duration unless you also retime the block.

### R. Into a Remotion project (engine "remotion")

1. Needs Remotion 4.0.542 or later in the project (`npx remotion upgrade` otherwise).
2. Preview, then install the Element: run `install.dry_run`, then `install.use`, with `<YourComposition>` replaced by the composition id. It writes `<id>.element.tsx`, installs missing packages and inserts the component at frame 0 inside a `<Sequence>`.
3. Set the props on the inserted component, as in `install.jsx`. Move or stretch the `<Sequence>` to place it; exits count back from the Sequence's end.
4. With no project yet, use path B: the zip is a complete Remotion project (`npm install`, then the commands in `install.zip_steps`).
5. Tell the person once that Remotion has its own licence: free for individuals, teams of up to 3 and non-profits; companies of 4 or more need a Company License (`install.engine_license.url`).

### F. An fframes entry (engine "fframes", Rust)

There is nothing to mount: the entry is a standalone Rust crate, licensed MIT (fframes) plus the entry's own licence.
1. Needs Rust (https://rustup.rs) and the system libraries in `install.prerequisites` (macOS: `brew install pkg-config ffmpeg x264 x265 opus nasm ninja`). The first build downloads prebuilt Skia and FFmpeg and takes a few minutes.
2. Download and unzip `install.zip` into its own new folder, then run `install.zip_steps`: `cargo run --release -- render --lang vi -o out.mp4`.
3. Variables are command-line flags (`install.flags`), for example `--lang en --product "Nhịp" --accent "#ff8a3d"`; the rest of the copy is in the `VI` and `EN` tables in `src/lib.rs`.
4. `cargo run --release -- preview` opens a real-time preview; `cargo run --release -- inspect --lang vi` checks fonts and clipped text.

### B. As a standalone video

1. Download `install.zip`.
2. Unzip it into its own new folder.
3. Change the variable defaults in `index.html` (`data-composition-variables`) or pass `--variables` at render, and edit the `COPY` table for the remaining text.
4. Preview and render with the commands in `install.zip_steps`.

## Customise

- **Variables first.** Each entry's `variables` lists id, type, default and meaning: language, accent colour and the main names or numbers. Render with `--strict-variables` so a misspelt or missing variable fails instead of being ignored.
- **Other copy.** Every composition keeps the rest of its text in one `const COPY = { vi: {...}, en: {...} }` table in its script. Edit both languages there; keep the demo brand out of what you ship.
- **Vietnamese text.** Keep it NFC.
  - Vietnamese reads about twice as many words per second of hold as English, so do not shorten holds when switching to `vi`.
  - Long Vietnamese product names may need the entry's `swaps` notes.
- **Structural changes.** For timing or layout, read the entry's `beats` (what happens at each second) and `about.how_built` first, then edit the composition.
- **Something new.** When the person wants a different scene "like this one", use the entry's remix prompt (`prompt.vi` or `prompt.en`) as the brief instead of editing the exact code.

## Check before you deliver

1. HyperFrames: run `npx --yes hyperframes@0.10.49 check --json` in the project and fix every error. Remotion: run `npx tsc --noEmit` and `npx remotion still <composition> --frame=<poster frame>`. fframes: run `cargo run --release -- inspect --lang <lang>` and `cargo run --release -- frame <poster>s --lang <lang>`.
2. Snapshot the poster frame (`demo.poster_at`) in each language you use and look at it.
3. Check that no diacritic is clipped and no line overflows.

## Licences

Every entry states:
- its `license`;
- `asset_licenses` (code, fonts, images, audio);
- for adapted entries, `upstream` and `attribution`.

Keep `NOTICE.md` and font licence files when you ship the files. The "Nhịp" brand in the demos is fictional, so replace it.
