# NOTICE — lower-third-mask-remotion

This entry is a Remotion port of the `lower-third-mask` entry, which is itself a modified version of a file from HyperFrames.

- **Source:** `registry/blocks/lt-mask-reveal/lt-mask-reveal.html` in [heygen-com/hyperframes](https://github.com/heygen-com/hyperframes)
- **Commit:** `c2c28794160d0334d085ead940a123a3c7a7db35`
- **Copyright:** HeyGen
- **License:** Apache License 2.0. A copy and the unmodified source are in `upstream/` (copied from the `lower-third-mask` entry). The upstream repository has no NOTICE file at that commit.

## What changed (Apache-2.0 §4(b))

All changes listed in the `lower-third-mask` entry's NOTICE.md (https://github.com/gmttuts/motion-cookbook/blob/main/entries/lower-third-mask/NOTICE.md) apply. On top of them:

| # | Change | Why |
|---|---|---|
| 1 | Rewritten from HTML + GSAP into one React component for Remotion (`demo/LowerThirdMask.tsx`); every value is computed from `useCurrentFrame()` with GSAP's eases rewritten as small functions | Ships as a Remotion Element and renders frame by frame |
| 2 | Name, accent colour and language are component props; the role is in the `COPY` object | Props are how Remotion components are configured |
| 3 | Be Vietnam Pro loads from `@remotion/google-fonts` with the Latin and Vietnamese subsets instead of bundled font files | An Element is one file with no assets |
| 4 | The exit starts 0.55 s before the end of the Sequence instead of at a fixed 4.25 s | A longer Sequence holds the lower third longer |

Layout, copy, timings and easing curves are kept from the HyperFrames entry.
