# Dịch thư viện prompt · Translating the prompt library

How the Vietnamese translations in `prompt-library/*.json` were made, for when a source is re-imported or new prompts are added.

1. `python3 -I segment.py <library>/prompt-library <work>/segs.json [source ids]`: splits titles, summaries and prompt paragraphs (code fences stay out) into unique segments, so text repeated across prompts is translated once.
2. Translate the segments into `<work>/out-*.json` (`{key: "Vietnamese"}`) following `GUIDE.md`. Check that every number, URL, backtick span and #hex colour is kept and that line counts match.
3. `python3 -I fix_templates.py` and `fix_lucian.py` (run in `<work>`) rewrite repeated lines with one fixed wording; their output files sort after the others so they win.
4. `python3 -I apply.py <library>/prompt-library <work>` fills `title.vi`, `summary.vi` and `prompt.vi`. Then `node tools/prompt-library.mjs`.

The AI CSS Animations prompts (about 465,000 words) have Vietnamese titles and summaries only; their full text is still English.
