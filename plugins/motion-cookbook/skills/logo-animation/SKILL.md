---
name: logo-animation
description: Animate a logo in code (HyperFrames, Remotion, SVG, Lottie or any engine that renders HTML), from the idea to tested files for video, web and app. Use when someone wants a logo animation, logo reveal, sting, ident, intro or outro, animated wordmark, looping or loading logo, or asks why an existing one feels generic. Reads the mark first and takes the movement from its own parts, keeps the final frame identical to the approved logo, and handles names with diacritics such as Vietnamese. Works from rules drawn from watching more than 500 released logo animations, with a script that measures the result. For a whole identity or rebrand film use brand-motion, for a product announcement use launch-video.
license: Apache-2.0
---

# Logo animation

A logo animation is one idea that ends as the logo. If another company's logo could take its place and the movement would still make sense, there is no idea yet.

Read parts 1, 2, 6, 8 and 9 of `references/craft.md` before designing. `references/study.md` says where the rules come from and what they cannot tell you.

## 1. Where will it play?

Ask this before anything else: the place decides the length and the kind.

| Place | Kind | Length to start from |
|---|---|---|
| Start or end of a film, a talk, an event screen | **Once**: empty or a part, then the logo, then rest | 3 to 6 s |
| Website header, app opening | **Once, quick** | 0.8 to 1.5 s |
| Social profile, case study, stand screen | **Loop**: from the logo, away, and back to it | 4 to 8 s |
| While something loads or an AI is thinking | **Busy loop**: a small part repeats | 1 to 2 s a turn |
| Next to other content all day | **Alive**: the logo stays whole and one part acts now and then | 1 to 3 s, then rest |

The more often a person sees it, the shorter it is. Someone opens an app twenty times a day and sees a case study once. The lengths for app, loader and "alive" are working advice; the study looked at videos.

Also ask for: the logo as a vector file, its colours and its one-colour version, the brand's rules, and whether there will be sound.

**Never redraw a logo from memory or a screenshot.** With only a picture, say so and ask for the source. If the person agrees to a trace, lay it over the picture and show the difference before you animate it.

## 2. Read the mark

Write `MARK.md` before any idea:

- **Parts.** Strokes, dots, gaps, cuts, angles, repeated units. Name each one and give it an id in the SVG.
- **Construction.** One line? Blocks on a grid? Circles that overlap? A letter turned over? A picture of something?
- **What it is of.** An animal, a tool, a letter, a place. What does that thing do in life?
- **The one part** people would draw if asked to draw it from memory.
- **Accidental pictures.** Two dots and a curve are a face. A counter is a window, a mouth, a wheel. An accent is a roof, an eyebrow, a flame.
- **What must not change.** Proportions, spacing, colours, the gap between symbol and name.

## 3. Let the construction choose the movement

| The mark is made of | It can | Seen in |
|---|---|---|
| One line | be written by that line, in the order a hand would write it | Apple's spring line, noods, Berlin |
| Blocks or a grid | slide, stack, swap places | A24, Bauhaus, Piktura |
| Overlapping shapes | arrive one by one and overlap | Figma, Gone & Here |
| Layers or a fold | unfold, turn over | Paper, Wyre |
| A creature or a person | do one thing it does: blink, peck, nod, curl up | Tiona Kids, Dear Book, noodle |
| Letters that hide a face | be the face first, then the word | Hey, Elisa, Kopvié, Hugah |
| A letter that looks like a thing | act as the thing, then sit down in the word | Docker's whale, 404s, Skategram |
| A symbol with a hole or a frame | show the world through it | Benefit, Channel 4, Center Parcs |
| Plain letters, no trick | change weight, width or spacing as one body | Impossible, nuud, MORE |

Learn the relation, never copy the film.

Write **three ideas**, each in one sentence with a part of the mark as the subject and a verb: "The accent lifts off the letter like the lid of a teapot, and tea runs out as the last letter." Say what the first frame shows. Mark your pick. Skip this stop if the person asked for no questions.

**Swap test, now and not at the end:** put a well-known logo into each sentence. If it still works, drop the idea.

These sentences always survive the swap, so do not offer them: particles gather into the logo; a light sweeps across it; it fades and scales up; it glitches; a dot bounces in and draws a circle; the symbol pops and the name slides out from behind it. The last one is the most common ending of all. Use it as the way the name arrives, not as the idea.

## 4. Build it in this order

1. **The last frame.** Place the original file at its final position and size. Everything else is built backwards from it.
2. **The key pictures.** Four or five stills: opening, turning point, just before landing, landed. If the stills are dull, movement will not save them.
3. **The action**, in grey, at full speed. Beginning, peak, rest.
4. **Colour, ground, sound.**

### The first frame

Open on a part, very large or doing something. Among strong films 59 % opened on an object or a part and 15 % on the finished logo; among weak ones 33 % and 44 %. A finished logo may open the film when it is about to be taken apart, or when the film is a loop.

An empty first frame is a poster of nothing. Show something by frame 3.

### The action

- **One thing happens.** A second trick after it makes the first one smaller.
- **Get ready, act, land.** A small movement the other way, then the action, then a clean stop.
- **Use size.** A part fills the frame, then the lockup sits small in the middle. This one jump does more than any effect, and it is why the final logo should not start at its final size.
- **Ground as an event.** Let the action change the ground once, at its peak, from the point where it happens.
- **Overlap.** Parts start 1 to 3 frames apart and finish together or in reading order. Equal delays look like a list.
- **Keep moving until it is done.** Strong films reached their settled picture at about 64 % of the length, weak ones at about 42 %, with the same final hold. Weak films finish early and then only shine.

### The landing

- Parts arrive at exact position, size, colour and corner radius. No scaled strokes, no squeezed letters left over.
- Playful brand: one overshoot of 3 to 8 %. Precise brand: stop dead with a long ease-out. Never a second bounce.
- The name follows the symbol by 9 to 24 frames at 30 fps, and comes out of what the symbol just did.
- Then **nothing moves for 1.2 to 2 s**. No shine, no drifting camera.

### Names with diacritics

Vietnamese and other marked letters break logo animations more often than anything else.

- **A mark is part of its letter, and it can be the star.** The marks sit apart, above and below the word, and nothing else in the name can move so freely. Look at them first when you read the mark.
- **Without its mark it is another word.** "Nhịp" without the dot is "Nhip". Do not rest on the bare word; let the mark arrive within about 0.4 s of its letter, or let the letter wait for it.
- **Order.** Letter, then circumflex, breve or horn, then tone. That is how people write it.
- **Leave room.** Masks, crop boxes and line height are cut for Latin capitals. Test with "Ế", "Ỗ" and "ự": the top of the tone and the dot below must stay inside the mask at every frame.
- **Letter-by-letter code splits marks off.** Normalise text to NFC, split by whole character (`Intl.Segmenter`), and convert to outlines from the brand's own font.
- **Check the shape from the real font.** Vietnamese "ấ" sets the acute to the right of the circumflex; fallback fonts stack them.
- A line under or around the name must step around the dot below.

## 5. Loops

- Loop from the settled logo, not from an empty frame: whoever looks at a random moment should see the brand most of the time.
- Undo by the same verb, faster than it was made, or let the action carry on until it is back. Playing the film backwards looks like a mistake unless the verb itself goes both ways.
- First and last frame must be the same picture, not only similar. Compare them.
- Rest inside the loop: at least a third of its length still.

## 6. Hand over a set

| File | For |
|---|---|
| `logo-once.mp4`, 1920 × 1080 or 4K | Films, slides |
| `logo-once` with transparent ground (WebM VP9 and ProRes 4444, or Lottie or SVG for flat shapes) | On top of other pictures |
| `logo-loop` | Web, social, screens |
| `logo-quick`, about 1 s | App and site header. The same idea with fewer steps, not the long one speeded up |
| Light ground, dark ground, one colour | The brand's own versions |
| `logo-final.svg` or `.png` | Poster, and what people see with reduced motion |

Make only what the person will use. On the web, honour `prefers-reduced-motion` by showing the final logo, load the still first, and never hold up the page for the animation.

**Sound.** One sound for the action and one on the landing, both from the thing in the idea (a lid, a page, a wheel) rather than a stock whoosh. It must also work silent.

## 7. Look, measure, fix

```bash
node scripts/measure.mjs logo.mp4 --type logo --sheet frames.jpg
```

The ranges come from 118 decent logo animations. A quick version or a loop will rightly fall outside some of them.

1. **Exactness.** Subtract the final frame from the original file at the same size. Only edge pixels may differ. Do this every time the file is rendered.
2. **Swap test** again, on the finished film.
3. **Small test.** Play it at 120 px wide. Is the action still visible? Is the name whole?
4. **Stop test.** Pause on five random frames. Each should belong to this brand.
5. **One-colour test.** Play it in black and white. If the idea disappears, it was only colour.
6. **Tenth time.** Watch it ten times in a row. Cut whatever annoys you by the fifth.
7. **Ground test.** On the lightest and darkest ground it will meet.
8. Part 9 of `references/craft.md`. Glow (24 % of strong films, 17 % of weak) and particles (9 %, 6 %) did not separate good from bad. They are finish, not idea.

`logo-sting` from Motion Cookbook is a tested starting file for the engine setup. Replace its movement with the brand's own.

## 8. Tell the person

Give them: the idea in one sentence and which part of the mark it comes from, the files and where each one goes, the result of the exactness check, what you did not test, and anything about the mark that you had to assume.
