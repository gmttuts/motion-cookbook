# NOTICE — bar-chart-reveal

This entry is a modified version of a file from HyperFrames.

- **Source:** `registry/components/animated-bar-chart/animated-bar-chart.html` in [heygen-com/hyperframes](https://github.com/heygen-com/hyperframes), listed by `registry/components/animated-bar-chart/registry-item.json`
- **Commit:** `c2c28794160d0334d085ead940a123a3c7a7db35`
- **Copyright:** HeyGen
- **License:** Apache License 2.0. A copy is in `upstream/LICENSE`; the unmodified source and its registry manifest are in `upstream/animated-bar-chart.html` and `upstream/registry-item.json`. The upstream repository has no NOTICE file at that commit.

## What changed (Apache-2.0 §4(b))

| # | Change | Why |
|---|---|---|
| 1 | The snippet (markup, `<style>`, timeline comment) became a full root composition with `data-composition-id="main"`, one paused GSAP 3.15.0 timeline and a 6 s duration | The upstream file is a paste-in snippet; this library renders every entry on its own |
| 2 | Card scaled from 760×420 to 1560×872 on a warm grey ground; padding, gaps and type sizes scaled to match | Full 1080p frame instead of a small component |
| 3 | Font changed from Inter (resolved by name) to Be Vietnam Pro 400/600/800, shipped as files in `demo/assets/fonts` with Latin and Vietnamese subsets | This library ships every font and needs full Vietnamese coverage |
| 4 | Seven hard-coded `--h` bar heights replaced by a `DATA` array (team label per language, value in hours) on a 0–12 axis with gridlines and tick labels | Real, labelled data instead of decorative bars; the bar count of seven is kept |
| 5 | Bar growth changed from `height: calc(var(--h) * var(--hf-grow))` to `scaleY` from the baseline, one tween per bar, 0.08 s apart | This library animates transforms, not layout properties |
| 6 | Added a value callout above each bar that rides the bar top and counts up on the bar's own curve, and a total in the header that counts up; numbers formatted with `Intl.NumberFormat` per language | The component's description promises value callouts; Vietnamese writes 9,5 where English writes 9.5 |
| 7 | The decorative SVG trend line and its `--hf-dash` stroke animation were removed | It did not encode the data; one chart, one message |
| 8 | Header copy (title, description, `+42%`) replaced by an eyebrow, title, subtitle and total from a per-language table; a footnote says the numbers are illustrative; all text NFC-normalised | Bilingual demo with clearly fictional sample data |
| 9 | Added a highlight beat: the tallest bar takes the accent colour, the others and their labels fade to grey | Highlight one series, grey the rest |
| 10 | Accent colour and language became composition variables | Reuse without editing code |
| 11 | Custom properties, background, colour and font moved from `:root`, `html, body` and `#root` onto `[data-composition-id="main"]`; language and accent set on that root instead of `document.documentElement`; DOM lookups and GSAP targets scoped to the root | Block-safe: the demo is mounted inside other projects, where `html`, `body`, `:root` and `#root` belong to the host page |

Kept from the original: the white card with 28 px corners and soft shadow, the bar shape (`14px 14px 5px 5px` corners), the 72% ink bar colour before the highlight, and the 1.2 s `power3.out` growth.
