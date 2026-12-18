// Bar chart reveal, Remotion version of the "bar-chart-reveal" brief (same layout, copy and timing as the HyperFrames entry).
// Adapted from the animated-bar-chart component of HyperFrames by HeyGen, Apache-2.0 (see NOTICE.md of this entry).
// One file, one exported component: this is also the Remotion Element that `npx remotion elements use` installs.
import { loadFont } from "@remotion/google-fonts/BeVietnamPro";
import { AbsoluteFill, interpolate, interpolateColors, useCurrentFrame, useVideoConfig } from "remotion";

// Be Vietnam Pro (OFL-1.1) from Google Fonts. The "vietnamese" subset is required: with "latin" alone,
// accented letters fall back to another font without any warning.
const { fontFamily } = loadFont("normal", { weights: ["400", "600", "800"], subsets: ["latin", "vietnamese"] });

// Sample data: fictional, sorted high to low. Values are hours per week.
type Datum = { vi: string; en: string; v: number };
const DATA: Datum[] = [
  { vi: "Chăm sóc khách hàng", en: "Customer care", v: 9.5 },
  { vi: "Kỹ thuật", en: "Engineering", v: 7.5 },
  { vi: "Biên tập", en: "Editorial", v: 6.5 },
  { vi: "Ấn phẩm", en: "Publishing", v: 6.0 },
  { vi: "Kinh doanh", en: "Sales", v: 5.0 },
  { vi: "Pháp chế", en: "Legal", v: 4.5 },
  { vi: "Nhân sự", en: "People", v: 3.5 },
];
const HIGHLIGHT = 0; // the one bar the chart is about
const MAX = 12;
const TICKS = [0, 4, 8, 12];
const PLOT_H = 340;

// Copy per language. Language and accent come from props; everything else from here.
const COPY = {
  vi: {
    eyebrow: "Số liệu mẫu · Nhịp", title: "Giờ tiết kiệm mỗi tuần", sub: "Theo nhóm, sau ba tháng dùng Nhịp",
    totalLabel: "giờ mỗi tuần, cả công ty", note: "Số liệu minh hoạ cho mẫu thiết kế, không phải dữ liệu thật.",
  },
  en: {
    eyebrow: "Sample data · Nhịp", title: "Hours saved per week", sub: "By team, after three months with Nhịp",
    totalLabel: "hours a week, company-wide", note: "Illustrative numbers for a design template, not real data.",
  },
};

const INK = "#111827";
const L1 = "rgba(17, 24, 39, 0.72)"; // bars before the highlight
const MUTED = "#5f6672";
const REST = "#d3d6dc";

type Props = { lang?: "vi" | "en"; accent?: string };

// GSAP's eases, so the motion matches the HyperFrames entry.
type Ease = (t: number) => number;
const linear: Ease = (t) => t;
const power2InOut: Ease = (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2);
const power3Out: Ease = (t) => 1 - (1 - t) ** 4;
const expoIn: Ease = (p) => 2 ** (10 * (p - 1)) * p + p ** 6 * (1 - p); // GSAP 3.15 Expo
const expoOut: Ease = (t) => 1 - expoIn(1 - t);

// Timing, in seconds (upstream: bars grow over 1.2 s, power3.out).
const GROW = 1.0;
const GROW_DUR = 1.2;
const STAGGER = 0.08;
const HL = 3.0;

export const BarChartReveal = ({ lang = "vi", accent = "#ff8a3d" }: Props) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  /** Progress (0..1, eased) of a tween that runs from `start` for `dur` seconds. */
  const pr = (start: number, dur: number, ease: Ease) =>
    ease(interpolate(t, [start, start + dur], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }));
  /** Value of a tween that runs from `start` for `dur` seconds. */
  const tw = (start: number, dur: number, from: number, to: number, ease: Ease) => from + (to - from) * pr(start, dur, ease);

  const l = lang === "en" ? "en" : "vi";
  const copy = COPY[l];
  const nfc = (s: string) => String(s).normalize("NFC"); // decomposed marks split apart and miss the font subset
  // Locale formatting: 9,5 in Vietnamese, 9.5 in English.
  const locale = l === "vi" ? "vi-VN" : "en-US";
  const fmt = new Intl.NumberFormat(locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const fmtInt = new Intl.NumberFormat(locale, { maximumFractionDigits: 0 });
  const total = DATA.reduce((s, d) => s + d.v, 0);

  // Header lines read in order: eyebrow, title, subtitle, 0.08 s apart.
  const rise = (start: number) => ({
    transform: `translateY(${tw(start, 0.8, 24, 0, power3Out)}px)`,
    opacity: tw(start, 0.8, 0, 1, power3Out),
  });
  // The highlight: one bar takes the accent, the others (bars, values, labels) step back.
  const hl = pr(HL, 0.6, power2InOut);
  const barColor = (i: number) => interpolateColors(hl, [0, 1], [L1, i === HIGHLIGHT ? accent : REST]);
  const textColor = (i: number) => (i === HIGHLIGHT ? INK : interpolateColors(hl, [0, 1], [INK, MUTED]));

  return (
    <AbsoluteFill lang={l} style={{ background: "#e9e7e1", color: INK, fontFamily, overflow: "hidden" }}>
      {/* The card is on screen from frame 0 and settles. */}
      <div
        style={{
          position: "absolute", left: 180, top: 104, width: 1560, height: 872, borderRadius: 28, background: "#fff",
          padding: "60px 76px 44px", boxShadow: "0 28px 80px rgba(15, 23, 42, 0.12)", display: "flex", flexDirection: "column",
          boxSizing: "border-box", transform: `translateY(${tw(0, 1.1, 36, 0, expoOut)}px)`,
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", gap: 48 }}>
          <div>
            <div style={{ fontSize: 22, fontWeight: 600, letterSpacing: "0.14em", textTransform: "uppercase", color: MUTED, lineHeight: 1.5, ...rise(0.2) }}>
              {nfc(copy.eyebrow)}
            </div>
            {/* line-height 1.25 leaves room for stacked marks (ỗ, ế) on the title. */}
            <div style={{ marginTop: 10, fontSize: 64, fontWeight: 800, letterSpacing: "-0.035em", lineHeight: 1.25, ...rise(0.28) }}>
              {nfc(copy.title)}
            </div>
            <div style={{ marginTop: 8, fontSize: 28, fontWeight: 400, color: MUTED, lineHeight: 1.45, ...rise(0.36) }}>{nfc(copy.sub)}</div>
          </div>
          <div style={{ textAlign: "right", flex: "none", ...rise(GROW - 0.1) }}>
            <div style={{ fontSize: 128, fontWeight: 800, letterSpacing: "-0.05em", lineHeight: 1.05, fontVariantNumeric: "tabular-nums" }}>
              {fmt.format(tw(GROW, 1.5, 0, total, power3Out))}
            </div>
            <div style={{ fontSize: 28, fontWeight: 600, color: MUTED, lineHeight: 1.45, marginTop: 4 }}>{nfc(copy.totalLabel)}</div>
          </div>
        </div>

        <div style={{ marginTop: 76, display: "grid", gridTemplateColumns: "56px 1fr", columnGap: 20 }}>
          {/* Axis numbers appear after the gridlines start drawing. */}
          <div style={{ position: "relative", height: PLOT_H, fontSize: 22, fontWeight: 600, color: MUTED, fontVariantNumeric: "tabular-nums" }}>
            {TICKS.map((tick, i) => (
              <span
                key={tick}
                style={{
                  position: "absolute", right: 0, bottom: `${(tick / MAX) * 100}%`, lineHeight: 1, transform: "translateY(50%)",
                  opacity: tw(0.7 + i * 0.04, 0.4, 0, 1, linear),
                }}
              >
                {fmtInt.format(tick)}
              </span>
            ))}
          </div>
          <div style={{ position: "relative", height: PLOT_H }}>
            {/* Gridlines draw from the left, 0.04 s apart. */}
            {TICKS.map((tick, i) => (
              <div
                key={tick}
                style={{
                  position: "absolute", left: 0, right: 0, height: 2, bottom: `${(tick / MAX) * 100}%`, marginBottom: -1,
                  background: tick === 0 ? "rgba(17, 24, 39, 0.28)" : "rgba(17, 24, 39, 0.1)", transformOrigin: "0 50%",
                  transform: `scaleX(${tw(0.55 + i * 0.04, 0.9, 0, 1, power3Out)})`,
                }}
              />
            ))}
            {/* Columns reach 64 px above the top gridline so the top value stays inside its own column. */}
            <div style={{ position: "absolute", inset: "-64px 0 0 0", display: "grid", gridTemplateColumns: `repeat(${DATA.length}, 1fr)` }}>
              {DATA.map((d, i) => {
                // Each bar grows from the baseline; its value rides the bar top and counts up on the same ease.
                const at = GROW + i * STAGGER;
                const px = (d.v / MAX) * PLOT_H;
                return (
                  <div key={i} style={{ position: "relative", height: "100%" }}>
                    <div
                      style={{
                        position: "absolute", bottom: 0, left: "50%", width: 112, marginLeft: -56, height: px,
                        borderRadius: "14px 14px 5px 5px", background: barColor(i), transformOrigin: "50% 100%",
                        transform: `scaleY(${tw(at, GROW_DUR, 0, 1, power3Out)})`,
                      }}
                    />
                    <div
                      style={{
                        position: "absolute", left: 0, right: 0, bottom: px, marginBottom: 12, textAlign: "center", fontSize: 32, fontWeight: 800,
                        letterSpacing: "-0.02em", lineHeight: 1.2, fontVariantNumeric: "tabular-nums", color: textColor(i),
                        transform: `translateY(${tw(at, GROW_DUR, px, 0, power3Out)}px)`, opacity: tw(at + 0.05, 0.3, 0, 1, linear),
                      }}
                    >
                      {fmt.format(tw(at, GROW_DUR, 0, d.v, power3Out))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
          <div style={{ gridColumn: 2, display: "grid", gridTemplateColumns: `repeat(${DATA.length}, 1fr)`, marginTop: 18 }}>
            {/* Two-line labels: line-height 1.3 keeps the dot below (ạ, ự) clear of the next line's marks. */}
            {DATA.map((d, i) => (
              <div
                key={i}
                style={{
                  textAlign: "center", fontSize: 28, fontWeight: 600, lineHeight: 1.3, padding: "0 10px", textWrap: "balance", color: textColor(i),
                  transform: `translateY(${tw(GROW - 0.15 + i * STAGGER, 0.6, 16, 0, power3Out)}px)`,
                  opacity: tw(GROW - 0.15 + i * STAGGER, 0.6, 0, 1, power3Out),
                }}
              >
                {nfc(d[l])}
              </div>
            ))}
          </div>
        </div>
        <div style={{ marginTop: "auto", fontSize: 22, fontWeight: 400, color: MUTED, lineHeight: 1.5 }}>{nfc(copy.note)}</div>
      </div>
    </AbsoluteFill>
  );
};
