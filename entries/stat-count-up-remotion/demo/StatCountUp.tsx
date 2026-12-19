// Stat count-up, Remotion version of the "stat-count-up" brief (same layout, copy and timing as the HyperFrames entry).
// One file, one exported component: this is also the Remotion Element that `npx remotion elements use` installs.
import { loadFont } from "@remotion/google-fonts/BeVietnamPro";
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";

// Be Vietnam Pro (OFL-1.1) from Google Fonts. The "vietnamese" subset is required: with "latin" alone,
// accented letters fall back to another font without any warning.
const { fontFamily } = loadFont("normal", { weights: ["400", "600", "800"], subsets: ["latin", "vietnamese"] });

// Copy per language. {n} in the context line is the value in compact form, formatted per locale.
const COPY = {
  vi: { locale: "vi-VN", label: "Người dùng Nhịp", context: "Từ con số 0 đến {n} người chỉ sau 18 tháng.", note: "Số liệu minh hoạ" },
  en: { locale: "en-US", label: "Nhịp users", context: "From zero to {n} people in just 18 months.", note: "Illustrative figure" },
};

type Props = { lang?: "vi" | "en"; value?: number; label?: string; accent?: string };

// GSAP's eases, so the motion matches the HyperFrames entry.
type Ease = (t: number) => number;
const power1Out: Ease = (t) => 1 - (1 - t) ** 2;
const power2In: Ease = (t) => t * t * t;
const power2Out: Ease = (t) => 1 - (1 - t) ** 3;
const power3In: Ease = (t) => t ** 4;
const power3Out: Ease = (t) => 1 - (1 - t) ** 4;
const expoIn: Ease = (p) => 2 ** (10 * (p - 1)) * p + p ** 6 * (1 - p); // GSAP 3.15 Expo
const expoOut: Ease = (t) => 1 - expoIn(1 - t);
const sineOut: Ease = (t) => Math.sin((t * Math.PI) / 2);
const sineInOut: Ease = (t) => -(Math.cos(Math.PI * t) - 1) / 2;
// elastic.out(1, 0.55), as GSAP builds it.
const elasticOut = (amplitude: number, period: number): Ease => {
  const p1 = amplitude >= 1 ? amplitude : 1;
  const p2 = period / (amplitude < 1 ? amplitude : 1);
  const p3 = (p2 / (2 * Math.PI)) * (Math.asin(1 / p1) || 0);
  const w = (2 * Math.PI) / p2;
  return (t) => (t >= 1 ? 1 : p1 * 2 ** (-10 * t) * Math.sin((t - p3) * w) + 1);
};
const settle = elasticOut(1, 0.55);

// The count starts at COUNT_AT and lasts COUNT_FOR seconds; the number lands at LAND.
const COUNT_AT = 0.45;
const COUNT_FOR = 1.55;
const LAND = COUNT_AT + COUNT_FOR;

export const StatCountUp = ({ lang = "vi", value = 1200000, label = "", accent = "#ff8a3d" }: Props) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const t = frame / fps;
  const total = durationInFrames / fps;
  // Exit counts back from the end, so a longer Sequence holds the stat longer.
  const exitAt = total - 0.45;
  /** Value of a tween that runs from `start` for `dur` seconds. */
  const tw = (start: number, dur: number, from: number, to: number, ease: Ease) =>
    from + (to - from) * ease(interpolate(t, [start, start + dur], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }));

  const code = lang === "en" ? "en" : "vi";
  const copy = COPY[code];
  const nfc = (s: string) => String(s).normalize("NFC"); // decomposed marks split apart and miss the font subset
  const target = Math.max(0, Math.round(Number(value ?? 1200000)) || 0);

  // Locale-correct numbers: vi "1.200.000" / "1,2 triệu", en "1,200,000" / "1.2M".
  const full = new Intl.NumberFormat(copy.locale, { maximumFractionDigits: 0 });
  const compact = new Intl.NumberFormat(copy.locale, { notation: "compact", compactDisplay: code === "vi" ? "long" : "short", maximumFractionDigits: 1 });

  // Context line, split into words (spaces are their own units, as in the HyperFrames entry);
  // the compact number is one highlighted unit, kept on one line with a no-break space.
  const [before, after = ""] = nfc(copy.context).split("{n}");
  const split = (s: string) => s.split(/(\s+)/).filter(Boolean).map((w) => ({ w, hi: false }));
  const words = [...split(before), { w: nfc(compact.format(target)).replace(/ /g, "\u00a0"), hi: true }, ...split(after)];

  // The count is a function of the frame: no timers.
  const shown = full.format(Math.round(tw(COUNT_AT, COUNT_FOR, 0, target, power3Out)));
  // The landing: a slight swell in the last 0.2 s of the count, then a short damped settle.
  const scale = t < LAND ? tw(LAND - 0.2, 0.2, 1, 1.03, power2In) : tw(LAND, 0.75, 1.03, 1, settle);

  const exitStage = tw(exitAt, 0.4, 0, 1, power3In);
  const exitFade = tw(exitAt, 0.4, 0, 1, power2In);
  const drift = tw(0, total, 0, 1, sineInOut);

  return (
    <AbsoluteFill lang={code} style={{ background: "#0d0f14", color: "#f6f2ea", fontFamily, overflow: "hidden" }}>
      <div
        style={{
          position: "absolute", width: 1500, height: 1500, left: -420, top: -360, borderRadius: "50%",
          background: `radial-gradient(circle, color-mix(in srgb, ${accent} 30%, transparent) 0%, transparent 60%)`,
          opacity: tw(0, 1.4, 0.3, 1, sineOut) * (1 - exitFade), transform: `translate(${140 * drift}px, ${50 * drift}px)`,
        }}
      />
      <div style={{ position: "absolute", left: 192, top: 286, width: 1536, transform: `translateY(${-50 * exitStage}px)`, opacity: 1 - exitStage }}>
        {/* Masks leave 0.32em above the caps (stacked marks: Ư, Ờ) and 0.18em below the baseline (dot below, descenders). */}
        <div style={{ overflow: "hidden", padding: "0.32em 0 0.18em", margin: "-0.32em 0 -0.18em", fontSize: 36 }}>
          <div
            style={{
              fontWeight: 600, letterSpacing: "0.16em", textTransform: "uppercase", color: accent, lineHeight: 1.2, whiteSpace: "nowrap",
              transform: `translateY(${tw(0.15, 0.8, 160, 0, expoOut)}%)`,
            }}
          >
            {nfc(label || copy.label)}
          </div>
        </div>
        <div style={{ overflow: "hidden", padding: "0.32em 0 0.18em", margin: "calc(28px - 0.32em) 0 -0.18em", fontSize: 248 }}>
          {/* Tabular figures: every digit has the same advance, so the count never jitters in width. */}
          <div
            style={{
              fontWeight: 800, lineHeight: 1, letterSpacing: "-0.03em", fontVariantNumeric: "tabular-nums", fontFeatureSettings: '"tnum" 1',
              whiteSpace: "nowrap", transformOrigin: "0% 70%", transform: `translateY(${tw(0.3, 0.9, 150, 0, expoOut)}%) scale(${scale})`,
            }}
          >
            {shown}
          </div>
        </div>
        <div style={{ position: "relative", height: 6, width: 1536, marginTop: 44, borderRadius: 3, background: "rgba(246, 242, 234, 0.1)", overflow: "hidden" }}>
          <div
            style={{
              position: "absolute", inset: 0, background: accent, borderRadius: 3, transformOrigin: "0 50%",
              transform: `scaleX(${tw(COUNT_AT, COUNT_FOR, 0, 1, power3Out)})`,
            }}
          />
        </div>
        <div style={{ marginTop: 44, fontSize: 52, fontWeight: 400, lineHeight: 1.35, color: "#9aa1ad", maxWidth: 1536 }}>
          {words.map(({ w, hi }, i) => {
            const at = LAND - 0.1 + i * 0.06;
            return (
              <span
                key={i}
                style={{
                  display: "inline-block", whiteSpace: "pre", ...(hi ? { color: "#f6f2ea", fontWeight: 600 } : {}),
                  opacity: tw(at, 0.35, 0, 1, power2Out), filter: `blur(${tw(at, 0.35, 8, 0, power2Out)}px)`,
                }}
              >
                {w}
              </span>
            );
          })}
        </div>
      </div>
      <div
        style={{
          position: "absolute", left: 192, bottom: 96, fontSize: 28, fontWeight: 400, color: "#6c7380", letterSpacing: "0.02em",
          opacity: tw(LAND + 0.35, 0.5, 0, 1, power1Out) * (1 - exitFade),
        }}
      >
        {nfc(copy.note)}
      </div>
    </AbsoluteFill>
  );
};
