# Craft: how strong films move from one thing to the next

Shared by the eight film skills. The numbers are in `references/study.md`; this file holds what the numbers cannot show, taken from watching the best-rated films half a second at a time. Film names say where a device was seen. Learn the device, never copy the film: not its layout, words, mascot or sequence.

Lines marked *(from use)* come from making one launch film with these skills in December 2026. They are one trial, not a finding of the study. Where a skill gives a narrower rule than this file, follow the skill; only part 12 (tall films) and part 13 (what the person has) go before it. Most examples are films about products. In a film about an idea, a person or a place, read "the mark" as the picture the film ends on, and do not force a claim or a place to go into it.

## 1. The carrier

Pick one thing before any scene is designed, and let it do three jobs: it acts in the scene, it takes the viewer to the next one, and it ends as the mark or hands over to it.

| Carrier | How it works | Seen in |
|---|---|---|
| A shape from the logo | A square becomes a pixel, a page, a code block, a grid, then the flame | Firecrawl |
| A control of the product | One pill holds the plus button, the input, the tempo, the waveform | ElevenLabs Composer |
| The cursor | It draws a frame, drags the next screen in, clicks the ending | Wonder |
| A character that is also interface | Badges pick up tasks, sort them, and multiply into a night sky | Notion agents |
| A diagram that grows | One box gets an input, a second input, an output, a result | Weavy variables |
| A physical thing | A flip tile turns to each new fact | Cloudflare Clef 2 |
| A line | The river that writes the name also writes every place in the system | Amazônia |

Test: describe the film in one sentence with the carrier as subject. "A square looks for data, unfolds into pages, and burns as the logo" passes. "First we show the dashboard, then the features" does not.

How to find one: list the parts of the mark, the one control people press most, and the thing the customer handles every day. Choose the one that can be made very large and very small and stay recognisable.

## 2. Joins

Every join needs a cause the viewer saw. In order of strength:

1. **The control causes the scene.** Isolate the button or switch, let it be pressed, and let the press change the ground. (Gemini: a toggle moves from Chat to Task and the blue room turns violet.)
2. **The part becomes the whole.** The caret typed in a sentence grows as tall as the frame, then shrinks into an input box. A green Approve button hands its green to the number that follows. (Linear)
3. **The sentence finishes on the new ground.** "It's time you take back" stands on white, colour rises like water, "control." lands on it. (Clerk)
4. **Match on shape or position.** The new thing appears where the old one was, at the same size.
5. **Camera travel on one surface.** The next step is already there, further along.
6. **Hard cut.** Good between a sentence and a picture, or on a beat. Cut on movement, not into a stop.

A cross-fade or a full clear-and-rebuild between scenes is the last resort. When every scene fades out to nothing and the next one builds from nothing, the film reads as slides.

## 3. Scale

Jump between three sizes: **one control** filling a third of the frame, **the working area**, and **the whole product or many of it**. Two shots of the same size in a row feel like a mistake. Pull back only when the wide view says something new (one card becomes sixteen variants; one task becomes six hundred).

Show a part, not a shrunken window. Rebuild the part as live elements at 1.6 to 2.5 times its real size; keep its real labels, values and radius. Fade or crop what surrounds it.

## 4. Words

- One thought per card. If the picture already says it, delete the words.
- Set the main line between 60 and 120 px high at 1080p; anything that must be read, 28 px or more. A claim of a few words that stands alone on the frame, with no interface, diagram or label beside it, can go to 170 to 230 px *(from use)*.
- Over a moving picture, calm the picture first, then bring the line: fade what lies behind the words into the ground colour, or clear it away, before the first word lands, and let it come back after the last one leaves. A shadow under the letters is not enough. *(from use)*
- Build a sentence from two halves: ink for the first, grey or the accent for the second. One accent per film.
- A list is one line with one word that changes, not five bullets: "Bring code to the canvas from **a frame / a web page / a repository**". (Figma)
- Hold: a line stays for the time it takes to read it twice at your own pace, never under 1.2 s. Count Vietnamese by syllable: about 4 syllables a second for a line on its own, 3 when something else is moving.
- Words enter in reading order, 0.25 to 0.5 s in all. Blur, scramble and letter-by-letter typing each work once; typing is for things people really type.

## 5. Proof

Say it by showing it. The same sign-in box in four different brands proves "bring your own UI" without a sentence. (Clerk) The picture that the product made, filling the frame, proves more than the panel that made it. (Weavy)

A number earns its place when it is compared: 14.6 s next to 0.9 s, bars to the same scale. A number that counts up alone is decoration.

One set of data runs through the whole film: the same customer, order, date and amount in every screen. Check that the sums are right.

## 6. Time

- Movement carries: 0.35 to 0.7 s for parts, up to 1.2 s for a camera move across a surface. Out fast, in softly.
- After a move, stop. The hold is where people read; let one small thing live in it (a caret, a progress line), not the whole picture.
- Vary shot length on purpose: two or three quick, one long.
- Actions of the cursor take their real time: arrive, wait 0.15 s, press, and the answer comes on the next frames.

## 7. Sound

Mark sound on actions, not on every entrance: the press, the arrival, the turn to a new ground, the logo. Music starts at once and ends on the last picture, never with a slow fade over a dead frame. The film must also work muted: most feeds start silent.

How to get there, when the film has music *(from use)*:

1. Choose the track before the shot list is final. Its tempo sets the grid: at 120 beats a minute and 30 fps, one beat is 15 frames. Put the turns of the film on the first beat of a bar. With a voice, the voice sets the time instead: `references/voice.md`.
2. Look for a track that comes in versions with and without drums. Open without, bring the drums in with the main turn.
3. One short silence, about half a second, just before that turn. Use it once.
4. Place each effect so that its loudest moment falls one frame after the picture. For a movement that repeats, take turns between several sounds.
5. Aim for -16 to -14 LUFS with the peak at -1 dB or lower: `ffmpeg -hide_banner -nostats -i film.mp4 -af ebur128=peak=true:framelog=quiet -f null -`.
6. Music and sounds need an open licence or one the person has paid for. Measured is not heard: if nobody has listened, say so.

## 8. The ending

Three beats: the claim (one line), the mark, the place to go. Let the carrier make the mark. Then hold: nothing new moves for at least 1.5 s, 2 to 3 s when there is an address to read. The last frame is the picture people see when the film stops, so it must not be black.

## 9. The look of a film nobody directed

These were common in the lowest-rated films, or repeated from film to film until they stopped meaning anything. Each is allowed once, for a reason you can write down.

- The same card layout for every feature: headline left, screenshot right, five times.
- A whole app window, small, in the middle of a blurred gradient.
- Scrolling a landing page and calling it a film.
- Opening on the name alone, or on "Introducing", with nothing to look at.
- Feature cards in threes with an icon, a title and two lines nobody can read.
- Tiny capitals in the corners: coordinates, frame counts, "REC", section numbers.
- A bouncing dot at the start, a word made of particles, a dotted globe, a tunnel of squares, an outlined word running behind the scene.
- One giant word per cut that only names what motion is: MOTION, RHYTHM, TIMING.
- Invented dashboards, invented customers, invented numbers.
- Fading to black before the last line has been read.

## 10. A space full of pictures *(from use)*

A deep space made of many pictures earns its place when "how many" or "how much" is the news.

- Fill it with real pictures of the product or the work, moving if possible, not with grey cards or particles.
- Give the count a meaning the viewer can check: 400 tiles, each worth 10 million views, are 4 billion.
- One camera move per shot. Let far pictures sink into the ground colour, and keep the middle free when words come.
- Draw fast moves with motion blur, made from 8 to 16 moments within each frame.
- End flat: the pictures land as a shape, best of all as the mark.

## 11. When to stop, and what to do when something is missing

Working advice, from trying the skills out.

**At most two stops before a draft:** the direction, then the idea. Put the questions about facts into the same message as the one or the other; do not make a third stop for them. If the person names the direction, only the idea is left.

**The first message is short.** For each direction three things: what it is and when to choose it, the length, and what it would show for *this* person. Number them 1, 2, 3 for the person, whatever letters the skill uses. Ask for material only once, below the list, and only for what is not there. If who watches would change your recommendation, ask that first of all. If you know only a name or a logo, ask what they do and for whom before you offer directions, or offer them as provisional. Besides the choice itself ask at most three things, the voice counted as one; the rest becomes an assumption or waits for the next message.

**"Don't ask me anything" means no stop at all**, at any later "ask" or "offer" either. Then:

- choose yourself, write down what you did not choose, and go on;
- list your assumptions at the top of the first reply, the ones that could be wrong first;
- **leave out** what you do not know and the film can do without; put a visible placeholder in square brackets for what it cannot do without, such as [price] or [quotation from the owner]; a film with a placeholder is a draft and is called one;
- no place named: wide for a page, a talk or a stand, tall for groups and feeds on a phone; say which you took;
- permissions, approvals and facts that only they can confirm go into a list "before you publish" at the end.

**Asked, and still no answer** (a phone number, a price): the same placeholder in square brackets, and the film stays a draft.

**A file that was promised but is not there** (logo, photos, footage): say so, plan with it, mark ideas as provisional, and do not draw a stand-in that looks real. The name in plain type may hold the place of a logo.

**No way to look things up:** use only what is certain, mark each fact as unchecked in the facts file, and tell the person that the film is a draft until they are checked.

**Dates:** work out the weekday and whether the day has passed. If the weekday and the date do not fit, do not choose one: say it, and show the date without the weekday until it is settled.

## 12. Tall films, for a phone

Working advice; the study measured mostly wide films. For 1080 × 1920 these sizes and places replace those of the skill, which are written for wide films:

- **Built tall, not cropped.** Stack: words above, picture below, or one picture that fills the frame. Never two columns.
- **Keep words, faces and the mark out of the edges** that the apps cover with their own buttons: about the top tenth, the bottom fifth and the right eighth. The apps change this; look at a test upload.
- Main words 80 to 140 px, three to five words a line, at most three lines; anything that must be read, 40 px or more.
- **The first frame is the still that people see while scrolling:** something specific and moving, with the question or the promise readable at once. In the first second nothing fades in.
- Most people start without sound. With a voice, set its words as captions, one or two short lines, in one fixed place above the covered part. Captions do not count as words on screen.
- Allow a pause of about a third of a second between spoken sentences when you count the length.

## 13. What the person has, and what can be made of it

Working advice, with numbers from the study. **A website is never needed.** Do not ask for one twice, and do not call a film weaker because there is none: 545 launch films of the study show no product screen at all, and 30 % of them were rated strong, against 25 % of those that show one.

**Find out two things: what they have, and how far it is.** Often the request says both.

| They have | The film is made of | Ask for | Never |
|---|---|---|---|
| **Pictures of the screens**, a design file, a recording | The one part that matters, rebuilt large and moving | The order of the pictures, what is pressed, what happens then; which of it already works | Filling the steps between two pictures with your own guess, unsaid. Real people's data left readable |
| **A brand kit**: logo, colours, typefaces, words | A system: one rule taken from the mark that every scene obeys | The vector file, one true sentence about what they do | Applications (shop, pack, app) that look real and do not exist, unmarked |
| **Only a logo** | A vector file: the mark's own shape as the carrier, which does what the product does and lands as the mark. Only a picture (PNG, JPG): another simple shape carries the film, and the picture stands whole and untouched at the end | What the thing does, in one sentence; a vector file | Redrawing it. A second meaning the owner never gave it, told as fact |
| **A thing, a place, a service**, with photos or footage | The thing itself, very near, then whole | Three to six good pictures, who owns them | Changing how it really looks |
| **A prototype** | The prototype working, filmed or recorded as it is | What works today and what does not | Speeding it up or tidying it without saying so |
| **Only words** | A likeness, one character, a place, drawn shapes; see below | Who has the trouble, when exactly, what is different afterwards | Users, reviews, results, a look of the product that nobody has decided |

**How far it is decides what may be said:**

| | Say | Do not say | The last frame |
|---|---|---|---|
| **It is out** | "does", "try it" | | Name, address |
| **It is being built** | "is coming", "we are building" | "now", "try it", a date nobody gave | Name, a way to be told |
| **It is an idea** | "imagine", "what if", "we want to build" | "does", "our users", any figure about results | Name or working title, one thing to do that is real |

If it is not clear how far it is, ask; without questions, treat it as not out yet and say that you did. Half built counts as being built.

**Asked to say more than is true** ("2,000 people signed up", "order now" for a thing that cannot be ordered, "the best"): leave it out, say so in one line, and offer the true sentence. A real count of people who asked to hear more may be shown as exactly that, with its date, never as users.

**Without screens something has to carry the film.** Of the 545, films in which one object, character or place runs from start to end were strong in 113 of 256 (44 %). Separate scenes: 41 of 201 (20 %). Words alone in separate scenes: 5 of 52, and more than half weak. A person talking to the camera: 4 of 78. So choose the carrier before anything else, and do not fill a film with sentences because there is nothing to show.

**Pictures of what does not exist yet** (screens, a device, a shop, a drawn machine that stands for the real one) may be made, if the person wants them:

- the word "Concept" ("Minh họa ý tưởng" in Vietnamese) stands in the picture, readable, for as long as such a thing is seen, not once at the end. Screens that are designed but perhaps not working yet: "Design, app in development" ("Bản thiết kế, app đang phát triển"). A drawing in place of a real product that you have no photo of: "Illustration" ("Hình minh họa");
- show only what the person described, one or two controls, large and plainly drawn; a whole believable application says that it exists;
- show what it is meant to do, not that it works: no driver who now keeps his distance, no money saved;
- names, amounts and messages are samples, and no real company or person appears in them.

**No name yet:** a working title in plain type, called that in your message, or [name]. Do not invent a name or a logo unless asked. **Nowhere to send people yet:** ask for one real thing (an address to write to, a form, a date). Until it is there, a placeholder such as [address] holds its place and the film is a draft; if the person has none and wants none, end on the name. Do not draw a button that leads nowhere.
