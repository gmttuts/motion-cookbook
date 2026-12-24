---
name: brand-motion
description: Design and build an identity or rebrand film in code (HyperFrames, Remotion or any engine that renders HTML, SVG or React), and write the motion rules that go with a brand. Use when someone wants to present a new identity, a rebrand, a brand system or a case-study film, or needs motion guidelines that other people can follow. Works from rules drawn from watching released identity films, with a script that measures the finished film against them. To animate only the logo, for a sting, reveal, loop or loader, use logo-animation. To announce a product or feature use launch-video, for a reel of past work use showreel.
license: Apache-2.0
---

# Brand motion

Brand motion shows how a brand behaves. If another company's logo could be dropped into the film without changing anything else, the film is not about this brand yet.

Read `references/craft.md` before designing. `references/study.md` says where the rules come from and what they cannot tell you.

## 1. Which job is it?

| Job | Length to start from | What it must do |
|---|---|---|
| **Identity film** | 20 to 60 s | Show the idea behind the mark, then the system at work |
| **Motion rules** | A page and 3 to 6 short clips | Let someone else move the brand the same way |

Ask for the logo as a vector file, the colours, the typefaces, where it will be used, and what the brand wants to be known for. Never redraw a logo from memory or a screenshot. If only a picture exists, say so and ask for the source. Keep the clear space and the forbidden uses of the brand's own guidelines; the last frame must be the correct, untouched logo.

## 2. Read the mark

Before any idea, take the logo apart and write in `MARK.md`:

- its parts: strokes, dots, counters, cuts, angles, repeated units;
- how it was built: grid, circles, one line, a letter turned over;
- the one thing people would draw if asked to draw it from memory;
- what the parts look like when they are very large, repeated or cropped.

The movement comes from this list. A mark made of a single line is drawn; a mark made of blocks is stacked; a mark with a cut-out opens.

## 3. One verb

Give the brand one verb that fits both the mark and the business: *folds, connects, grows, listens, stacks, opens*. Everything in the film moves by that verb.

Offer three directions, each a different verb with one line on what happens at the start, the middle and the end. Recommend one. Skip this stop if the person asked for no questions.

## 4. Move the mark first

The film grows out of how the logo itself moves, so settle that before the scenes. Follow the `logo-animation` skill if it is installed. In short: open on a part, let the parts do one thing, land on the exact logo, and hold it still.

## 5. Build the identity film

A shape that works:

1. **The source.** Where the form comes from: a river, a tool, a letter, a sound. (Amazônia: the river writes the name.)
2. **The mark**, made from that source.
3. **The kit.** Colour, type, pattern, picture style, each shown by the same movement and not as a labelled sheet.
4. **The system in the world.** Posters, screens, packs, signs, at 0.7 to 1.2 s each, all obeying one rule. Use real applications, or say clearly that they are mock-ups.
5. **Back to the mark**, held.

Keep one visual rule and change what is inside it. That is what makes many scenes look like one brand: one line style, one light, one way of cropping. Change grounds inside the brand's own palette. Use few words; the forms carry it.

## 6. Write the motion rules

One page, `MOTION.md`, that another person can follow:

- the verb, and one sentence on why;
- two easing curves with their numbers: one to arrive, one to leave;
- three durations: small, medium, large;
- how things enter, change and leave;
- what the brand never does, in three lines;
- the clips that show each rule.

## 7. Look, measure, fix

```bash
node scripts/measure.mjs draft.mp4 --type brand --sheet frames.jpg
```


1. **Swap test.** Imagine another logo in the last frame. If the film still works, return to `MARK.md`.
2. **Stop test.** Pause on five random frames. Each should look like a poster of the same brand.
3. **Exactness.** Lay the last frame over the original file: position, proportion, colour.
4. **Sound.** One sound on the landing. It must also work without any.
5. Go through part 9 of `references/craft.md`. Glow, particles and gradients are common in strong and weak films alike; they do not replace an idea.
