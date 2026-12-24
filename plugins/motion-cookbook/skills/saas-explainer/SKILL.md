---
name: saas-explainer
description: Plan, build and review a video that explains how a software product, feature, API or workflow works, in code (HyperFrames, Remotion or any engine that renders HTML or React). Use when someone wants a SaaS explainer, product walkthrough, how-it-works video, onboarding clip, feature demo or a better version of a screen recording. Works from rules drawn from watching released software explainers, strong and weak, with a script that measures the finished film against them. To explain an idea instead of a product use knowledge-explainer, to announce something new and make people want it use launch-video, for a reel of past work use showreel, for a logo animation use logo-animation, for an identity film use brand-motion.
license: Apache-2.0
---

# SaaS explainer

An explainer has done its job when the viewer can say how the thing works, in their own words, without having seen the product. The usual failure is a recording of a whole screen from beginning to end: everything is shown and nothing is explained.

Read `references/craft.md` before designing scenes. `references/study.md` says where the rules come from and what they cannot tell you.

## 1. Ask, then use the product

Ask only for what is missing, in one message:

1. Who watches, and what do they already know?
2. What should they be able to say or do afterwards? One sentence.
3. Which one task shows the product at its best?
4. What can be shown: a live URL, test account, screens, repository, documentation?
5. Voice, captions or silent? Which language? Where will it play?

Then go through the task yourself in the real product, its documentation or its code, and write every step in `TASK.md`: what the person does, what the product does that cannot be seen, what comes out. Take real labels and realistic values. If you cannot reach the product, say what you are assuming. Never invent a feature, a result or a customer.

## 2. Find the mechanism

Between what goes in and what comes out something happens. That is the subject of the film. Write it as one line:

> *input* → **what the product does to it** → *output*

*Hundreds of tool calls → code picks out the few that matter → one decision, at lower cost.* If the line only says "it is fast and easy", keep looking.

## 3. Give the mechanism a body

Choose one picture that can hold every step and change in front of the viewer:

| Body | Use when | Seen in |
|---|---|---|
| **A field of parts** | Much becomes little: search, filter, sort, detect | A wall of tiny event tiles; most turn grey, seven stay red and travel into the answer |
| **A diagram that fills** | Things are created, connected or deployed | Code on one side, three empty boxes on the other, filled as the command runs |
| **A message that grows** | A request sets off a chain | One typed question becomes a chart, an offer, a tree of steps, a saved workflow |
| **One panel, many inputs** | The same action serves several uses | One input and one wave; the sentence above changes a single word: app, game, film |
| **A person in a room** | The pain is human, or the product is abstract | A drawn figure is squeezed by windows, then pages settle around them |
| **A place** | Data is about the real world | A street; the grid of the data lies over it and the street improves |

The body appears early, stays through the middle and gives the ending. The study's strong explainers were carried by a diagram, a character or a place far more often than the weak ones, which were mostly carried by the screen itself.

Offer the person two or three bodies with one line each on the start, the middle and the end. Recommend one. Skip this stop if they asked for no questions.

## 4. Write the script

For 30 to 60 seconds, the usual length of the strong ones:

| Part | Share | What the viewer learns |
|---|---|---|
| **The situation** | 10–15 % | What someone wants to do, already in the picture. A question typed into a box is enough |
| **Why it is hard** | 0–15 % | Only if the viewer does not already know. Show it with the body: too many tiles, it does not fit, red |
| **The mechanism** | 50–60 % | Two to four steps, one change per step |
| **The result** | 10–15 % | What came out, compared with before |
| **What it means, name, address** | 10 % | One line, the mark, where to go |

For each step write three things in `SCRIPT.md`:

1. **Say:** at most 9 words on screen, or one spoken sentence.
2. **Show:** the one thing that changes.
3. **Point:** how the eye gets there (size, colour, a highlight, the cursor, everything else dimmed).

If *say* and *show* could be swapped with another step's, the step is not clear yet. Say the word, then show the thing: 0.2 to 0.5 s between them, not at the same instant.

With voice: write the voice first, record or generate it, and set the pictures to its timing. About 2.3 words a second in English, about 4 syllables a second in Vietnamese. Voice and screen never say two different sentences at once.

## 5. Build the interface, do not film it

- **Enlarge the part.** A field, a card, a button, a row. In the weak films the whole window filled the frame and its text was too small to read.
- **Show the whole window once**, for a moment, so that people recognise it later. Say what changed, then leave it.
- **Take away** what the step does not need: sidebars, other rows, tabs. Keep the layout, labels and radius true to the product, and say so if the interface is simplified.
- **The main line stands above or beside the part** and is much larger than the text inside it. Mark the important word with a plate, an underline or the accent colour.
- **Typing** types what a real person would type. Do not make the viewer wait for all of it: after the first words, speed up.
- **The cursor** appears only to cause something, arrives with an ease, waits 0.15 s and presses.
- **Waiting** is cut, and shown to be cut: a progress line, a clock, a count of what was checked.
- **A calm ground.** Light or dark, one colour, no pattern behind text. Change it when the part of the story changes.
- **One set of data** from the first step to the last. The red bar in the first chart is the same bar that has shrunk in the last one.
- Main words 60 to 100 px at 1080p, labels that must be read 28 px or more, code 26 px or more and never more than about 12 lines at once.
- Vietnamese text: a font with full diacritics, line height of 1.25 or more, masks with room above the line. Leave the product's own English labels as they are and explain them in Vietnamese next to them.

Ready scenes from Motion Cookbook for supporting shots: `how-it-works-steps`, `app-ui-phone`, `feature-trio`, `stat-count-up`, `bar-chart-reveal`, `voiceover-explainer-remotion`, `end-card-cta`. Give each the film's own body, data and colours.

## 6. When only a screen recording exists

It can still be explained:

1. Cut everything in which nothing is learnt. Usually more than half goes.
2. Crop to the part that matters and move the crop only between steps, never all the time.
3. Dim what surrounds it and put one short line in the calm area.
4. Replace the two moments that matter most with rebuilt, enlarged elements.
5. Add a beginning (the question) and an ending (the result, the name).

Hide names, addresses, keys and customer data in the recording before anything else.

## 7. Look, measure, fix

```bash
node scripts/measure.mjs draft.mp4 --type saas --sheet frames.jpg
```

1. **Look at `frames.jpg` at phone size.** In every frame: which one thing should I look at? Can I read it?
2. **Take the words away.** Do the pictures still tell what goes in, what happens and what comes out?
3. **Take the pictures away.** Do the lines alone make sense, in order?
4. **Read the numbers.** They show the middle half of the explainers rated 3 of 5 or better. More than the numbers, compare with the list in `references/study.md` of what the strong ones did differently.
5. **Ask someone who does not know the product** to say what it does. If nobody is there, write down what a new viewer would answer after one viewing and compare it with the sentence from step 1.
6. **Check the facts** against `TASK.md`: labels, values, order of steps, sums.

Tell the person what was simplified, what was assumed, and which facts still need their check.
