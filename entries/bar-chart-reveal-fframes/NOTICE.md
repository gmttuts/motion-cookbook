# NOTICE — bar-chart-reveal-fframes

This entry is an fframes port of the `bar-chart-reveal` entry, which is a modified version of a file from HyperFrames.

- **Source:** `registry/components/animated-bar-chart/animated-bar-chart.html` in [heygen-com/hyperframes](https://github.com/heygen-com/hyperframes), by way of `entries/bar-chart-reveal/demo/index.html` in this library
- **Commit:** `c2c28794160d0334d085ead940a123a3c7a7db35`
- **Copyright:** HeyGen
- **License:** Apache License 2.0. A copy, the unmodified source and its registry manifest are in `upstream/` (copied from the `bar-chart-reveal` entry). The upstream repository has no NOTICE file at that commit.

## What changed (Apache-2.0 §4(b))

Every change listed in the `bar-chart-reveal` entry's NOTICE.md (https://github.com/gmttuts/motion-cookbook/blob/main/entries/bar-chart-reveal/NOTICE.md) applies here too. On top of those:

| # | Change | Why |
|---|---|---|
| 1 | The HTML composition and its GSAP timeline were rewritten as a Rust crate for fframes 1.5.0 (`demo/src/lib.rs`): each frame is an SVG tree computed from the frame's time, with GSAP's eases (expo.out, power3.out, power2.inOut) rewritten as small functions | Renders with Skia on the GPU, without a browser |
| 2 | The CSS layout (flex header, grid chart, `text-wrap: balance` labels) became absolute coordinates measured from Chrome's layout of the HTML entry; labels are balanced onto two lines by a small function | SVG has no flex or grid layout |
| 3 | `Intl.NumberFormat` was replaced by a Rust function for one-decimal values and axis numbers in Vietnamese (9,5) and English (9.5), with tests against Chrome's output | Rust has no Intl |
| 4 | The composition variables `lang` and `accent` became command-line flags with the same defaults; the data stayed a `DATA` array and the copy moved to `VI` and `EN` tables | Flags are how an fframes crate takes inputs |
| 5 | Be Vietnam Pro ships as full TTF files in `demo/media/` instead of WOFF2 Latin and Vietnamese subsets | fframes only embeds TTF/OTF fonts |

Layout, copy, data and timing are the same as `bar-chart-reveal`.
