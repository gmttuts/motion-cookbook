// Feature trio, Remotion version of the "feature-trio" brief (same layout, copy and timing as the HyperFrames entry).
// One file, one exported component: this is also the Remotion Element that `npx remotion elements use` installs.
import { loadFont } from "@remotion/google-fonts/BeVietnamPro";
import type { CSSProperties, ReactNode } from "react";
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";

// Be Vietnam Pro (OFL-1.1) from Google Fonts. The "vietnamese" subset is required: with "latin" alone,
// accented letters fall back to another font without any warning.
const { fontFamily } = loadFont("normal", { weights: ["400", "600", "800"], subsets: ["latin", "vietnamese"] });

// Copy per language. Language and accent come from props; everything else from here.
const COPY = {
  vi: {
    eyebrow: "Điểm nổi bật",
    headline: "Nói tự nhiên. Nhịp lo phần còn lại.",
    features: [
      { t: "Ghi âm một chạm", d: "Chạm một lần để bắt đầu ghi, rồi cứ nói tự nhiên như khi trò chuyện." },
      { t: "Tự đặt dấu câu", d: "Lời nói thành văn bản tiếng Việt, chấm phẩy và viết hoa đúng chỗ." },
      { t: "Chia sẻ tức thì", d: "Gửi thẳng sang tin nhắn, email hay ứng dụng ghi chép bạn vẫn dùng." },
    ],
  },
  en: {
    eyebrow: "Highlights",
    headline: "Just talk. Nhịp takes care of the rest.",
    features: [
      { t: "Tap to record", d: "One tap and you're recording. Speak the way you'd talk to a friend." },
      { t: "Auto punctuation", d: "Speech becomes clean Vietnamese text, commas and capitals in place." },
      { t: "Share anywhere", d: "Send it straight to messages, email or the notes app you already use." },
    ],
  },
};
const BRAND = "Nhịp"; // the word the headline colours with the accent
const ARRIVALS = [0.9, 1.9, 2.9]; // seconds: when each card lands

// Line icons on a 64×64 grid, one stroke per shape. `len` is the stroke length (Math.ceil(getTotalLength()) + 1),
// used as the dash so the offset tween draws each stroke from one end.
type Stroke = { len: number; el: (style: CSSProperties) => ReactNode };
const ICONS: Stroke[][] = [
  // Microphone
  [
    { len: 86, el: (s) => <rect x="23" y="6" width="18" height="32" rx="9" style={s} /> },
    { len: 58, el: (s) => <path d="M14 30a18 18 0 0 0 36 0" style={s} /> },
    { len: 10, el: (s) => <path d="M32 48v9" style={s} /> },
    { len: 19, el: (s) => <path d="M23 57h18" style={s} /> },
  ],
  // Text lines with a sparkle: punctuation added for you
  [
    { len: 49, el: (s) => <path d="M8 16h48" style={s} /> },
    { len: 49, el: (s) => <path d="M8 29h48" style={s} /> },
    { len: 23, el: (s) => <path d="M8 42h22" style={s} /> },
    { len: 56, el: (s) => <path d="M47 35l2.8 6.2 6.2 2.8-6.2 2.8L47 53l-2.8-6.2-6.2-2.8 6.2-2.8z" style={s} /> },
  ],
  // Share: an open tray with an arrow leaving it
  [
    { len: 105, el: (s) => <path d="M22 26h-6v30h32V26h-6" style={s} /> },
    { len: 35, el: (s) => <path d="M32 40V6" style={s} /> },
    { len: 33, el: (s) => <path d="M21 17L32 6l11 11" style={s} /> },
  ],
];

const GROUND = "#0d0f14";
const INK = "#f6f2ea";
const MUTED = "#a3aab6";

type Props = { lang?: "vi" | "en"; accent?: string };

// GSAP's eases, so the motion matches the HyperFrames entry.
type Ease = (t: number) => number;
const linear: Ease = (t) => t;
const power2InOut: Ease = (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2);
const power3Out: Ease = (t) => 1 - (1 - t) ** 4;
const expoIn: Ease = (p) => 2 ** (10 * (p - 1)) * p + p ** 6 * (1 - p); // GSAP 3.15 Expo
const expoOut: Ease = (t) => 1 - expoIn(1 - t);
const sineInOut: Ease = (t) => -(Math.cos(Math.PI * t) - 1) / 2;

export const FeatureTrio = ({ lang = "vi", accent = "#4fd1a5" }: Props) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const t = frame / fps;
  /** Value of a tween that runs from `start` for `dur` seconds. */
  const tw = (start: number, dur: number, from: number, to: number, ease: Ease) =>
    from + (to - from) * ease(interpolate(t, [start, start + dur], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }));

  const l = lang === "en" ? "en" : "vi";
  const copy = COPY[l];
  const nfc = (s: string) => String(s).normalize("NFC"); // decomposed marks split apart and miss the font subset
  const words = nfc(copy.headline).split(/(\s+)/);
  const mix = (pct: number | string) => `color-mix(in srgb, ${accent} ${pct}%, transparent)`;

  // The glow drifts once across the whole Sequence: the world moves while the type holds still.
  const drift = tw(0, durationInFrames / fps, 0, 1, sineInOut);

  // Masks leave 0.32em above the caps (stacked marks: Ể, Ổ, Ậ) and 0.18em below the baseline (dot below: ị, ạ).
  // Hidden text waits at 150%, not ~115%: a shorter push leaves stacked marks peeking inside the mask.
  const mask: CSSProperties = { overflow: "hidden", padding: "0.32em 0 0.18em" };

  return (
    <AbsoluteFill lang={l} style={{ background: GROUND, color: INK, fontFamily, overflow: "hidden" }}>
      <div
        style={{
          position: "absolute", width: 1500, height: 1500, left: -420, top: -760, borderRadius: "50%",
          background: `radial-gradient(circle closest-side, ${mix(22)} 0%, ${mix(20.3)} 20%, ${mix(15.5)} 40%, ${mix("9.0")} 60%, ${mix(2.9)} 80%, ${mix(0.8)} 90%, transparent 100%)`,
          transform: `translate(${260 * drift}px, ${90 * drift}px)`, opacity: 0.4 + 0.6 * drift,
        }}
      />
      <div style={{ position: "absolute", left: 120, top: 176, width: 1680 }}>
        {/* The small line is already in place on frame 0, so the first frame is never empty. */}
        <div style={{ ...mask, margin: "-0.32em 0 -0.18em", fontSize: 30 }}>
          <div style={{ fontWeight: 600, letterSpacing: "0.16em", textTransform: "uppercase", color: accent, lineHeight: 1.2 }}>
            {nfc(copy.eyebrow)}
          </div>
        </div>
        {/* The headline rises under it word by word, 0.05 s apart. */}
        <div style={{ ...mask, margin: "calc(22px - 0.32em) 0 -0.18em", fontSize: 76 }}>
          <div style={{ fontWeight: 800, letterSpacing: "-0.02em", wordSpacing: "0.06em", lineHeight: 1.1, whiteSpace: "nowrap" }}>
            {words.map((w, i) => (
              <span
                key={i}
                style={{
                  display: "inline-block", whiteSpace: "pre", color: w.replace(/[.,!?]/g, "") === nfc(BRAND) ? accent : undefined,
                  transform: `translateY(${tw(0.12 + i * 0.05, 0.9, 150, 0, expoOut)}%)`,
                }}
              >
                {w}
              </span>
            ))}
          </div>
        </div>

        <div style={{ display: "flex", gap: 40, marginTop: 92, alignItems: "stretch" }}>
          {copy.features.map((f, i) => {
            // Card lands, icon draws itself, title rises, line fades up.
            const t0 = ARRIVALS[i];
            return (
              <div
                key={i}
                style={{
                  flex: "1 1 0", minWidth: 0, padding: "44px 44px 48px", borderRadius: 28, boxSizing: "border-box",
                  background: "rgba(255, 255, 255, 0.035)", border: "1px solid rgba(255, 255, 255, 0.08)",
                  transform: `translateY(${tw(t0, 0.9, 56, 0, expoOut)}px)`, opacity: tw(t0, 0.9, 0, 1, expoOut),
                }}
              >
                <div
                  style={{
                    width: 104, height: 104, borderRadius: 26, display: "flex", alignItems: "center", justifyContent: "center",
                    background: mix(14),
                  }}
                >
                  <svg viewBox="0 0 64 64" aria-hidden="true" style={{ width: 60, height: 60, overflow: "visible", opacity: tw(t0 + 0.15, 0.1, 0, 1, linear) }}>
                    {ICONS[i].map((s, j) => (
                      <g key={j}>
                        {s.el({
                          fill: "none", stroke: accent, strokeWidth: 3, strokeLinecap: "round", strokeLinejoin: "round",
                          strokeDasharray: `${s.len} ${s.len}`, strokeDashoffset: tw(t0 + 0.15 + j * 0.12, 0.9, s.len, 0, power2InOut),
                        })}
                      </g>
                    ))}
                  </svg>
                </div>
                <div style={{ ...mask, margin: "calc(40px - 0.32em) 0 -0.18em", fontSize: 40 }}>
                  <div
                    style={{
                      fontWeight: 800, letterSpacing: "-0.015em", lineHeight: 1.15, whiteSpace: "nowrap",
                      transform: `translateY(${tw(t0 + 0.3, 0.85, 150, 0, expoOut)}%)`,
                    }}
                  >
                    {nfc(f.t)}
                  </div>
                </div>
                <div
                  style={{
                    marginTop: 18, fontSize: 30, fontWeight: 400, lineHeight: 1.45, color: MUTED, textWrap: "pretty",
                    transform: `translateY(${tw(t0 + 0.48, 0.7, 18, 0, power3Out)}px)`, opacity: tw(t0 + 0.48, 0.7, 0, 1, power3Out),
                  }}
                >
                  {nfc(f.d)}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </AbsoluteFill>
  );
};
