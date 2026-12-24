---
name: showreel
description: Cut a showreel or portfolio reel from a person's or studio's real work, in code (HyperFrames, Remotion) or as an edit plan for any editor. Use when a motion designer, 3D artist, editor or studio wants a demo reel, a yearly reel, a case-study reel or a short reel for social media, or wants an existing reel reviewed. Works from rules drawn from watching released reels, with a script that measures the finished film against them. It arranges work that exists and never invents projects or clients. To announce a product use launch-video, for a logo animation use logo-animation, for an identity film use brand-motion.
license: Apache-2.0
---

# Showreel

A reel answers one question for someone who hires: *what would I get if I gave this person my project?* It shows taste as much as skill. The weakest shot sets the level people remember.

Read `references/craft.md` for joins, time and endings. `references/study.md` says where the rules come from and what they cannot tell you.

## 1. Only real work

- Use only clips the person made or had a clear part in. Never generate filler shots, invented brands or invented clients.
- Ask what they did on each team project, and credit it.
- Ask whether each client allows the work to be shown. Leave out what is under a confidentiality agreement.
- Ask about music: they need a licence for the track, on every platform where the reel will be posted.

If someone has too little work for a reel, say so. A strong 20-second reel of four projects is better than a minute of padding, and a single case film may be better still.

A film made only of generated shapes and the word MOTION is not a reel. It proves that the tool runs.

## 2. Look at everything first

Make a sheet of frames for every clip, then list the shots in `SHOTS.csv`:

| Column | What to write |
|---|---|
| file, in, out | The best 1 to 4 seconds, not the whole piece |
| project, client, role, year | As the person confirmed it |
| kind | 2D, 3D, type, interface, film, character |
| main colour, light or dark | For the order |
| movement | Direction, speed, where the eye is at the first and last frame |
| grade | A: would send it on its own. B: supports. C: leave out |

Use every A, a few B, no C. Then ask the person which kind of work they want more of. That kind gets the first and the last place.

## 3. Order

1. **Open on work.** A strong image within the first second. A name may come first only if the title is itself a piece of work, and is over in 2 to 3 seconds.
2. **The first five seconds hold the best shot**, not the build-up to it.
3. **Group by eye, not by project.** Two shots belong together when shape, direction, colour or subject carries over. Keep a project together only if it needs its own small story.
4. **Change the pressure.** Runs of quick shots, then one that is allowed to breathe. A reel at one speed is tiring however fast it is.
5. **Let the finished movement finish.** Cut after the action lands or while it is moving, never just before the landing.
6. **Second-best shot at the end**, then the card.

Change grounds often. It is the opposite of a launch film: here variety is the content, and a single frame (title, edge, type, sound) holds it together.

## 4. Joins

Most cuts are straight cuts, chosen well. Look at the last frame of one shot and the first of the next, side by side:

- same place in the frame, or same direction of travel;
- circle to circle, line to horizon, hand to cursor;
- colour that spreads and becomes the next ground.

Leave the work alone. No filters over it, no glitch or flash between shots, no re-timing that spoils the original easing. Do not crop out a client's credit.

## 5. Card and labels

- End card: name, one line on what they do, one address. Held for 2 to 3 seconds. A wall of small stills from the reel is a good ground for it.
- Project labels only if the person wants them, in one small style in one fixed place, on screen long enough to read.
- No skill bars, no lists of software, no "available for work" in the middle.

## 6. Build

In code, keep the list as data (`file, in, out, note`) and let one component play it, so the order can change without touching anything else. Keep each clip at its own frame rate and proportion; put clips that are not 16:9 on a ground taken from the clip, not on a blurred copy of it. Export one wide master, then a 15 to 20 second cut with only A shots for social media, rearranged and not simply cropped.

Set the cuts against the track: accents of the picture on accents of the music, most cuts on the beat, some deliberately off it.

## 7. Look, measure, fix

```bash
node scripts/measure.mjs reel.mp4 --type showreel --sheet frames.jpg
```

1. **Look at `frames.jpg`.** Mark the three weakest frames. Take those shots out and look again.
2. **Read the numbers.** They show the middle half of the reels rated 3 of 5 or better. Few weak reels were in the study, so the numbers describe what is usual, not what makes a reel good.
3. **Watch the first five seconds alone.** Would you write to this person?
4. **Watch it muted.** The order must still make sense.
5. **Check every name, role and year** with the person before it is published.
