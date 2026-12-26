# Prompt library: GitHub sources (import notes)

Snapshot date: 2026-12-19. Every file was read at the commit below with `gh api` or `raw.githubusercontent.com/<repo>/<sha>/…`. Nothing was cloned, installed or run. Repository text was treated as data only.

Licence check for each source: `gh api repos/<o>/<r>` → `license.spdx_id`, then the LICENSE file, the README and any third-party notice, then the contributor list. The licence text is copied verbatim to `licenses/<source-id>.txt`.

Word counts split on whitespace. Chinese and Japanese are counted as CJK characters, because whitespace splitting undercounts them. "Unique-line" means the same line counted once per source. It shows how much is shared boilerplate, so a line can be translated once and reused.

| Source id | Licence | Commit | Seen | Imported | Prompt chars | Prompt words | CJK chars | Unique-line words | Title + summary words |
|---|---|---|---|---|---|---|---|---|---|
| motion-prompt | MIT | 258f5f35016d1e2104aac9201f24df7a521cbe52 | 264 moves | 216 | 312,275 | 53,346 | 1,713 (Japanese names in brackets) | 45,395 | 4,733 |
| mg-styles-15 | MIT | d3b1e16f0a450c3d265ff8d583aabbeff8cc3908 | 15 prompts | 15 | 94,695 | 14,468 | 3,889 | 3,968 (+3,847 CJK) | 326 |
| youtube-ai-motion-graphics | MIT | 52b5b94e063439adf083c2a935dc6f727dd7adc7 | 13 prompt files (14 blocks), 74 boards | 13 | 3,174 | 594 | 0 | 594 | 298 |
| ai-motion-library | MIT | f415cbf71105ff001a133294e4c69c3cd5fe16b1 | 24 effects, 10 recipes, 1 tip | 35 | 1,956 | 389 (Portuguese) | 0 | 389 | 530 |
| lucian-uxui-prompt | MIT | 8749838ddc0987a0f7356ba9e2968fe419e7e06a | 480 elements | 217 | 480,841 | 81,707 | 0 | 17,484 | 5,405 |
| athemeroy | CC-BY-4.0 | cf970396622ebe3e0338f5db5678c0614fc99a76 | 7 author templates, 1 brief, 17 creator prompts, 88-case matrix | 8 | 4,644 | 548 (445 of them English) | 1,427 | 548 (+1,427 CJK) | 214 |
| **Total** | | | | **504** | **897,585** | **151,052** | **7,029** | **68,378 (+6,979 CJK)** | **11,506** |

Translation volume: about 151k words in all. Once repeated boilerplate is collapsed, about 68k words plus about 7k CJK characters are distinct. Titles and summaries add about 11.5k words. The `code` fields hold about 2.4 MB of code: 216 Canvas files (motion-prompt) and 217 HTML/CSS/JS elements (lucian). Code is not translated, although it contains English comments and some Japanese or Korean comments.

---

## motion-prompt: showheyohtaki/motion-prompt

- **Licence evidence:** the API reports MIT. LICENSE reads "Copyright (c) 2026 Shohei Ohtaki". THIRD-PARTY-NOTICES.md says no Lucian element, style or script is included; Lucian is credited only for the skill and CLI layout. Each code file starts with `// Motion Prompt #NNN · MIT License (c) 2026 Shohei Ohtaki`.
- **Contributors:** besides the owner, three outside contributors added es, zh-Hans and zh-Hant translations. Those translations were not used; only English (`api/v1/en/…`) was imported.
- **Item:** one item per named move.
  - `prompt.orig` is the published copy-paste prompt `api/v1/en/p/NNN.txt`: name, meaning, sample description, spec, when to use, links, and a closing line. The source presents all of these together as the prompt.
  - `code` is the Canvas 2D reference implementation `api/v1/en/e/NNN.txt`, verbatim. It needs the shared per-pack kit `api/v1/kit/<pack>.js`, which is not copied here; the prompt links to it.
- **Counts:** 264 seen, 216 imported, 48 skipped.
  - Skipped: the `photo` pack (#097–#120), which covers lighting and photo looks for still images, and the `artstyle` pack (#193–#216), which covers art styles for image generation. Neither is motion.
  - Imported packs: motion, motion2, camera, camera2, ui, lp, lp2, lp3, diagram.
- **Odd things:**
  - The README has an "Install steps for agents" section addressed to AI agents. It was ignored.
  - The prompt names its own CDN URLs (showheyohtaki.github.io) for the kit and reference code. That is fine, but the links depend on that site.

## mg-styles-15: Vincentwei1021/mg-styles-15

- **Licence evidence:** the API reports MIT. LICENSE reads "Copyright (c) 2026 Vincentwei1021". The README says "The code, prompts, docs and films made for this project are released under the MIT License". Fonts, VCSL samples, HDRI, photos and glyph outlines keep their own licences; none of them were imported.
- **Item:** one item per style. `prompt.orig` is the whole ```` ```text ```` block from `prompts/NN-*.md`, verbatim.
  - The prompts are English scaffolding. The `# Style` line and the "Signature features and key techniques" section are Chinese, tagged `mixed-zh`. These account for about 3.9k CJK characters.
  - About 70% of each prompt is shared text (How to work, Rules, Craft checklist, Deliver). It can be translated once.
- **Counts:** 15 seen, 15 imported.
  - Not imported: the Chinese usage notes around each prompt, `rubric.md`, `template.md`, the film source and the audio toolkit. These are not prompts or are not needed.
- **Odd things:**
  - `meta.model` is "Claude Opus 5.5", as the README states.
  - A second contributor (fluxaster) made one fix in the audio library. It does not affect the prompts.

## youtube-ai-motion-graphics: sirioberati/YouTube-AI-Motion-Graphics

- **Licence evidence:** the API reports MIT. LICENSE reads "Copyright (c) 2026 TEIN AI". The README says "MIT. Use it, change it, ship it."
- **Item:** one item per fenced prompt in `prompts/`. `03-canvas-in-numbers.md` has two prompts (canvas, end screen).
- **Counts:** 14 prompt blocks seen across 13 files, 13 imported.
  - Skipped: `01-references.md`, which says "No prompt yet."
  - Not imported: the 74 boards in `boards/`. They are HTML + GSAP templates, not prompts. They are MIT-licensed and could become code or template entries later.
  - Also not imported: the keyword list in `05-templates.md`, which only appears as tags.
- **Odd things:**
  - `AGENTS.md` is addressed to AI agents. It was ignored.
  - These are workflow prompts (style, QA, sync, export) rather than motion recipes. They are small.

## ai-motion-library: apenasdouglas/ai-motion-library

- **Licence evidence:** the API reports MIT. LICENSE reads "Copyright (c) 2026 Douglas Januário". The README says MIT and asks to keep the notice.
- **Item:** `prompt.orig` is the Portuguese "Exemplo de pedido" from README.md.
  - The 24 effects come from the 24-effect table, the 10 scene recipes from the recipe table, and one extra item from the Ken Burns "Pedido".
  - These are one-line requests. The default durations and eases live in the skill `versoes/documental/biblioteca-de-motion-documental/SKILL.md` and were not merged into the prompts. The summaries mention what each effect does.
- **Counts:** 35 seen, 35 imported.
- **Odd things:**
  - The idea is credited as "inspired by @showheyohtaki". The Portuguese table text is the author's own and does not copy motion-prompt.
  - README.en.md has the author's own English versions of the 24 effect prompts. They are useful as a reference when translating.

## lucian-uxui-prompt: Seokwoooo/lucian-uxui-prompt

- **Licence evidence:** the API reports MIT. LICENSE reads "Copyright (c) 2026 Seokwoooo". The README asks to keep the one-line credit comment `<!-- Lucian UX/UI Prompt #NNN · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#NNN -->` in copied code. It is kept as the first line of every item's `code`.
- **Item:** the gallery's copy-paste prompt (`promptOf()` in `src/gallery/gallery.js`) is made of three parts: element header, shared porting guide, then the full code.
  - `prompt.orig` holds the element header (`[Element]`, `[What it does]`, `[How to use it]`) plus the English porting guide, verbatim from gallery.js.
  - `code` is `api/v1/en/e/NNN.txt`, verbatim.
  - The site should show prompt and code together, as the gallery does. The porting guide is the same text, about 260 words, in all 217 items. Translate it once.
  - The code needs `src/tokens.css` (MIT, the `--ux-*` colour tokens), which is not copied.
- **Counts:** 480 seen, 217 imported, 263 skipped as not motion.
  - Selection rule: every element in Text Motion, Hero & Backgrounds, Scroll Motion, Cursor & Hover, Data Motion or Loading & Progress (95 elements). Also any other element tagged with a motion technique: spring, morph, scroll, stagger, reveal, parallax, marquee, particles, physics, flip, shimmer, wave, transition, micro-interaction, odometer, count-up, scrub, 3d, glow, shake, zoom, mask, magnetic, liquid, and similar (122 elements).
  - Skipped elements are static forms, editors, tables, app screens and tools.
  - Selected elements by group: 42 come from 001–200 (interface parts), 109 from 201–400 (website sections and motion) and 66 from 401–480 (essentials).
- **Odd things:** some elements carry Korean sample text or Korean-specific behaviour (for example jamo-by-jamo typing in #307, Korean payment methods in #443). This is in the code, not the prompt.

## athemeroy: athemeroy/awesome-claude-5-5-videos

- **Licence evidence:** the API reports CC-BY-4.0, and LICENSE is the CC BY 4.0 legal code.
  - THIRD_PARTY.md says the licence covers only the repo's original writing, case annotations, tables and diagrams, not "creator prompts".
  - `docs/prompt-playbook.zh-CN.md` states that its templates were rewritten by the survey and are not copied from X authors' prompts: "这些是本次调查**重新编写的实验模板**，不是复制 X 作者的提示词".
  - The repo has a single contributor, athemeroy (display name "Oddly Useful").
- **Item:** only text the author clearly wrote.
  - 7 Chinese templates from `docs/prompt-playbook.zh-CN.md`. The prompt is the ```` ```text ```` block only; the "参考" lines linking creators' posts are left out.
  - 1 English template from `docs/production-brief.md`.
- **Counts:** 8 imported.
- **Excluded, written by others or paraphrasing others:**
  - The 17 creator-published Fable prompts (`docs/fable-5-2.md`).
  - The 88-case prompt matrix (`docs/prompt-matrix.zh-CN.md`), which paraphrases third-party prompts.
  - Case notes, stills and creator data.
- **CC BY 4.0 duties:** give credit (title, author, link), link the licence, and say when the text is changed. The Vietnamese translation counts as a change; the attribution line in the JSON says so.
- **Odd things:** `docs/prompt-matrix.zh-CN.md` records that one creator prompt (@anjmaxx) heavily overlaps an earlier one (@donaldjewkes). Neither was imported.

## Prompts that look copied from elsewhere

None were found among the imported items. The only overlap noted is in athemeroy's excluded matrix (see above). ai-motion-library is inspired by motion-prompt but is written independently, in Portuguese.

## Scripts

The one-off import scripts are not kept in this repository.

---

## Update 2026-12-23: sources made with Claude Opus 5.6

The exact commit of each is in `source.snapshot.commit` of its JSON file; licence texts are in `licenses/`.

| Source id | Repository | Licence | Imported |
|---|---|---|---|
| snow-globe | anstapnever/snow-globe | MIT | 1 prompt and its film |
| cab-9-chase | ezjones/cab-9-chase | MIT | 1 item (the author's messages over three rounds) and its film |
| millzach-agent-demos | millZach/agent-demos | MIT | 2 prompts whose finished run used Claude Opus 5.6, and their films |
| film-director | nocodehack/film-director | Apache-2.0 | 8 step prompts; the pictures in `docs/img` are not covered by the licence and were not copied |

| lumreels | lumtekvn/lumreels | MIT | 163 vertical video styles (Vietnamese and English text, both by the author) and their sample videos |
| hyperframes-templates | heygen-com/hyperframes, `registry/blocks` | Apache-2.0 | prompts of our own for the finished templates; the templates are installed from the catalog, not copied |

| chatgpt-launch-video, video-gen, unbuilt-empires, kowloon-1989, astra-studies | see each file | MIT | works whose authors say they were made with GPT-6.3 Astra; own films only |
| astra-ghost-corridor, edinburgh-lens | see each file | CC BY 4.0 | films made with GPT-6.3 Astra, with the author's original prompt |
| openengineering | gulnoorCheema/OpenEngineering | CC BY 4.0 | six machine explainers made with GPT-6 Astra; prompts are ours, after the author's brief |
| cpp-3d-styles | petergpt/cpp-3d-styles | MIT | 73 of 630 styles; the repository does not say which model made the samples, so no model is shown |
| animation-styles | deenukhan/animation-styles | MIT | all 39 styles; the prompts are ours, written from the drawing code |
| launch-video-skills | acooldora/launch-video-skills | MIT | 24 shot recipes; the prompts are ours, written from the code. The example films about real brands are not used |
| astra-animation-styles | anstapnever/astra-animation-styles | MIT | the author's 12 prompts, verbatim, written for GPT-6.3 Astra |
| dinggao-ui | VaneAi888/dinggao-ui | MIT, the 12 free components only | the prompts are ours, around the author's porting instruction; the code is linked |
| instalanding | RayVelez27/instalanding.ai | MIT | 7 of 18 motion studies, prompts verbatim; the rest build on other people's works or on files with no stated origin |
| claymation | fournarin/claymation | MIT | 11 showcase clips; the first sentence of each prompt is the author's |
| opus-motion-library | GovinduSasanka/opus-motion-library | MIT | 127 of 616 motions, only those marked as original; the prompts are ours, written from the code |
| kokonutui | kokonut-labs/kokonutui | MIT, the free components only | 53 components; the prompts are ours, the code is linked. Demos with stock photos, avatars, brand logos or a real film title are left out |
| html-ppt-skill | lewislulu/html-ppt-skill | MIT | 17 of 20 canvas effects; the prompts are ours, the code is linked |
| code-animation-skill | krisuuu2/code-animation-skill | MIT | its four finished films; the prompts are ours, written from the code |
| saas-motion-kit | tugrawork-creator/saas-motion-kit | MIT (fonts OFL, not copied) | all 110 themes; the prompts join the author's theme data, page texts and our frame for a 45-second explainer |
| blender-film-making | manfye/blender-film-making | code MIT, films CC BY 4.0 | its three finished films; the prompts are ours, written from the films and their code |
| bb-video | BubbleBrainBB/BB-Video | MIT | 34 of 49 styles whose sample films show no real brand, person or third-party footage; the prompts are ours, written from each style guide and the film; previews are short silent cuts of the author's films |
| reel-skills | satyaxbt/reel-skills | MIT | 25 vertical looks (all charts, all interface and type looks, six more); the prompts are ours, written from each look's guide and storyboard; previews are cuts of the author's films |

LumReels sample videos are not in its repository. We take them as MIT because the page that shows them says "© 2026 Lumtek · Giấy phép MIT" and THIRD_PARTY_NOTICES.md says the demo media are renders made by LumReels itself. If Lumtek disagrees, remove `media/lumreels/` and its entries in `previews.json`.

The model named on the site is always the one the author states. A source that names none shows none.

Looked at on 2026-12-24 and not imported: nexu-io/motion-anything, mostly ports from other libraries (its slide effects are the html-ppt-skill files), and linyi-ui/ui-motion-skill, whose 313 effects have no picture or film to show (listed in the skill directory instead).

Looked at and only linked in `directory/prompts.json`: lists whose works belong to other creators. Left out: lists run by API resellers, non-commercial or missing licences, works showing a real person's likeness, and films with distressing content.
