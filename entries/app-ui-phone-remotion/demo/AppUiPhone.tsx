// Phone app demo, Remotion version of the "app-ui-phone" brief (same layout, copy and timing as the HyperFrames entry).
// One file, one exported component: this is also the Remotion Element that `npx remotion elements use` installs.
import { loadFont } from "@remotion/google-fonts/BeVietnamPro";
import { AbsoluteFill, interpolate, interpolateColors, useCurrentFrame, useVideoConfig } from "remotion";

// Be Vietnam Pro (OFL-1.1) from Google Fonts. The "vietnamese" subset is required: with "latin" alone,
// accented letters fall back to another font without any warning.
const { fontFamily } = loadFont("normal", { weights: ["400", "600", "800"], subsets: ["latin", "vietnamese"] });

// Copy per language. Accent and headline come from props; an empty headline uses the language's own.
// A "\n" in a headline marks the preferred line break; otherwise text-wrap: balance decides.
const COPY = {
  vi: {
    eyebrow: "Ghi chú giọng nói",
    headline: "Nói xong\nlà có chữ.",
    sub: "Nhịp nghe bạn nói rồi chép lại thành văn bản tiếng Việt đủ dấu, rõ ràng.",
    title: "Ghi chú mới", idle: "Sẵn sàng", rec: "Đang ghi âm", done: "Đã ghi xong",
    busy: "Đang chép lời…", ready: "Bản chép lời",
    transcript: "Ý tưởng số tới: phỏng vấn ba người dùng ở Đà Nẵng về thói quen ghi chú.",
  },
  en: {
    eyebrow: "Voice notes",
    headline: "Say it.\nRead it back.",
    sub: "Nhịp listens, then writes it down as clean, punctuated text.",
    title: "New note", idle: "Ready", rec: "Recording", done: "Recorded",
    busy: "Transcribing…", ready: "Transcript",
    transcript: "Next issue idea: interview three users in Da Nang about their note-taking habits.",
  },
};

// Timings in seconds: record tapped, stop tapped, typing starts, typing done.
const T = { rec: 0.9, stop: 2.8, type: 3.1, typed: 4.8 };
const REC_DUR = T.stop - T.rec;

const GROUND = "#0d0f14";
const INK = "#f6f2ea";
const MUTED = "#a3a9b4";
const SCREEN = "#f6f4ef";
const CARD = "#ffffff";
const UI_INK = "#16181d";
const UI_MUTED = "#5d626c";
const UI_FAINT = "#d9dbe0";
const WAVE_DONE = "#c3c7ce";

// Waveform: bars scroll left one step every 1/15 s. Each step's level comes from a seeded hash, so every frame
// is a pure function of time (no Math.random).
const N_BARS = 30;
const STEP_HZ = 15;
const IDLE = 0.06;
const hash = (k: number) => {
  const x = Math.sin(k * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};
const level = (k: number) => {
  if (k < 0) return IDLE;
  if (k % 19 >= 16) return 0.08 + 0.06 * hash(k + 7); // short pause between phrases
  const env = 0.62 + 0.38 * Math.sin(k * 0.41 + 0.6);
  return Math.min(1, 0.14 + 0.86 * env * (0.3 + 0.7 * hash(k)));
};

type Props = { lang?: "vi" | "en"; accent?: string; headline?: string };

// GSAP's eases, so the motion matches the HyperFrames entry.
type Ease = (t: number) => number;
const linear: Ease = (t) => t;
const sineOut: Ease = (t) => Math.sin((t * Math.PI) / 2);
const power2Out: Ease = (t) => 1 - (1 - t) ** 3;
const power3Out: Ease = (t) => 1 - (1 - t) ** 4;
// GSAP 3.15 expo: easeIn(p) = 2^(10(p-1))·p + p^6·(1-p), so expo.out lands exactly on 1 (not 1 - 2^-10t).
const expoIn: Ease = (p) => 2 ** (10 * (p - 1)) * p + p ** 6 * (1 - p);
const expoOut: Ease = (t) => 1 - expoIn(1 - t);

export const AppUiPhone = ({ lang = "vi", accent = "#ff8a3d", headline = "" }: Props) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  /** Progress (0..1, eased) of a tween that runs from `start` for `dur` seconds. */
  const pr = (start: number, dur: number, ease: Ease) =>
    ease(interpolate(t, [start, start + dur], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }));
  /** Value of a tween that runs from `start` for `dur` seconds. */
  const tw = (start: number, dur: number, from: number, to: number, ease: Ease) => from + (to - from) * pr(start, dur, ease);
  /** Linear progress the way GSAP computes it (duration rounded to 7 places, value to 6), so the waveform steps
   * and typed graphemes change on the same frames as the HyperFrames entry. */
  const gsapProgress = (start: number, dur: number) => {
    const d = Math.round(dur * 1e7) / 1e7;
    return Math.round(Math.min(1, Math.max(0, (t - start) / d)) * 1e6) / 1e6;
  };
  /** A tap: scale down to 0.9 in 0.1 s and back in 0.1 s. */
  const tap = (start: number) => {
    const local = t - start;
    if (local <= 0 || local >= 0.2) return 1;
    return 1 - 0.1 * power2Out(local < 0.1 ? local / 0.1 : 1 - (local - 0.1) / 0.1);
  };

  const l = lang === "en" ? "en" : "vi";
  const nfc = (s: string) => String(s).normalize("NFC"); // decomposed marks split apart and miss the font subset
  const copy = COPY[l];
  const head = nfc(headline && String(headline).trim() ? headline : copy.headline);

  // Headline by word (words never break inside); "\n" becomes a line break.
  let wordIndex = 0;
  const headTokens = head.split(/(\s+)/).filter((w) => w);

  // Transcript: words hold their graphemes, so typing reveals whole graphemes in place and lines never reflow.
  // Intl.Segmenter keeps a base letter and its marks together ("ữ", "ẵ"), whatever the normalisation form.
  const seg = new Intl.Segmenter(l, { granularity: "grapheme" });
  const trWords = nfc(copy.transcript).split(/(\s+)/).filter((w) => w).map((w) => (/^\s+$/.test(w) ? null : [...seg.segment(w)].map((s) => s.segment)));
  const glyphCount = trWords.reduce((n, w) => n + (w ? w.length : 0), 0);

  // Waveform and timer: progress through the recording.
  const recP = gsapProgress(T.rec, REC_DUR);
  const step = recP <= 0 ? -1 : Math.floor(recP * REC_DUR * STEP_HZ);
  // The demo condenses a 7 s note into the recording beat; the timer shows the note's own length.
  const secs = Math.min(7, Math.floor(recP * 7.999));
  const waveColor = interpolateColors(pr(T.stop + 0.05, 0.5, power2Out), [0, 1], [accent, WAVE_DONE]);

  // Typing progress: n graphemes shown, the caret on the last one while typing.
  const typeP = gsapProgress(T.type, T.typed - T.type);
  const shown = Math.round(typeP * glyphCount);
  const caretAt = typeP > 0 && typeP < 1 ? Math.max(0, shown - 1) : -1;
  let glyphIndex = 0;

  // Record and stop buttons, and the three state labels, swap on the taps.
  const btnScale = t < T.stop - 0.05 ? tap(T.rec - 0.2) : tap(T.stop - 0.05);
  const recBtn = t < T.stop + 0.05
    ? { s: tw(T.rec - 0.1, 0.25, 1, 0.5, power3Out), o: tw(T.rec - 0.1, 0.25, 1, 0, power3Out) }
    : { s: tw(T.stop + 0.05, 0.35, 0.5, 1, power3Out), o: tw(T.stop + 0.05, 0.35, 0, 1, power3Out) };
  const stopBtn = t < T.stop
    ? { s: tw(T.rec - 0.05, 0.3, 0.4, 1, power3Out), o: tw(T.rec - 0.05, 0.3, 0, 1, power3Out) }
    : { s: tw(T.stop, 0.25, 1, 0.4, power3Out), o: tw(T.stop, 0.25, 1, 0, power3Out) };
  const states = [
    { text: copy.idle, dot: UI_FAINT, o: tw(T.rec - 0.1, 0.2, 1, 0, linear) },
    { text: copy.rec, dot: accent, o: t < T.stop ? tw(T.rec - 0.05, 0.2, 0, 1, linear) : tw(T.stop, 0.2, 1, 0, linear) },
    { text: copy.done, dot: UI_FAINT, o: tw(T.stop + 0.05, 0.2, 0, 1, linear) },
  ];
  const labels = [
    { text: copy.busy, o: tw(T.typed + 0.1, 0.25, 1, 0, linear) },
    { text: copy.ready, o: tw(T.typed + 0.15, 0.25, 0, 1, linear) },
  ];
  const rise = (start: number, dur: number) => ({ transform: `translateY(${tw(start, dur, 24, 0, power3Out)}px)`, opacity: tw(start, dur, 0, 1, power3Out) });

  return (
    <AbsoluteFill lang={l} style={{ background: GROUND, color: INK, fontFamily, overflow: "hidden" }}>
      <div
        style={{
          position: "absolute", width: 1300, height: 1300, left: 810, top: -110, borderRadius: "50%",
          background: `radial-gradient(circle, color-mix(in srgb, ${accent} 26%, transparent) 0%, transparent 60%)`,
          opacity: tw(0, 1.4, 0, 1, sineOut),
        }}
      />

      {/* Left column: eyebrow, headline, one supporting line. */}
      <div style={{ position: "absolute", left: 192, top: 0, bottom: 0, width: 880, display: "flex", flexDirection: "column", justifyContent: "center" }}>
        <div style={{ fontSize: 30, fontWeight: 600, letterSpacing: "0.14em", textTransform: "uppercase", color: accent, lineHeight: 1.4, ...rise(0.15, 0.7) }}>
          {nfc(copy.eyebrow)}
        </div>
        {/* Room above the caps for stacked marks on a user headline (Ẩ, Ỗ, Ữ). */}
        <div
          style={{
            marginTop: 22, fontSize: 104, fontWeight: 800, lineHeight: 1.12, letterSpacing: "-0.03em", maxWidth: 860, paddingTop: "0.1em", textWrap: "balance",
          }}
        >
          {headTokens.map((w, i) => {
            if (w.includes("\n")) return <br key={i} />;
            if (/^\s+$/.test(w)) return <span key={i}>{w}</span>;
            const at = 0.3 + wordIndex++ * 0.07;
            return (
              <span
                key={i}
                style={{ display: "inline-block", whiteSpace: "pre", transform: `translateY(${tw(at, 0.9, 56, 0, expoOut)}px)`, opacity: tw(at, 0.9, 0, 1, expoOut) }}
              >
                {w}
              </span>
            );
          })}
        </div>
        <div style={{ marginTop: 36, fontSize: 36, fontWeight: 400, lineHeight: 1.5, color: MUTED, maxWidth: 720, textWrap: "pretty", ...rise(0.85, 0.8) }}>
          {nfc(copy.sub)}
        </div>
      </div>

      {/* The phone: a generic rounded device, no maker's details. It peeks in at the right edge on frame 0. */}
      <div
        style={{
          position: "absolute", left: 1250, top: 104, width: 420, height: 872, padding: 14, boxSizing: "border-box", borderRadius: 68,
          background: "linear-gradient(150deg, #2a2e37, #15171c 60%)",
          boxShadow: "0 40px 120px rgba(0, 0, 0, 0.55), inset 0 0 0 2px rgba(255, 255, 255, 0.07)",
          transform: `translateX(${tw(0, 1.3, 400, 0, expoOut)}px)`,
        }}
      >
        <div style={{ position: "relative", width: "100%", height: "100%", borderRadius: 54, background: SCREEN, color: UI_INK }}>
          <div style={{ position: "absolute", top: 18, left: "50%", width: 14, height: 14, marginLeft: -7, borderRadius: "50%", background: "#0b0c0f" }} />
          <div
            style={{
              position: "absolute", top: 14, left: 34, right: 34, height: 24, display: "flex", justifyContent: "space-between", alignItems: "center",
              fontSize: 17, fontWeight: 600, fontVariantNumeric: "tabular-nums",
            }}
          >
            <span>08:30</span>
            <span style={{ display: "flex", alignItems: "center" }}>
              <span style={{ display: "flex", gap: 3, alignItems: "flex-end", height: 13 }}>
                {[5, 8, 11, 13].map((h) => (
                  <span key={h} style={{ display: "block", width: 4, height: h, borderRadius: 1, background: UI_INK }} />
                ))}
              </span>
              <span style={{ display: "block", width: 26, height: 13, boxSizing: "border-box", borderRadius: 4, border: `2px solid ${UI_INK}`, padding: 1, marginLeft: 8 }}>
                <span style={{ display: "block", width: "70%", height: "100%", borderRadius: 1, background: UI_INK }} />
              </span>
            </span>
          </div>

          <div style={{ position: "absolute", top: 66, left: 22, right: 22 }}>
            <div style={{ padding: "6px 6px 0" }}>
              <div style={{ fontSize: 17, fontWeight: 600, color: UI_MUTED, display: "flex", alignItems: "center", gap: 8, lineHeight: 1.6 }}>
                <span style={{ width: 9, height: 9, borderRadius: "50%", background: accent, display: "block" }} />
                <span>Nhịp</span>
              </div>
              <div style={{ fontSize: 31, fontWeight: 800, letterSpacing: "-0.02em", lineHeight: 1.3, marginTop: 2 }}>{nfc(copy.title)}</div>
            </div>

            {/* Recorder card: state label, timer, live waveform. */}
            <div style={{ marginTop: 20, padding: "20px 22px 22px", background: CARD, borderRadius: 26, boxShadow: "0 6px 22px rgba(22, 24, 29, 0.06)" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 17, fontWeight: 600, lineHeight: 1.5 }}>
                <span style={{ display: "grid" }}>
                  {states.map((s, i) => (
                    <span key={i} style={{ gridArea: "1 / 1", display: "flex", alignItems: "center", gap: 9, whiteSpace: "nowrap", opacity: s.o }}>
                      <span style={{ width: 10, height: 10, borderRadius: "50%", display: "block", background: s.dot }} />
                      <span>{nfc(s.text)}</span>
                    </span>
                  ))}
                </span>
                <span style={{ fontVariantNumeric: "tabular-nums", color: UI_MUTED }}>{`00:${String(secs).padStart(2, "0")}`}</span>
              </div>
              <div style={{ marginTop: 16, height: 104, display: "flex", justifyContent: "space-between", alignItems: "center", color: waveColor }}>
                {Array.from({ length: N_BARS }, (_, i) => (
                  <span
                    key={i}
                    style={{
                      display: "block", width: 5, height: "100%", borderRadius: 3, background: "currentColor", transformOrigin: "50% 50%",
                      transform: `scaleY(${level(step - (N_BARS - 1 - i)).toFixed(4)})`,
                    }}
                  />
                ))}
              </div>
            </div>

            {/* Transcript card: rises after stop, then the text types out grapheme by grapheme. */}
            <div
              style={{
                marginTop: 16, padding: "20px 22px 24px", background: CARD, borderRadius: 26, boxShadow: "0 6px 22px rgba(22, 24, 29, 0.06)",
                transform: `translateY(${tw(T.stop + 0.1, 0.7, 28, 0, expoOut)}px)`, opacity: tw(T.stop + 0.1, 0.7, 0, 1, expoOut),
              }}
            >
              <div style={{ display: "grid", fontSize: 17, fontWeight: 600, color: UI_MUTED, lineHeight: 1.5 }}>
                {labels.map((s, i) => (
                  <span key={i} style={{ gridArea: "1 / 1", whiteSpace: "nowrap", opacity: s.o }}>{nfc(s.text)}</span>
                ))}
              </div>
              {/* line-height leaves room for stacked marks and the dot below. */}
              <div style={{ marginTop: 10, fontSize: 27, fontWeight: 400, lineHeight: 1.55, minHeight: "6.2em" }}>
                {trWords.map((w, i) =>
                  w === null ? (
                    " "
                  ) : (
                    <span key={i} style={{ whiteSpace: "nowrap" }}>
                      {w.map((g, j) => {
                        const k = glyphIndex++;
                        return (
                          <span key={j} style={{ position: "relative", opacity: k < shown ? 1 : 0 }}>
                            {g}
                            {k === caretAt ? (
                              <span style={{ position: "absolute", right: -2, top: "0.12em", bottom: "0.02em", width: 2, borderRadius: 1, background: accent }} />
                            ) : null}
                          </span>
                        );
                      })}
                    </span>
                  ),
                )}
              </div>
            </div>
          </div>

          <div
            style={{
              position: "absolute", left: "50%", bottom: 40, width: 84, height: 84, marginLeft: -42, boxSizing: "border-box", borderRadius: "50%",
              border: `4px solid ${UI_FAINT}`, display: "grid", placeItems: "center", transform: `scale(${btnScale})`,
            }}
          >
            <span style={{ gridArea: "1 / 1", display: "block", background: accent, width: 60, height: 60, borderRadius: "50%", transform: `scale(${recBtn.s})`, opacity: recBtn.o }} />
            <span style={{ gridArea: "1 / 1", display: "block", background: accent, width: 30, height: 30, borderRadius: 8, transform: `scale(${stopBtn.s})`, opacity: stopBtn.o }} />
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};
