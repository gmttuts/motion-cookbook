// Vertical karaoke captions, Remotion version of the "captions-karaoke-vertical" brief (same layout, copy,
// word timings and audio as the HyperFrames entry).
// One file, one exported component: this is also the Remotion Element that `npx remotion elements use` installs.
import { loadFont } from "@remotion/google-fonts/BeVietnamPro";
import { Fragment } from "react";
import { AbsoluteFill, Html5Audio, interpolate, interpolateColors, staticFile, useCurrentFrame, useVideoConfig } from "remotion";

// Be Vietnam Pro (OFL-1.1) from Google Fonts. The "vietnamese" subset is required: with "latin" alone,
// accented letters fall back to another font without any warning.
const { fontFamily } = loadFont("normal", { weights: ["400", "800"], subsets: ["latin", "vietnamese"] });

// Script words with Whisper word timings [text, start, end] in seconds. The text is the script, not what
// Whisper heard (it heard "ma" six times and "bấm" for "Ứng"); script words were matched to Whisper words
// with difflib on tone-stripped keys, and a split like "25 tháng 12" -> "25/12," takes the span's whole time.
// Times count from the start of the voice-over, which starts with the Sequence.
type Word = [text: string, start: number, end: number];
const WORDS: Word[] = [
  ["Xin", 0.24, 0.3], ["chào!", 0.3, 1.01], ["Đây", 1.01, 1.13], ["là", 1.13, 1.19], ["phép", 1.19, 1.37],
  ["thử", 1.37, 1.55], ["giọng", 1.55, 1.91], ["đọc", 1.91, 2.06], ["tiếng", 2.06, 2.34], ["Việt.", 2.34, 3.03],
  ["Sáu", 3.03, 3.16], ["thanh:", 3.16, 3.62], ["ma,", 3.62, 3.99], ["mà,", 3.99, 4.34], ["má,", 4.34, 4.7],
  ["mả,", 4.7, 5.24], ["mã,", 5.24, 5.52], ["mạ.", 5.52, 5.82], ["Ứng", 5.82, 6.1], ["dụng", 6.1, 6.37],
  ["AI", 6.37, 6.45], ["mới", 6.45, 6.71], ["ra", 6.71, 6.81], ["mắt", 6.81, 7.02], ["ngày", 7.02, 7.31],
  ["25/12,", 7.31, 8.66], ["giá", 8.66, 8.87], ["chỉ", 8.87, 9.38], ["199.000", 9.38, 10.65], ["đồng.", 10.65, 11.24],
];
// Caption groups: first word, last word, and when the group is on screen (start, duration in seconds).
// Each group opens 0.12 s before its first word (the first one at 0.1 s) and closes when the next one opens.
// The last group's duration is ignored: it holds to the end of the Sequence.
type Group = { first: number; last: number; start: number; dur: number };
const GROUPS: Group[] = [
  { first: 0, last: 1, start: 0.1, dur: 0.79 },
  { first: 2, last: 9, start: 0.89, dur: 2.02 },
  { first: 10, last: 17, start: 2.91, dur: 2.79 },
  { first: 18, last: 25, start: 5.7, dur: 2.84 },
  { first: 26, last: 29, start: 8.54, dur: 2.96 },
];
// Voice envelope, 52 bars over 0-11.44 s (RMS per window, normalised), baked from the WAV.
const WAVE = [0.28, 0.82, 0.59, 0.26, 0.08, 1, 0.67, 0.72, 0.81, 0.62, 0.75, 0.86, 0.48, 0.28, 0.67, 0.71, 0.79, 0.52, 0.75, 0.65, 0.58, 0.79, 0.11, 0.11, 0.99, 0.59,
  0.76, 0.7, 0.73, 0.92, 0.69, 0.79, 0.85, 0.75, 0.7, 0.62, 0.75, 0.67, 0.65, 0.8, 0.68, 0.1, 0.45, 0.76, 0.94, 0.63, 0.81, 0.77, 0.85, 0.87, 0.75, 0.28];
const AUDIO_S = 11.44; // length of the voice-over

// Copy per language. The Vietnamese karaoke line is the same in both; English adds a translation per group.
const BRAND = "Nhịp";
const COPY = {
  vi: { note: "Giọng đọc tổng hợp · nội dung mẫu", en: null },
  en: {
    note: "Synthetic voice · sample content",
    // Second subtitle line under each Vietnamese caption group, same order as GROUPS.
    en: ["Hello!", "This is a Vietnamese voice test.", "Six tones on one syllable.", "A new AI app launches on December 25,", "for just 199,000 dong."],
  },
};

const GROUND = "#0c0e13";
const INK = "#f4f1ea";
const MUTED = "#8d95a3";
const DIM = "rgba(244, 241, 234, 0.4)"; // upcoming words
const BAR = "rgba(244, 241, 234, 0.16)"; // waveform bars the voice has not reached

type Props = { lang?: "vi" | "en"; accent?: string };

// GSAP's eases, so the motion matches the HyperFrames entry.
type Ease = (t: number) => number;
const linear: Ease = (t) => t;
const power1Out: Ease = (t) => 1 - (1 - t) ** 2;
const power2In: Ease = (t) => t ** 3;
const expoIn: Ease = (p) => 2 ** (10 * (p - 1)) * p + p ** 6 * (1 - p); // GSAP 3.15 Expo
const expoOut: Ease = (t) => 1 - expoIn(1 - t);
const sineInOut: Ease = (t) => -(Math.cos(Math.PI * t) - 1) / 2;

export const CaptionsKaraokeVertical = ({ lang = "vi", accent = "#ffb23f" }: Props) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const t = frame / fps;
  const end = durationInFrames / fps; // 11.5 s in the demo
  /** Progress (0..1, eased) of a tween that runs from `start` for `dur` seconds. */
  const pr = (start: number, dur: number, ease: Ease) =>
    ease(interpolate(t, [start, start + dur], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }));
  /** Value of a tween that runs from `start` for `dur` seconds. */
  const tw = (start: number, dur: number, from: number, to: number, ease: Ease) => from + (to - from) * pr(start, dur, ease);

  const l = lang === "en" ? "en" : "vi";
  const copy = COPY[l];
  const nfc = (s: string) => String(s).normalize("NFC"); // decomposed marks split apart and miss the font subset

  // Karaoke: an upcoming word is dim, takes the accent over 0.08 s when spoken, then settles to ink over 0.2 s.
  const wordColor = ([, start, stop]: Word) => {
    const lit = (at: number) => interpolateColors(at, [start, start + 0.08], [DIM, accent]);
    if (t < stop) return lit(t);
    // The settle starts from whatever colour the word had when it ended (a very short word may not be fully lit).
    return interpolateColors(pr(stop, 0.2, power1Out), [0, 1], [lit(stop), INK]);
  };

  return (
    <AbsoluteFill lang={l} style={{ background: GROUND, color: INK, fontFamily, overflow: "hidden" }}>
      {/* Voice-over: VieNeu-TTS v3 Turbo (Apache-2.0), preset voice "Mai Anh", synthetic. Starts at 0. */}
      <Html5Audio src={staticFile("captions-karaoke-vertical-remotion/vo.wav")} />

      {/* One soft accent glow behind the waveform, drifting down over the whole Sequence. Replace with footage in real use. */}
      <div
        style={{
          position: "absolute", width: 1500, height: 1500, left: -210, top: -180, borderRadius: "50%",
          background: `radial-gradient(circle, color-mix(in srgb, ${accent} 22%, transparent) 0%, transparent 60%)`,
          transform: `translate(0px, ${tw(0, end, 0, 120, sineInOut)}px)`,
        }}
      />

      {/* Everything readable sits inside the band that TikTok, Reels and Shorts all leave free:
          y 288-1248, x 120-888 above y 840 and x 120-780 below it. So the layout is left-aligned on x = 120
          and the captions are 660 px wide. */}
      <div style={{ position: "absolute", left: 120, width: 660, top: 300 }}>
        <div style={{ display: "inline-flex", alignItems: "center", gap: 16, fontSize: 46, fontWeight: 800, letterSpacing: "-0.01em", lineHeight: 1.3 }}>
          <i style={{ width: 18, height: 18, borderRadius: "50%", background: accent }} />
          <span>{nfc(BRAND)}</span>
        </div>
        <div style={{ marginTop: 14, fontSize: 28, fontWeight: 400, lineHeight: 1.4, color: MUTED }}>{nfc(copy.note)}</div>
      </div>

      {/* Voice-note waveform: each bar takes the accent over 0.12 s as the voice reaches it. */}
      <div style={{ position: "absolute", left: 120, width: 840, top: 470, height: 200, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        {WAVE.map((v, i) => (
          <span
            key={i}
            style={{
              width: 8, borderRadius: 4, height: Math.round(Math.max(0.08, v) * 220),
              background: interpolateColors(pr((i * AUDIO_S) / WAVE.length, 0.12, linear), [0, 1], [BAR, accent]),
            }}
          />
        ))}
      </div>

      {/* Captions: every group is anchored at the same bottom line (y = 1200, so the 36 px entrance stays above 1248). */}
      <div style={{ position: "absolute", left: 120, width: 660, top: 720, height: 480 }}>
        {GROUPS.map((g, gi) => {
          const isLast = gi === GROUPS.length - 1;
          const close = isLast ? end : g.start + g.dur;
          // On screen from its start; the hard kill 0.02 s before the next group opens leaves no stale group.
          if (t < g.start || t >= (isLast ? close : close - 0.02)) return null;
          // Rises in on a long ease-out, then (all but the last) leaves quickly just before it closes.
          const leaving = !isLast && t >= close - 0.2;
          const opacity = leaving ? tw(close - 0.2, 0.18, 1, 0, power2In) : tw(g.start, 0.45, 0, 1, expoOut);
          const y = leaving ? tw(close - 0.2, 0.18, 0, -18, power2In) : tw(g.start, 0.45, 36, 0, expoOut);
          const words = WORDS.slice(g.first, g.last + 1);
          return (
            <div key={gi} style={{ position: "absolute", left: 0, right: 0, bottom: 0 }}>
              <span style={{ display: "block", opacity, transform: `translate(0px, ${y}px)` }}>
                {/* Line height 1.3 so stacked marks (Ứ, Ễ) never touch the line above. */}
                <span lang="vi" style={{ display: "block", fontSize: 80, fontWeight: 800, lineHeight: 1.3, letterSpacing: "-0.015em", textWrap: "balance" }}>
                  {words.map((w, i) => (
                    <Fragment key={i}>
                      {i > 0 ? " " : null}
                      <span style={{ color: wordColor(w) }}>{nfc(w[0])}</span>
                    </Fragment>
                  ))}
                </span>
                {copy.en ? (
                  <span style={{ display: "block", marginTop: 24, fontSize: 36, fontWeight: 400, lineHeight: 1.4, color: "#c9cdd5", textWrap: "balance" }}>
                    {nfc(copy.en[gi])}
                  </span>
                ) : null}
              </span>
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};
