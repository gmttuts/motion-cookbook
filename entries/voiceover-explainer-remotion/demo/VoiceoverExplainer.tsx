// Narrated explainer: three scenes cut to the three sentences of a real voice-over, one voice per language.
// What it shows off in Remotion: <TransitionSeries> scene changes (@remotion/transitions), TikTok-style caption
// pages (@remotion/captions) and a waveform computed from the voice-over itself (@remotion/media-utils).
// One file, one exported component: this is also the Remotion Element that `npx remotion elements use` installs.
import type { Caption } from "@remotion/captions";
import { createTikTokStyleCaptions } from "@remotion/captions";
import { loadFont } from "@remotion/google-fonts/BeVietnamPro";
import type { MediaUtilsAudioData } from "@remotion/media-utils";
import { useAudioData, visualizeAudio } from "@remotion/media-utils";
import { linearTiming, TransitionSeries } from "@remotion/transitions";
import { fade } from "@remotion/transitions/fade";
import { wipe } from "@remotion/transitions/wipe";
import { useMemo } from "react";
import { AbsoluteFill, Easing, Html5Audio, interpolate, Sequence, staticFile, useCurrentFrame, useVideoConfig } from "remotion";

// Be Vietnam Pro (OFL-1.1) from Google Fonts. The "vietnamese" subset is required: with "latin" alone,
// accented letters fall back to another font without any warning.
const { fontFamily } = loadFont("normal", { weights: ["400", "600", "800"], subsets: ["latin", "vietnamese"] });

type Lang = "vi" | "en";
type Props = { lang?: Lang; accent?: string; showCaptions?: boolean };

// The voice-over of each language, chosen by `lang`. Literal paths, so the files can be checked and shipped.
//   vi: VieNeu-TTS v3 Turbo (Apache-2.0), preset voice "Mai Anh", 7.36 s. Synthetic.
//   en: Kokoro-82M (Apache-2.0), voice af_heart, 6.78 s. Synthetic. It was fed "Nyip" so it says the brand.
const voice = (l: Lang) => ({ vi: staticFile("voiceover-explainer-remotion/vo-vi.wav"), en: staticFile("voiceover-explainer-remotion/vo-en.wav") })[l];
// The voice starts this long after the composition, so the first scene can settle before the first word.
const VO_DELAY_S = 0.6;

// Word timings per language as @remotion/captions Caption objects, in ms from the start of the voice.
// The text is the script, not what Whisper heard: script words were matched to whisper.cpp's word timings
// (large-v3-turbo, -ml 1 -sow) with difflib on tone-stripped keys. Whisper's own word edges drifted up to
// 0.39 s early, so each edge was then moved to the nearest pause or consonant closure in the waveform, and
// every edge was checked by transcribing the audio cut there. Confidence is Whisper's lowest token
// probability, null where it heard another word. pageBreakAfter ends a caption page at a phrase.
const CAPTIONS: Record<Lang, Caption[]> = {
  vi: [
    { text: "Họp", startMs: 60, endMs: 240, timestampMs: null, confidence: null }, // Whisper heard "Học"
    { text: " xong", startMs: 240, endMs: 430, timestampMs: null, confidence: 1 },
    { text: " là", startMs: 430, endMs: 560, timestampMs: null, confidence: 1 },
    { text: " có", startMs: 560, endMs: 690, timestampMs: null, confidence: 1 },
    { text: " biên", startMs: 690, endMs: 950, timestampMs: null, confidence: 1 },
    { text: " bản.", startMs: 950, endMs: 1250, timestampMs: null, confidence: 0.85, pageBreakAfter: true },
    { text: " Nhịp", startMs: 1520, endMs: 1700, timestampMs: null, confidence: 0.97 },
    { text: " nghe", startMs: 1700, endMs: 1970, timestampMs: null, confidence: 0.99 },
    { text: " cuộc", startMs: 1970, endMs: 2150, timestampMs: null, confidence: 0.99 },
    { text: " họp,", startMs: 2150, endMs: 2320, timestampMs: null, confidence: 0.97, pageBreakAfter: true },
    { text: " ghi", startMs: 2560, endMs: 2750, timestampMs: null, confidence: 0.91 },
    { text: " lại", startMs: 2750, endMs: 2980, timestampMs: null, confidence: 1 },
    { text: " từng", startMs: 2980, endMs: 3160, timestampMs: null, confidence: 1 },
    { text: " ý,", startMs: 3160, endMs: 3400, timestampMs: null, confidence: 1, pageBreakAfter: true },
    { text: " và", startMs: 3480, endMs: 3700, timestampMs: null, confidence: 0.98 },
    { text: " tóm", startMs: 3700, endMs: 3920, timestampMs: null, confidence: 1 },
    { text: " tắt", startMs: 3920, endMs: 4110, timestampMs: null, confidence: 0.99 },
    { text: " việc", startMs: 4110, endMs: 4270, timestampMs: null, confidence: 1 },
    { text: " cần", startMs: 4270, endMs: 4460, timestampMs: null, confidence: 1 },
    { text: " làm", startMs: 4460, endMs: 4690, timestampMs: null, confidence: 1 },
    { text: " cho", startMs: 4690, endMs: 4860, timestampMs: null, confidence: 1 },
    { text: " từng", startMs: 4860, endMs: 5020, timestampMs: null, confidence: 1 },
    { text: " người.", startMs: 5020, endMs: 5300, timestampMs: null, confidence: 0.69, pageBreakAfter: true },
    { text: " Dùng", startMs: 5720, endMs: 5970, timestampMs: null, confidence: 1 },
    { text: " thử", startMs: 5970, endMs: 6100, timestampMs: null, confidence: 1 },
    { text: " miễn", startMs: 6100, endMs: 6390, timestampMs: null, confidence: 1 },
    { text: " phí", startMs: 6390, endMs: 6630, timestampMs: null, confidence: 1 },
    { text: " ngay", startMs: 6630, endMs: 6820, timestampMs: null, confidence: 1 },
    { text: " hôm", startMs: 6820, endMs: 7000, timestampMs: null, confidence: 1 },
    { text: " nay.", startMs: 7000, endMs: 7220, timestampMs: null, confidence: 0.99 },
  ],
  en: [
    { text: "Every", startMs: 30, endMs: 270, timestampMs: null, confidence: 0.86 },
    { text: " meeting", startMs: 270, endMs: 750, timestampMs: null, confidence: 0.99 },
    { text: " ends", startMs: 750, endMs: 1030, timestampMs: null, confidence: 0.99 },
    { text: " with", startMs: 1030, endMs: 1150, timestampMs: null, confidence: 1 },
    { text: " notes.", startMs: 1150, endMs: 1610, timestampMs: null, confidence: 0.95, pageBreakAfter: true },
    { text: " Nhịp", startMs: 2090, endMs: 2320, timestampMs: null, confidence: null }, // Whisper heard "Njip"
    { text: " listens,", startMs: 2320, endMs: 2890, timestampMs: null, confidence: 1, pageBreakAfter: true },
    { text: " writes", startMs: 3080, endMs: 3360, timestampMs: null, confidence: 0.98 },
    { text: " down", startMs: 3360, endMs: 3560, timestampMs: null, confidence: 1 },
    { text: " each", startMs: 3560, endMs: 3840, timestampMs: null, confidence: 1 },
    { text: " point,", startMs: 3840, endMs: 4170, timestampMs: null, confidence: 0.71, pageBreakAfter: true },
    { text: " and", startMs: 4170, endMs: 4350, timestampMs: null, confidence: 0.69 },
    { text: " sums", startMs: 4350, endMs: 4580, timestampMs: null, confidence: 1 },
    { text: " up", startMs: 4580, endMs: 4720, timestampMs: null, confidence: 1 },
    { text: " who", startMs: 4720, endMs: 4890, timestampMs: null, confidence: 1 },
    { text: " does", startMs: 4890, endMs: 5090, timestampMs: null, confidence: 1 },
    { text: " what.", startMs: 5090, endMs: 5370, timestampMs: null, confidence: 1, pageBreakAfter: true },
    { text: " Try", startMs: 5770, endMs: 5920, timestampMs: null, confidence: 1 },
    { text: " it", startMs: 5920, endMs: 6060, timestampMs: null, confidence: 1 },
    { text: " free", startMs: 6060, endMs: 6280, timestampMs: null, confidence: 1 },
    { text: " today.", startMs: 6280, endMs: 6760, timestampMs: null, confidence: 0.97 },
  ],
};

// Copy per language. `cuts` are the scene changes in seconds of the composition: the middle of the pause
// after sentence 1 and after sentence 2 (from CAPTIONS), plus VO_DELAY_S. `cue` points at the CAPTIONS word
// that triggers a beat: the meeting ends, the notes appear, points are written, owners are assigned, the CTA.
const COPY = {
  vi: {
    cuts: [1.99, 6.11],
    cue: { end: 1, doc: 3, write: 10, assign: 17, cta: 23 },
    note: "Giọng đọc tổng hợp · nội dung mẫu",
    meeting: "Họp nhóm sản phẩm",
    ended: "Cuộc họp đã kết thúc",
    hangUp: "Kết thúc",
    docTitle: "Biên bản họp",
    docMeta: "Họp nhóm sản phẩm · 32 phút",
    section: "Việc cần làm",
    items: ["Chốt thiết kế trang chủ", "Gửi báo giá cho khách", "Lên lịch kiểm thử"],
    listening: "Nhịp đang nghe",
    speakers: "Đã nhận ra 3 người nói",
    cta: "Dùng thử miễn phí",
    ctaSub: "Biên bản họp tự viết, bằng tiếng Việt.",
    button: "Bắt đầu ngay",
  },
  en: {
    cuts: [2.45, 6.17],
    cue: { end: 2, doc: 3, write: 7, assign: 12, cta: 17 },
    note: "Synthetic voice · sample content",
    meeting: "Product team sync",
    ended: "Meeting ended",
    hangUp: "End",
    docTitle: "Meeting notes",
    docMeta: "Product team sync · 32 min",
    section: "Action items",
    items: ["Finalise the home page", "Send the client a quote", "Book next week's testing"],
    listening: "Nhịp is listening",
    speakers: "3 speakers recognised",
    cta: "Try it free",
    ctaSub: "Meeting notes that write themselves.",
    button: "Get started",
  },
};
// Fictional people. Owner of each action item, in order.
const PEOPLE = ["Lan", "Đức", "Minh"];
const OWNERS = [2, 0, 1];
const BRAND = "Nhịp";

const GROUND = "#0d0f14";
const PANEL = "#161a22";
const INK = "#f6f2ea";
const MUTED = "#8d95a3";
const PAPER = "#f6f2ea";
const PAPER_INK = "#15181f";
const PAPER_MUTED = "#6b7180";
const HANG_UP = "#e5484d";
const TRANSITION_FRAMES = 14;
const BARS = 48; // waveform bars, newest on the right
const BAR_STEP = 2; // frames of audio between two bars

// GSAP's eases as small functions, so the motion reads like the HyperFrames entries.
type Ease = (t: number) => number;
const linear: Ease = (t) => t;
const power2Out: Ease = (t) => 1 - (1 - t) ** 3;
const power3Out: Ease = (t) => 1 - (1 - t) ** 4;
const expoIn: Ease = (p) => 2 ** (10 * (p - 1)) * p + p ** 6 * (1 - p); // GSAP 3.15 Expo
const expoOut: Ease = (t) => 1 - expoIn(1 - t);
const sineInOut: Ease = (t) => -(Math.cos(Math.PI * t) - 1) / 2;

const nfc = (s: string) => String(s).normalize("NFC"); // decomposed marks split apart and miss the font subset
const graphemes = (s: string, l: Lang) => [...new Intl.Segmenter(l, { granularity: "grapheme" }).segment(nfc(s))].map((g) => g.segment);
/** Progress (0..1, eased) of a tween that runs from `start` for `dur` seconds, at time `t`. */
const pr = (t: number, start: number, dur: number, ease: Ease) =>
  ease(interpolate(t, [start, start + dur], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }));
/** Value of that tween between `from` and `to`. */
const tw = (t: number, start: number, dur: number, from: number, to: number, ease: Ease) => from + (to - from) * pr(t, start, dur, ease);
/** Composition time (s) at which CAPTIONS word `i` starts. */
const wordAt = (l: Lang, i: number) => VO_DELAY_S + CAPTIONS[l][i].startMs / 1000;

type SceneProps = { l: Lang; accent: string; from: number };
/** Composition time in seconds inside a scene (a TransitionSeries.Sequence counts frames from its own start). */
const useTime = (from: number) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return (frame + from) / fps;
};

const Ground = ({ accent, x, y, t }: { accent: string; x: number; y: number; t: number }) => (
  <AbsoluteFill style={{ background: GROUND, overflow: "hidden" }}>
    <div
      style={{
        position: "absolute", width: 1500, height: 1500, left: x - 750, top: y - 750, borderRadius: "50%",
        background: `radial-gradient(circle, color-mix(in srgb, ${accent} 20%, transparent) 0%, transparent 62%)`,
        transform: `translate(${-80 * sineInOut(Math.min(1, t / 9))}px, 0px)`,
      }}
    />
  </AbsoluteFill>
);

// The notes document. Scene 1 shows it empty (skeleton rows); scene 2 writes the points and the owners.
const NotesDoc = ({ l, accent, t, written }: { l: Lang; accent: string; t: number; written: boolean }) => {
  const copy = COPY[l];
  return (
    <div style={{ position: "absolute", left: 1000, top: 190, width: 720, height: 520, borderRadius: 28, background: PAPER, color: PAPER_INK, padding: "44px 48px", boxSizing: "border-box" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 12, fontSize: 22, fontWeight: 600, color: PAPER_MUTED, lineHeight: 1.4 }}>
        <i style={{ width: 12, height: 12, borderRadius: "50%", background: accent }} />
        <span>{nfc(BRAND)}</span>
      </div>
      <div style={{ marginTop: 14, fontSize: 46, fontWeight: 800, letterSpacing: "-0.02em", lineHeight: 1.3 }}>{nfc(copy.docTitle)}</div>
      <div style={{ marginTop: 4, fontSize: 24, fontWeight: 400, color: PAPER_MUTED, lineHeight: 1.4 }}>{nfc(copy.docMeta)}</div>
      <div style={{ height: 2, background: "rgba(21, 24, 31, 0.1)", margin: "26px 0 22px" }} />
      <div style={{ fontSize: 20, fontWeight: 800, letterSpacing: "0.12em", textTransform: "uppercase", color: PAPER_MUTED, lineHeight: 1.5 }}>{nfc(copy.section)}</div>
      {copy.items.map((item, i) => {
        const start = wordAt(l, copy.cue.write) + i * 0.45;
        const letters = graphemes(item, l);
        // Written letter by letter over 0.5 s, from the moment the voice says "ghi lại" / "writes down".
        const shown = written ? Math.floor(pr(t, start, 0.5, linear) * letters.length) : 0;
        const typing = shown > 0 && shown < letters.length;
        const chip = written ? pr(t, wordAt(l, copy.cue.assign) + i * 0.1, 0.35, expoOut) : 0;
        return (
          <div key={i} style={{ display: "flex", alignItems: "center", height: 68, gap: 18 }}>
            <i style={{ flex: "none", width: 26, height: 26, borderRadius: 8, border: "3px solid rgba(21, 24, 31, 0.22)", boxSizing: "border-box" }} />
            <div style={{ position: "relative", flex: 1, fontSize: 28, fontWeight: 600, lineHeight: 1.4, whiteSpace: "nowrap" }}>
              {shown === 0 ? (
                <i style={{ display: "block", height: 14, width: [300, 250, 210][i], borderRadius: 7, background: "rgba(21, 24, 31, 0.1)" }} />
              ) : (
                <span>
                  {letters.slice(0, shown).join("")}
                  {typing ? <i style={{ display: "inline-block", width: 3, height: "1.1em", marginLeft: 2, verticalAlign: "-0.2em", background: accent }} /> : null}
                </span>
              )}
            </div>
            <div
              style={{
                flex: "none", display: "flex", alignItems: "center", gap: 10, height: 44, padding: "0 16px 0 6px", borderRadius: 22,
                background: `color-mix(in srgb, ${accent} 22%, ${PAPER})`, fontSize: 22, fontWeight: 600, lineHeight: 1.4,
                opacity: chip, transform: `scale(${0.7 + 0.3 * chip})`, transformOrigin: "100% 50%",
              }}
            >
              <i style={{ width: 32, height: 32, borderRadius: "50%", background: accent, color: PAPER_INK, fontStyle: "normal", fontSize: 17, fontWeight: 800, display: "flex", alignItems: "center", justifyContent: "center" }}>
                {graphemes(PEOPLE[OWNERS[i]], l)[0]}
              </i>
              <span>{nfc(PEOPLE[OWNERS[i]])}</span>
            </div>
          </div>
        );
      })}
    </div>
  );
};

// Scene 1: the meeting ends ("Họp xong" / "Every meeting ends"), then the notes document rises in.
const SceneMeeting = ({ l, accent, from }: SceneProps) => {
  const t = useTime(from);
  const { fps, durationInFrames } = useVideoConfig(); // inside a TransitionSeries.Sequence: this scene's length
  const copy = COPY[l];
  const endAt = wordAt(l, copy.cue.end);
  // The card's content leaves just before the fade, so its text never crosses the next scene's text.
  const exitAt = (from + durationInFrames - TRANSITION_FRAMES) / fps - 0.1;
  const content = 1 - pr(t, exitAt, 0.25, power2Out);
  const ended = pr(t, endAt, 0.3, power2Out);
  const press = t < endAt ? 1 : tw(t, endAt, 0.35, 0.9, 1, power3Out);
  const docAt = wordAt(l, copy.cue.doc);
  return (
    <AbsoluteFill>
      <Ground accent={accent} x={560} y={420} t={t} />
      <div
        style={{
          position: "absolute", left: 200, top: 190, width: 720, height: 520, borderRadius: 28, background: PANEL, padding: "40px 44px", boxSizing: "border-box",
          opacity: tw(t, 0, 0.45, 0, 1, power2Out), transform: `translateY(${tw(t, 0, 0.6, 30, 0, expoOut)}px)`,
        }}
      >
        <div style={{ opacity: content }}>
        <div style={{ position: "relative", height: 44, fontSize: 30, fontWeight: 600, lineHeight: 1.4 }}>
          <span style={{ position: "absolute", left: 0, opacity: 1 - ended }}>{nfc(copy.meeting)}</span>
          <span style={{ position: "absolute", right: 0, opacity: 1 - ended, color: MUTED, fontVariantNumeric: "tabular-nums" }}>32:14</span>
          <span style={{ position: "absolute", left: 0, opacity: ended, color: INK }}>{nfc(copy.ended)}</span>
        </div>
        <div style={{ display: "flex", justifyContent: "center", gap: 56, marginTop: 64, opacity: 1 - 0.55 * ended }}>
          {PEOPLE.map((name, i) => (
            <div key={i} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 16 }}>
              <div
                style={{
                  width: 128, height: 128, borderRadius: "50%", background: ["#2b3342", "#33302b", "#2a3a36"][i], color: INK,
                  display: "flex", alignItems: "center", justifyContent: "center", fontSize: 54, fontWeight: 800, lineHeight: 1,
                  boxShadow: i === 0 ? `0 0 0 ${6 * (1 - ended)}px ${accent}` : "none",
                }}
              >
                {graphemes(name, l)[0]}
              </div>
              <span style={{ fontSize: 26, fontWeight: 600, lineHeight: 1.4, color: INK }}>{nfc(name)}</span>
            </div>
          ))}
        </div>
        <div style={{ display: "flex", justifyContent: "center", marginTop: 52 }}>
          <div
            style={{
              display: "flex", alignItems: "center", height: 64, padding: "0 36px", borderRadius: 32, background: HANG_UP, color: "#fff",
              fontSize: 26, fontWeight: 800, lineHeight: 1.4, transform: `scale(${press})`, opacity: 1 - 0.6 * ended,
            }}
          >
            {nfc(copy.hangUp)}
          </div>
        </div>
        </div>
      </div>
      <div style={{ position: "absolute", inset: 0, opacity: pr(t, docAt, 0.3, power2Out), transform: `translateY(${tw(t, docAt, 0.7, 90, 0, expoOut)}px)` }}>
        <NotesDoc l={l} accent={accent} t={t} written={false} />
      </div>
    </AbsoluteFill>
  );
};

/** Loudness (0..1) of the voice at one frame of the audio, from visualizeAudio's spectrum. */
const loudness = (audio: MediaUtilsAudioData | null, frame: number, fps: number) => {
  if (!audio || frame < 0 || frame / fps >= audio.durationInSeconds) return 0;
  const spectrum = visualizeAudio({ fps, frame, audioData: audio, numberOfSamples: 32 });
  const low = spectrum.slice(0, 12);
  const mean = low.reduce((a, b) => a + b, 0) / low.length;
  return Math.min(1, Math.sqrt(mean) * 1.6);
};

// Scene 2: Nhịp listens. The waveform is the voice-over itself; the points are written as the voice says so.
const SceneListen = ({ l, accent, from, audio }: SceneProps & { audio: MediaUtilsAudioData | null }) => {
  const t = useTime(from);
  const { fps } = useVideoConfig();
  const copy = COPY[l];
  const audioFrame = Math.round((t - VO_DELAY_S) * fps);
  const level = loudness(audio, audioFrame, fps);
  const seconds = Math.max(0, Math.floor(t - VO_DELAY_S));
  return (
    <AbsoluteFill>
      <Ground accent={accent} x={560} y={460} t={t} />
      <div style={{ position: "absolute", left: 200, top: 190, width: 720, height: 520, borderRadius: 28, background: PANEL, padding: "40px 44px", boxSizing: "border-box" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 16, height: 44, fontSize: 30, fontWeight: 600, lineHeight: 1.4 }}>
          <i style={{ width: 18, height: 18, borderRadius: "50%", background: accent, boxShadow: `0 0 0 ${Math.round(10 * level)}px color-mix(in srgb, ${accent} 30%, transparent)` }} />
          <span style={{ flex: 1 }}>{nfc(copy.listening)}</span>
          <span style={{ color: MUTED, fontVariantNumeric: "tabular-nums" }}>{`00:${String(seconds).padStart(2, "0")}`}</span>
        </div>
        {/* Each bar is the loudness of the voice-over BAR_STEP frames before the one to its right. */}
        <div style={{ position: "relative", height: 260, marginTop: 36, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          {new Array(BARS).fill(0).map((_, k) => {
            const age = BARS - 1 - k;
            const v = loudness(audio, audioFrame - age * BAR_STEP, fps);
            return (
              <span
                key={k}
                style={{
                  width: 7, height: Math.max(7, Math.round(v * 230)), borderRadius: 4, background: accent,
                  opacity: v === 0 ? 0.18 : interpolate(age, [0, BARS - 1], [1, 0.35]),
                }}
              />
            );
          })}
          <i style={{ position: "absolute", right: -14, top: 20, bottom: 20, width: 3, borderRadius: 2, background: INK, opacity: 0.5 }} />
        </div>
        <div style={{ marginTop: 36, fontSize: 24, fontWeight: 400, color: MUTED, lineHeight: 1.4 }}>{nfc(copy.speakers)}</div>
      </div>
      <NotesDoc l={l} accent={accent} t={t} written />
    </AbsoluteFill>
  );
};

// Scene 3: the call to action. Each headline word rises out of its mask as the voice says it.
const SceneCta = ({ l, accent, from }: SceneProps) => {
  const t = useTime(from);
  const copy = COPY[l];
  const words = nfc(copy.cta).split(" ");
  const lastAt = wordAt(l, copy.cue.cta + words.length - 1);
  return (
    <AbsoluteFill>
      <Ground accent={accent} x={960} y={420} t={t} />
      <div style={{ position: "absolute", left: 96, right: 96, top: 170, display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 18, fontSize: 52, fontWeight: 800, letterSpacing: "-0.01em", lineHeight: 1.3 }}>
          <i style={{ width: 24, height: 24, borderRadius: "50%", background: accent }} />
          <span>{nfc(BRAND)}</span>
        </div>
        {/* Word masks leave 0.32em above the caps (stacked marks) and 0.18em below the baseline; hidden words start at 155%. */}
        <div style={{ display: "flex", gap: "0.24em", marginTop: 34, fontSize: 132, fontWeight: 800, letterSpacing: "-0.03em", lineHeight: 1.05 }}>
          {words.map((w, i) => (
            <span key={i} style={{ display: "block", overflow: "hidden", padding: "0.32em 0.06em 0.18em", margin: "-0.32em -0.06em -0.18em" }}>
              <span style={{ display: "block", whiteSpace: "pre", transform: `translateY(${tw(t, wordAt(l, copy.cue.cta + i), 0.6, 155, 0, expoOut)}%)` }}>{w}</span>
            </span>
          ))}
        </div>
        <div style={{ marginTop: 36, fontSize: 40, fontWeight: 400, color: "#c9cdd5", lineHeight: 1.4, opacity: pr(t, lastAt + 0.3, 0.5, power2Out), transform: `translateY(${tw(t, lastAt + 0.3, 0.6, 24, 0, expoOut)}px)` }}>
          {nfc(copy.ctaSub)}
        </div>
        <div
          style={{
            marginTop: 44, display: "flex", alignItems: "center", height: 84, padding: "0 48px", borderRadius: 42, background: accent, color: PAPER_INK,
            fontSize: 34, fontWeight: 800, lineHeight: 1.3, opacity: pr(t, lastAt + 0.5, 0.4, power2Out), transform: `scale(${tw(t, lastAt + 0.5, 0.6, 0.8, 1, expoOut)})`,
          }}
        >
          {nfc(copy.button)}
        </div>
      </div>
    </AbsoluteFill>
  );
};

// TikTok-style caption pages at the bottom: spoken words in ink, the current word in the accent colour.
const Captions = ({ l, accent }: { l: Lang; accent: string }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const ms = (frame / fps - VO_DELAY_S) * 1000;
  // Pages break where CAPTIONS says pageBreakAfter; the long window keeps a phrase on one page.
  const { pages } = useMemo(() => createTikTokStyleCaptions({ captions: CAPTIONS[l], combineTokensWithinMilliseconds: 10000 }), [l]);
  const last = pages[pages.length - 1];
  const page = pages.find((p) => ms >= p.startMs && ms < p.startMs + p.durationMs) ?? (ms >= last.startMs && ms < last.startMs + last.durationMs + 400 ? last : null);
  if (!page) return null;
  const s = ms / 1000;
  const enter = pr(s, page.startMs / 1000, 0.18, power2Out);
  const leave = page === last ? pr(s, (last.startMs + last.durationMs + 100) / 1000, 0.3, power2Out) : 0;
  return (
    <div style={{ position: "absolute", left: 160, right: 160, bottom: 72, display: "flex", justifyContent: "center" }}>
      <div
        lang={l}
        style={{
          padding: "14px 34px", borderRadius: 22, background: "rgba(10, 12, 16, 0.78)", fontSize: 50, fontWeight: 800, letterSpacing: "-0.01em",
          lineHeight: 1.3, textAlign: "center", textWrap: "balance", opacity: enter * (1 - leave), transform: `translateY(${(1 - enter) * 14}px)`,
        }}
      >
        {page.tokens.map((tok, i) => {
          const color = ms >= tok.toMs ? INK : ms >= tok.fromMs ? accent : "rgba(246, 242, 234, 0.42)";
          return (
            <span key={i} style={{ whiteSpace: "pre", color }}>
              {nfc(tok.text)}
            </span>
          );
        })}
      </div>
    </div>
  );
};

export const VoiceoverExplainer = ({ lang = "vi", accent = "#ff8a3d", showCaptions = true }: Props) => {
  const { fps, durationInFrames } = useVideoConfig();
  const l: Lang = lang === "en" ? "en" : "vi";
  const copy = COPY[l];
  const src = voice(l);
  // Decoded voice-over for the waveform. useAudioData holds the render until the file is decoded.
  const audio = useAudioData(src);
  // Scene starts in frames: each transition is centred on its cut. A TransitionSeries overlaps the two
  // scenes for the length of the transition, so scene n lasts until the end of the transition that follows it.
  const half = Math.floor(TRANSITION_FRAMES / 2);
  const s2 = Math.round(copy.cuts[0] * fps) - half;
  const s3 = Math.round(copy.cuts[1] * fps) - half;
  const timing = linearTiming({ durationInFrames: TRANSITION_FRAMES, easing: Easing.inOut(Easing.cubic) });
  return (
    <AbsoluteFill lang={l} style={{ background: GROUND, color: INK, fontFamily, overflow: "hidden" }}>
      <Sequence from={Math.round(VO_DELAY_S * fps)} layout="none">
        <Html5Audio src={src} />
      </Sequence>
      <TransitionSeries>
        <TransitionSeries.Sequence durationInFrames={s2 + TRANSITION_FRAMES}>
          <SceneMeeting l={l} accent={accent} from={0} />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition presentation={fade()} timing={timing} />
        <TransitionSeries.Sequence durationInFrames={s3 - s2 + TRANSITION_FRAMES}>
          <SceneListen l={l} accent={accent} from={s2} audio={audio} />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition presentation={wipe({ direction: "from-left" })} timing={timing} />
        {/* The last scene runs to the end, so a longer Sequence holds the call to action longer. */}
        <TransitionSeries.Sequence durationInFrames={Math.max(1, durationInFrames - s3)}>
          <SceneCta l={l} accent={accent} from={s3} />
        </TransitionSeries.Sequence>
      </TransitionSeries>
      <div style={{ position: "absolute", top: 60, right: 96, fontSize: 22, fontWeight: 400, color: MUTED, lineHeight: 1.4 }}>{nfc(copy.note)}</div>
      {showCaptions ? <Captions l={l} accent={accent} /> : null}
    </AbsoluteFill>
  );
};
