# NOTICE — bar-chart-reveal-remotion

This entry is a Remotion port of the `bar-chart-reveal` entry, which is a modified version of a file from HyperFrames.

- **Source:** `registry/components/animated-bar-chart/animated-bar-chart.html` in [heygen-com/hyperframes](https://github.com/heygen-com/hyperframes), by way of `entries/bar-chart-reveal/demo/index.html` in this library
- **Commit:** `c2c28794160d0334d085ead940a123a3c7a7db35`
- **Copyright:** HeyGen
- **License:** Apache License 2.0. A copy, the unmodified source and its registry manifest are in `upstream/` (copied from the `bar-chart-reveal` entry). The upstream repository has no NOTICE file at that commit.

## What changed (Apache-2.0 §4(b))

Every change listed in the `bar-chart-reveal` entry's NOTICE.md (https://github.com/gmttuts/motion-cookbook/blob/main/entries/bar-chart-reveal/NOTICE.md) applies here too. On top of those:

| # | Change | Why |
|---|---|---|
| 1 | The HTML composition and its GSAP timeline were rewritten as one React component, `demo/BarChartReveal.tsx`, for Remotion 4.0.550; every value is computed from `useCurrentFrame()` with GSAP's eases rewritten as small functions | Ships as a Remotion Element that installs into a Remotion project |
| 2 | The composition variables `lang` and `accent` became component props with the same defaults; the data became a typed `DATA` array and the copy a per-language `COPY` object | Props are how Remotion components take inputs |
| 3 | Be Vietnam Pro loads from Google Fonts through `@remotion/google-fonts` with the Latin and Vietnamese subsets, instead of font files shipped with the demo | An Element is a single file with no local assets |

Layout, copy, data and timing are the same as `bar-chart-reveal`.
