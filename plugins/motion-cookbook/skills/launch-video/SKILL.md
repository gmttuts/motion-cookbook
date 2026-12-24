---
name: launch-video
description: Plan, build and review a launch video for a product, feature, app or update, in code (HyperFrames, Remotion or any engine that renders HTML or React). Use when someone wants a launch film, announcement video, feature reveal, product teaser or promo for X, LinkedIn, Product Hunt or a landing page. Works from rules drawn from watching thousands of released films, with a script that measures the finished film against them. For a film that teaches how a product works use saas-explainer, for a reel of past work use showreel, for a logo animation use logo-animation, for an identity film use brand-motion.
license: Apache-2.0
---

# Launch video

A launch film makes one new thing understood and wanted, usually muted, in a feed, by someone who did not ask to see it. It is not a tour of the product.

Read `references/craft.md` before designing scenes. `references/study.md` says where the rules come from and what they cannot tell you.

## 1. Ask, then fix the facts

Ask only for what is missing, in one message:

1. What is new, in one sentence a customer would say?
2. Who is it for, and what do they do today instead?
3. What can be shown: real screens, a live URL, a repository, brand files?
4. Where will it play, and is there a length limit?
5. What should the viewer do at the end?

Write the answers in `BRIEF.md`. Every number, customer name, quote and feature in the film must come from the brief. When a fact is missing, leave it out or ask; never invent one to fill a scene.

## 2. One sentence, one carrier

- **The sentence.** What the viewer repeats afterwards. If it needs "and", it is two films.
- **The carrier.** One object, control, character or shape that acts in the scenes, leads from one to the next, and becomes or hands over to the mark. In the study this separated strong films from weak ones more than anything else that was counted.

Offer the person three directions that differ in their carrier, not in their colours, each in two lines: what the carrier is, and what it does at the start, the middle and the end. Recommend one. Skip this stop if they asked for no questions.

## 3. Choose a shape

| Shape | Use when | Order |
|---|---|---|
| **Object first** | The product has a control or form people can recognise | The carrier moves, it causes the product, 2 to 4 things it does, claim, mark |
| **Claim, then proof** | The news is a promise that a picture can prove | Half a sentence, the finish lands on a new ground, the proof, the mark |
| **One task, start to finish** | The product replaces a chore | Request, work, result, the number that changed, mark |
| **One surface** | Many small additions belong together | One sentence in which a single word changes, each with its picture, mark |

Do not open on the name alone, on "Introducing", or on a problem the viewer cannot yet connect to anything. Open on something that is already moving and already specific.

## 4. Write the shot list

Write `SHOTS.md` before any code. One row per shot:

| # | Start | Length | On screen | Words | What moves | What causes the next shot |
|---|---|---|---|---|---|---|

Check the table, not the film, for these:

- The last column is never empty and never says "fade".
- No two neighbouring shots have the same size of subject.
- No more than two shots share a layout.
- Words are few enough to read twice in the time given. Delete any line the picture already says.
- At least one shot shows the product's result, not its interface.
- The last shot is a mark, with a claim before it or an address after it, held still.

## 5. Build

- Rebuild the part of the interface that matters as live elements, large. Take labels, values, colours and radius from the real product. A small screenshot of a whole window is the most common mistake.
- One set of data through the whole film. Check the sums.
- One accent colour. Change the ground when the story turns, not for decoration.
- Set the main words at 60 to 120 px on a 1080p frame; nothing that must be read below 28 px.
- Vietnamese text: use a font with full diacritics, line height of at least 1.25 for stacked marks such as "Ễ" and "Ộ", and masks with room above the line. Break lines between phrases, never inside a compound word.
- Every movement is a function of the frame number, so that a render can be repeated.
- A ready scene from Motion Cookbook saves time for supporting shots: `kinetic-title`, `app-ui-phone`, `feature-trio`, `stat-count-up`, `scene-transitions`, `logo-sting`, `end-card-cta`; `product-launch-30s` is a whole film to take apart. Give the installed scene the film's own carrier, colours and data. A film made only of templates looks like it.

## 6. Look, measure, fix

Render a draft, then:

```bash
node scripts/measure.mjs draft.mp4 --type launch --sheet frames.jpg
```

1. **Look at `frames.jpg` first.** Hide the words in your mind: can you still tell what the product does? Is the carrier there in most frames? Do the frames look like one film?
2. **Read the numbers.** They show the middle half of the launch films rated 3 of 5 or better. Outside the range is allowed with a reason; write it down.
3. **Look closely at every join.** Render the 12 frames around each change of shot. Something the viewer saw must cause it.
4. **Go through the list in `references/craft.md`, part 9.** Remove what is there without a reason.
5. **Watch once muted at phone size.** Whatever cannot be read there is too small or too short.

Fix and measure again. Two rounds are normal. Tell the person what was changed, what is outside the ranges and why, and which facts still need their check.
