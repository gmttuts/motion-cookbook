# Prompt library: AI CSS Animations — Motion Prompts (import notes)

Snapshot date: 2026-12-19. Output: `ai-css-animations.json` (370 items). The original prompt text is in English. On 2026-12-23 the `vi` text of all 419 prompts was added: translated line by line with Claude Sonnet 5.6, then checked by script (numbers, code, colours, tags and line count match the original). On-screen text stays in English.

## Method

1. Read `robots.txt`, `/terms`, `/about` and `/faq` first (findings below).
2. Read `sitemap.xml`. It lists 662 `/directory/Motion-Prompts/...` URLs: the directory page plus 661 entries.
3. Fetched the directory page once (`/directory/Motion-Prompts`). Its embedded page data lists all 661 entries with `author`, `premium`, `engine`, `tool`, `tags` and `kind`. It was read as data with a small literal parser; no site JavaScript was run.
4. Picked the candidates: `author == "aicssanimations"` and `premium == false`, which gives 370 entries. Also fetched 2 Premium and 2 community pages to confirm that they really are excluded.
5. Fetched each of those 374 pages one at a time, with a 1.1 s pause between requests (about 2.5 s per page in practice, no parallel requests, 0 errors). Only HTML was fetched. No videos, images or posters were downloaded.
6. For each page the import reads:
   - the JSON-LD `CreativeWork` (`license`, `text`, `author`);
   - the embedded `item` object (`prompt`, `license`, `promptAuthor`, `via`, `promptSource`, `author.handle`, `engine`, `tool`, `tags`, `media.duration`);
   - the visible licence line and byline.

   An item is imported only if all of these hold:
   - it is not Premium;
   - the author handle is `aicssanimations`;
   - `promptAuthor`, `via` and `promptSource` are all null;
   - page data `license == "CC0-1.0"`;
   - JSON-LD `license == https://spdx.org/licenses/CC0-1.0.html`;
   - the visible CC0 line is present;
   - the prompt text is not empty.

   For all 370 items, the JSON-LD `text` and the page-data `prompt` were identical after trimming and NFC normalisation.
7. Prompt text is kept verbatim. Only leading and trailing whitespace was trimmed, and the text was normalised to NFC. Line breaks and the `<inputs>/<direction>/<structure>/<build>/<check>` tags are kept.
8. Summaries (`summary.en`) are new sentences, written for this import from each page's description. None is longer than 24 words.

The one-off import scripts are not kept in this repository.

## Counts

| | n |
|---|---|
| Entries in the directory (sitemap and page data) | 661 |
| — in-house ("Written and rendered by AI CSS Animations") | 430 |
| — community entries credited to other creators | 231 |
| In-house free (candidates) | 370 |
| In-house Premium | 60 |
| Pages fetched | 374 (370 candidates, plus 2 Premium and 2 community checked) |
| **Imported** | **370** |
| Skipped: Premium (paid, no prompt text on the page) | 60 (2 pages confirmed: no text, no licence) |
| Skipped: community, credited to others, no open licence | 231 (2 pages confirmed: author RyanSael and IterIntellectus, no licence, no prompt text) |
| Candidates that failed any check | 0 |

All 661 entries carry `kind: "prompt"`, except 26 community entries marked `kind: "skill"`. None of those 26 was imported.

Breakdown of the imported items:
- **Engines:** canvas 134, three 90, html-css 76, svg 70.
- **Focus:** kinetic-type 96, 3d 92, ui-demo 88, launch-video 73, general 71, explainer 59, charts 40, logo 28, showreel 1.
- **Every item:** model "Claude Opus 5.5" (the page says "Claude Opus 5.5 in Claude Code"), aspect 16:9 (the prompt says "The stage is 1920×1080 (16:9)"), and a 10 s duration.

## Licence evidence

Each imported page has three independent statements. Example: `https://www.aicssanimations.com/directory/Motion-Prompts/swiss-grid-typography`.

- JSON-LD: `{"@type":"CreativeWork", …, "license":"https://spdx.org/licenses/CC0-1.0.html", "author":{"@type":"Organization","name":"AI CSS Animations"}}`
- Embedded page data: `promptSource:null, license:"CC0-1.0", via:null, promptAuthor:null`, author handle `aicssanimations`.
- Visible text under the prompt: "Ours, and free to use under CC0: copy it, change it, ship it. No credit needed."
- Byline on the page: "Written and rendered by AI CSS Animations".

The directory FAQ (site-wide) says the free prompts are CC0, while the text of Premium prompts "comes with a paid plan".

Field mapping:
- `meta.stack` is the page's engine with the harness in brackets, e.g. "Canvas (Claude Code)".
- `engines` comes from the page's engine: Canvas→canvas, three.js→three, SVG→svg, HTML/CSS→html-css.
- `focus` comes from the site's tags:
  - product-ui and landing-page → ui-demo
  - saas → launch-video
  - explainer and diagrams → explainer
  - kinetic-type, 3d, charts, logo and showreel keep the same name
  - anything else → general
- `tags` are the site's tags plus the engine.

## Terms and robots.txt

- **robots.txt**: `User-agent: *`, `Disallow: /preview/`, `Allow: /`, and a sitemap entry. Every page fetched is under `/directory/`, which robots.txt allows.
- **Terms of Service** (`/terms`): nothing forbids automated access or copying. The page covers acceptable use ("not … unlawful or unauthorized purpose", "not … harm, disrupt, or interfere"), advertising, liability and Oregon law. Its intellectual-property clause says the site's "original content" is the site's property. This is a general clause. Each prompt page grants CC0 explicitly, and that more specific grant is what this import relies on. The polite crawl rate (one request at a time) respects the "do not disrupt" clause.
- **About / FAQ**: a one-person site run by its developer (TikTok @SaaSgod). It names itself "AI CSS Animations", and `source.author` uses that name. The FAQ says creators can ask for community entries to be changed or taken down. None of those entries was imported.

## Size for the translation step

Prompt text of all 370 items:

| | Total | Per prompt |
|---|---|---|
| Characters | 2,697,422 | |
| Words (whitespace split) | 465,573 | min 577, max 2,666, average about 1,258 |
| Lines | 18,487 | |

Every prompt uses the same five sections. Words per section:

| Section | Words |
|---|---|
| `<direction>` | 249,041 |
| `<structure>` | 68,741 |
| `<build>` | 66,015 |
| `<check>` | 34,629 |
| `<inputs>` | 32,474 |

Repetition between prompts is low: the distinct lines add up to 419,765 words, so deduplication saves only about 10%.

Titles and summaries: 50,594 characters, 8,139 words.

## Other findings

- **No text addressed to AI agents** was found: the pages, the directory, robots.txt and the terms were searched for agent-directed instructions. The prompts themselves are instructions for Claude to build an animation. That is their content, and it was stored as data, not followed.
- **Third-party franchises named as style inspiration**: the site's own descriptions of 11 imported entries say they were inspired by another company's game or franchise (Bungie's Marathon, Destiny, Halo, Pokémon, Hades, StarCraft, Age of Empires, Factorio, Cookie Clicker): `aicss-marathon-terminal-1994`, `aicss-extraction-loadout-screen`, `aicss-relic-decrypt-loot`, `aicss-ringworld-megastructure`, `aicss-pale-sphere-last-city`, `aicss-acid-sci-fi-graphic-realism`, `aicss-creature-evolution`, `aicss-roguelike-boon-choice`, `aicss-rts-fog-of-war`, `aicss-factory-automation-belts` and `aicss-idle-game-number-go-up`. The imported prompt text does not name these franchises, and our summaries do not either. The prompts ask for original characters and assets.
- **Many brands, places and data in the prompts are invented, and the prompts say so** (e.g. "Pellmoor Pour Studio (fictional)").
- **The directory's engine counts cover all 430 in-house prompts** (Canvas 150, three.js 102, SVG 89, HTML/CSS 89). The imported 370 free prompts are a subset.
- **`duration_s` sources**: the prompt's `Duration:` input when there is one (50 prompts), otherwise the page's preview length (`media.duration` and the JSON-LD `PT10S`). Both say 10 s for every item.
- **The site is still growing** (lastmod 2026-12-07, 2,635 searchable items in total). A later re-import should compare slugs with this snapshot.

## Update 2026-12-23: prompts made with Claude Opus 5.6

- 49 more free in-house prompts were added (419 in all). Every one passed the same checks as in step 6 above: CC0 in the JSON-LD, the page data and the visible line; author AI CSS Animations; not Premium.
- `meta.model` is what the page itself says ("Made with Claude Opus 5.6 in Claude Code"); the first 370 say Claude Opus 5.5.
- Titles and summaries are our own words in English and Vietnamese. `prompt.vi` is `null`, as for the first 370.
- The CC0 line covers the prompt only, so the site's videos are still linked, not copied.
