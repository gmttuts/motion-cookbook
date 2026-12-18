// How it works: three steps, Remotion version of the "how-it-works-steps" brief (same layout, copy and timing as the HyperFrames entry).
// One file, one exported component: this is also the Remotion Element that `npx remotion elements use` installs.
import { loadFont } from "@remotion/google-fonts/BeVietnamPro";
import type { CSSProperties } from "react";
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";

// Be Vietnam Pro (OFL-1.1) from Google Fonts. The "vietnamese" subset is required: with "latin" alone,
// accented letters fall back to another font without any warning.
const { fontFamily } = loadFont("normal", { weights: ["400", "600", "800"], subsets: ["latin", "vietnamese"] });

// Copy per language. Language and accent come from props; everything else from here.
const COPY = {
  vi: {
    eyebrow: "Ba bước đơn giản",
    headline: "Cách Nhịp hoạt động",
    steps: [
      { t: "Ấn ghi âm", d: "Mở Nhịp rồi cứ nói tự nhiên, như đang kể chuyện." },
      { t: "Nhịp chép lời", d: "Giọng nói thành văn bản tiếng Việt, có sẵn dấu câu." },
      { t: "Sửa nhẹ, gửi đi", d: "Chỉnh vài chữ nếu cần, rồi chia sẻ ngay." },
    ],
  },
  en: {
    eyebrow: "Three simple steps",
    headline: "How Nhịp works",
    steps: [
      { t: "Press record", d: "Open Nhịp and just talk, like telling a story." },
      { t: "Nhịp transcribes", d: "Speech becomes Vietnamese text, punctuated for you." },
      { t: "Tidy up and send", d: "Fix a word if needed, then share it." },
    ],
  },
};
const BRAND = "Nhịp"; // the word the headline colours with the accent
// Timing, in seconds. Each step: the badge pops, the name rises letter by letter, the description fades up.
// Each connector draws from badge to badge; the next badge pops just before the line lands on it.
const STEPS_AT = [0.9, 2.03, 3.23];
const DRAWS_AT = [1.5, 2.7];

const GROUND = "#0d0f14";
const INK = "#f6f2ea";
const MUTED = "#a3aab6";

type Props = { lang?: "vi" | "en"; accent?: string };

// GSAP's eases, so the motion matches the HyperFrames entry.
type Ease = (t: number) => number;
const power2Out: Ease = (t) => 1 - (1 - t) ** 3;
const power2InOut: Ease = (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2);
const power3Out: Ease = (t) => 1 - (1 - t) ** 4;
const expoIn: Ease = (p) => 2 ** (10 * (p - 1)) * p + p ** 6 * (1 - p); // GSAP 3.15 Expo
const expoOut: Ease = (t) => 1 - expoIn(1 - t);
const backOut = (s: number): Ease => (t) => 1 + (s + 1) * (t - 1) ** 3 + s * (t - 1) ** 2;
const backOut17 = backOut(1.7);

export const HowItWorksSteps = ({ lang = "vi", accent = "#ff8a3d" }: Props) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  /** Value of a tween that runs from `start` for `dur` seconds. */
  const tw = (start: number, dur: number, from: number, to: number, ease: Ease) =>
    from + (to - from) * ease(interpolate(t, [start, start + dur], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }));

  const l = lang === "en" ? "en" : "vi";
  const copy = COPY[l];
  const nfc = (s: string) => String(s).normalize("NFC"); // decomposed marks split apart and miss the font subset
  const words = nfc(copy.headline).split(/(\s+)/);
  // Step names reveal letter by letter. Split by grapheme, never by code unit:
  // "Ấ" and "ị" must each stay one animated unit with their marks.
  const seg = new Intl.Segmenter(l, { granularity: "grapheme" });
  const graphemes = (s: string) => [...seg.segment(nfc(s))].map((g) => g.segment);

  // Masks leave 0.32em above the caps (stacked marks: Ấ, Ớ) and 0.18em below the baseline (dot below: ị, ạ).
  // Hidden text waits at 150%, not ~115%: the stacked mark on "Ấ" sits about 0.3em above the line box.
  const mask: CSSProperties = { overflow: "hidden", padding: "0.32em 0 0.18em" };
  const line: CSSProperties = { position: "absolute", top: 46, height: 4, borderRadius: 2 };

  return (
    <AbsoluteFill lang={l} style={{ background: GROUND, color: INK, fontFamily, overflow: "hidden" }}>
      <div style={{ position: "absolute", left: 160, top: 200, width: 1600 }}>
        {/* The small line is already in place on frame 0 (so the first frame is never empty). */}
        <div style={{ ...mask, margin: "-0.32em 0 -0.18em", fontSize: 30 }}>
          <div style={{ fontWeight: 600, letterSpacing: "0.16em", textTransform: "uppercase", color: accent, lineHeight: 1.2 }}>
            {nfc(copy.eyebrow)}
          </div>
        </div>
        {/* The headline rises under it word by word, 0.06 s apart. */}
        <div style={{ ...mask, margin: "calc(22px - 0.32em) 0 -0.18em", fontSize: 84 }}>
          <div style={{ fontWeight: 800, letterSpacing: "-0.02em", wordSpacing: "0.06em", lineHeight: 1.1, whiteSpace: "nowrap" }}>
            {words.map((w, i) => (
              <span
                key={i}
                style={{
                  display: "inline-block", whiteSpace: "pre", color: w === nfc(BRAND) ? accent : undefined,
                  transform: `translateY(${tw(0.12 + i * 0.06, 0.9, 150, 0, expoOut)}%)`,
                }}
              >
                {w}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Three columns of 480 px, 96 px apart. Badges sit at each column's left edge; the line joins their centres. */}
      <div style={{ position: "absolute", left: 160, top: 520, width: 1632, height: 420 }}>
        {/* The empty path (a faint track and three waiting rings) is there on frame 0 and brightens. */}
        <div style={{ ...line, left: 48, width: 1152, background: "rgba(255, 255, 255, 0.12)", opacity: tw(0, 1, 0.5, 1, power2Out) }} />
        {/* Each connector is its own block between two badges, so the line always stops at a ring's edge. */}
        {DRAWS_AT.map((at, i) => (
          <div
            key={i}
            style={{
              ...line, left: 96 + 576 * i, width: 480, background: accent, transformOrigin: "0 50%",
              transform: `scaleX(${tw(at, 0.65, 0, 1, power2InOut)})`,
            }}
          />
        ))}
        {copy.steps.map((s, i) => {
          const at = STEPS_AT[i];
          return (
            <div key={i} style={{ position: "absolute", top: 0, left: 576 * i, width: 480 }}>
              <div style={{ position: "relative", width: 96, height: 96 }}>
                {/* Rings stay opaque so the track never shows through them. */}
                <div
                  style={{
                    position: "absolute", inset: 2, borderRadius: "50%", background: GROUND, border: "2px solid rgba(255, 255, 255, 0.16)",
                    boxSizing: "border-box",
                  }}
                />
                <div
                  style={{
                    position: "absolute", inset: 0, borderRadius: "50%", background: accent, color: GROUND, display: "flex",
                    alignItems: "center", justifyContent: "center", fontSize: 40, fontWeight: 800, fontVariantNumeric: "tabular-nums",
                    transform: `scale(${tw(at, 0.55, 0, 1, backOut17)})`,
                  }}
                >
                  {i + 1}
                </div>
              </div>
              <div style={{ ...mask, margin: "calc(44px - 0.32em) 0 -0.18em", fontSize: 48 }}>
                <div style={{ fontWeight: 800, letterSpacing: "-0.015em", lineHeight: 1.15, whiteSpace: "nowrap" }}>
                  {graphemes(s.t).map((g, j) => (
                    <span
                      key={j}
                      style={{
                        display: "inline-block", whiteSpace: "pre",
                        transform: `translateY(${tw(at + 0.17 + j * 0.025, 0.75, 150, 0, expoOut)}%)`,
                      }}
                    >
                      {g}
                    </span>
                  ))}
                </div>
              </div>
              <div
                style={{
                  marginTop: 18, maxWidth: 440, fontSize: 30, fontWeight: 400, lineHeight: 1.45, color: MUTED, textWrap: "pretty",
                  transform: `translateY(${tw(at + 0.42, 0.7, 18, 0, power3Out)}px)`, opacity: tw(at + 0.42, 0.7, 0, 1, power3Out),
                }}
              >
                {nfc(s.d)}
              </div>
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};
