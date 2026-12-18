# NOTICE — lower-third-mask

This entry is a modified version of a file from HyperFrames.

- **Source:** `registry/blocks/lt-mask-reveal/lt-mask-reveal.html` in [heygen-com/hyperframes](https://github.com/heygen-com/hyperframes)
- **Commit:** `c2c28794160d0334d085ead940a123a3c7a7db35`
- **Copyright:** HeyGen
- **License:** Apache License 2.0. A copy is in `upstream/LICENSE`; the unmodified source is in `upstream/lt-mask-reveal.html`. The upstream repository has no NOTICE file at that commit.

## What changed (Apache-2.0 §4(b))

| # | Change | Why |
|---|---|---|
| 1 | Font changed from Montserrat 900 to Be Vietnam Pro 800 and 600, shipped as files in `demo/assets/fonts` with Latin and Vietnamese subsets | The original font was resolved by name; this library ships every font and needs full Vietnamese coverage |
| 2 | Name padding changed from `2px 0` on the wrapper to `0.34em 0.1em 0.26em 0` on the name itself, line-height from 0.98 to 1 | The tight box clipped stacked Vietnamese marks (Ằ, Ặ, Ễ); `clip-path: inset()` clips to the element's own box, so descenders and the dot below (g, ọ) were cut too |
| 3 | Fixed sweep travel (`SWEEP_TRAVEL = 536`, the width of the sample name) replaced by a full-width track animated with `xPercent: 100` | The travel now follows any name length |
| 4 | Name, accent colour and language became composition variables; the role comes from a per-language table; all text is NFC-normalised | Bilingual demo and reuse without editing code |
| 5 | Starting states moved from `gsap.set` into `fromTo` tweens; the final `visibility: hidden` set was removed | Every visible state is a function of timeline time; the composition already ends at 4.8 s |
| 6 | Added a drifting colour plate and a bottom scrim as a stand-in for footage; root composition id renamed to `main` | The demo renders on its own, and every entry in this library uses the same root id |
| 7 | GSAP 3.14.2 → 3.15.0 | Same version across the library |
| 8 | The accent variable, background and font moved from `:root`, `html, body` and `#root` onto `[data-composition-id="main"]` (which now also clips with `overflow: hidden`); language and accent set on that root instead of `document.documentElement`; DOM lookups and GSAP targets scoped to the root | Block-safe: the demo is mounted inside other projects, where `html`, `body`, `:root` and `#root` belong to the host page |

Timings, easing curves and the overall look of the reveal are kept from the original.
