// Line chart from data: the numbers and labels arrive as props, and the chart lays itself out.
// Axis scale and tick values, label positions, the line, the highlighted point and the number format
// are all computed from the props, so the same component renders any series of 3 to 12 points.
// One file, one exported component: this is also the Remotion Element that `npx remotion elements use` installs.
import { loadFont } from "@remotion/google-fonts/BeVietnamPro";
import { evolvePath, getLength, getPointAtLength } from "@remotion/paths";
import { useId, useMemo } from "react";
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";

// Be Vietnam Pro (OFL-1.1) from Google Fonts. The "vietnamese" subset is required: with "latin" alone,
// accented letters fall back to another font without any warning.
const { fontFamily } = loadFont("normal", { weights: ["400", "600", "800"], subsets: ["latin", "vietnamese"] });

// Copy per language. An empty title, unit or labels prop falls back to these (the sample series is fictional).
const COPY = {
  vi: {
    locale: "vi-VN",
    title: "Người dùng Nhịp mỗi tháng (số liệu mẫu)",
    unit: "nghìn người",
    unitLine: "Đơn vị: {u}",
    months: ["T1", "T2", "T3", "T4", "T5", "T6", "T7", "T8", "T9", "T10", "T11", "T12"],
    errTitle: "Chưa vẽ được biểu đồ",
    errFew: "Cần ít nhất 3 giá trị, mới đọc được {n}.",
    errMany: "Tối đa 12 giá trị, đang có {n}.",
    errBad: "“{x}” không phải là số.",
    errHint: "Ngăn cách các số bằng dấu phẩy, phần thập phân dùng dấu chấm: 12.5, 18, 15. Muốn viết 12,5 thì ngăn cách bằng dấu chấm phẩy: 12,5; 18; 15.",
  },
  en: {
    locale: "en-US",
    title: "Monthly Nhịp users (sample data)",
    unit: "thousand",
    unitLine: "Unit: {u}",
    months: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
    errTitle: "The chart can't be drawn yet",
    errFew: "It needs at least 3 values; {n} found.",
    errMany: "At most 12 values; {n} found.",
    errBad: "“{x}” is not a number.",
    errHint: "Separate numbers with commas and write decimals with a point: 12.5, 18, 15. To write decimals with a comma (12,5), separate with semicolons: 12,5; 18; 15.",
  },
};

type Props = {
  lang?: "vi" | "en";
  values?: string;
  labels?: string;
  title?: string;
  unit?: string;
  highlight?: "max" | "last" | "none";
  accent?: string;
};

const W = 1920;
const H = 1080;
const BG = "#0d0f14";
const INK = "#f6f2ea";
const MUTED = "#9aa1ad";
const FAINT = "#6c7380";
const PLOT_TOP = 330;
const PLOT_BOTTOM = 880;
const PLOT_RIGHT = 1720;
const MIN_POINTS = 3;
const MAX_POINTS = 12;

// GSAP-style eases, written out so every value is a pure function of the frame.
type Ease = (t: number) => number;
const linear: Ease = (t) => t;
const power2In: Ease = (t) => t * t * t;
const power2InOut: Ease = (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2);
const power3Out: Ease = (t) => 1 - (1 - t) ** 4;
const sineInOut: Ease = (t) => -(Math.cos(Math.PI * t) - 1) / 2;
const backOut: Ease = (t) => 1 + 2.70158 * (t - 1) ** 3 + 1.70158 * (t - 1) ** 2; // back.out(1.7)

// Timing, in seconds from the start of the Sequence. The exit counts back from its end.
const LINE_AT = 1.1;
const LINE_DUR = 1.9;
const HL_AT = LINE_AT + LINE_DUR + 0.15;
const COUNT_DUR = 1.0;
const EXIT_DUR = 0.6;

const nfc = (s: string) => String(s ?? "").normalize("NFC"); // decomposed marks split apart and miss the font subset

/** A list prop: semicolons win when present (so "12,5; 18" keeps its decimal comma), otherwise commas. */
const splitList = (raw: string) => {
  const s = nfc(raw);
  const semi = s.includes(";");
  return { semi, items: s.split(semi ? /[;\n]/ : /[,\n]/).map((x) => x.trim()).filter(Boolean) };
};

type Parsed =
  | { ok: true; values: number[]; decimals: number }
  | { ok: false; kind: "few" | "many" | "bad"; detail: string; count: number };

/** Numbers from the values prop. Spaces inside a number are ignored ("1 250 000"); "." is never a thousands separator. */
const parseValues = (raw: string): Parsed => {
  const { semi, items } = splitList(raw);
  const values: number[] = [];
  let decimals = 0;
  for (const item of items) {
    let s = item.replace(/[\u2212\u2012\u2013]/g, "-").replace(/[\s\u00a0\u202f]+/g, "");
    if (semi) s = s.replace(",", ".");
    const n = Number(s);
    if (!/^[+-]?(\d+(\.\d*)?|\.\d+)$/.test(s) || !Number.isFinite(n)) return { ok: false, kind: "bad", detail: item, count: items.length };
    values.push(n);
    decimals = Math.max(decimals, (s.split(".")[1] ?? "").length);
  }
  if (values.length < MIN_POINTS) return { ok: false, kind: "few", detail: "", count: values.length };
  if (values.length > MAX_POINTS) return { ok: false, kind: "many", detail: "", count: values.length };
  return { ok: true, values, decimals: Math.min(decimals, 3) };
};

/** Heckbert's "nice numbers": 1, 2, 5 or 10 times a power of ten. */
const niceNum = (x: number, round: boolean) => {
  const e = Math.floor(Math.log10(x));
  const f = x / 10 ** e;
  const nf = round ? (f < 1.5 ? 1 : f < 3 ? 2 : f < 7 ? 5 : 10) : f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10;
  return nf * 10 ** e;
};

/** Axis range and ticks. Zero is kept when it is near the data; the top leaves room for the value label. */
const niceScale = (values: number[]) => {
  let lo = Math.min(...values);
  let hi = Math.max(...values);
  if (lo === hi) {
    if (hi > 0) lo = 0;
    else if (hi < 0) hi = 0;
    else hi = 1;
  }
  if (lo > 0 && lo <= hi * 0.5) lo = 0;
  if (hi < 0 && hi >= lo * 0.5) hi = 0;
  const step = niceNum(niceNum(hi - lo, false) / 4, true);
  const min = Math.floor(lo / step + 1e-9) * step;
  let max = Math.ceil(hi / step - 1e-9) * step;
  if ((max - Math.max(...values)) / (max - min) < 0.15) max += step;
  const decimals = Math.max(0, -Math.floor(Math.log10(step) + 1e-9));
  const ticks: number[] = [];
  for (let v = min; v <= max + step / 2; v += step) ticks.push(Number(v.toFixed(decimals)));
  return { min, max, ticks, decimals };
};

/** Monotone cubic through the points (no overshoot above the max or below the min). */
const monotonePath = (pts: { x: number; y: number }[], upTo = pts.length - 1) => {
  const n = pts.length;
  const slope = (i: number) => (pts[i + 1].y - pts[i].y) / (pts[i + 1].x - pts[i].x);
  const tan: number[] = [];
  for (let i = 0; i < n; i++) {
    if (i === 0 || i === n - 1) continue;
    const h0 = pts[i].x - pts[i - 1].x;
    const h1 = pts[i + 1].x - pts[i].x;
    const s0 = slope(i - 1);
    const s1 = slope(i);
    const p = (s0 * h1 + s1 * h0) / (h0 + h1);
    tan[i] = (Math.sign(s0) + Math.sign(s1)) * Math.min(Math.abs(s0), Math.abs(s1), 0.5 * Math.abs(p)) || 0;
  }
  tan[0] = n > 2 ? (3 * slope(0) - tan[1]) / 2 : slope(0);
  tan[n - 1] = n > 2 ? (3 * slope(n - 2) - tan[n - 2]) / 2 : slope(n - 2);
  let d = `M ${pts[0].x.toFixed(2)} ${pts[0].y.toFixed(2)}`;
  for (let i = 0; i < upTo; i++) {
    const a = pts[i];
    const b = pts[i + 1];
    const h = (b.x - a.x) / 3;
    d += ` C ${(a.x + h).toFixed(2)} ${(a.y + h * tan[i]).toFixed(2)} ${(b.x - h).toFixed(2)} ${(b.y - h * tan[i + 1]).toFixed(2)} ${b.x.toFixed(2)} ${b.y.toFixed(2)}`;
  }
  return d;
};

/** Time-in-tween (0..1) at which an eased tween reaches `target`. */
const inverseEase = (ease: Ease, target: number) => {
  let a = 0;
  let b = 1;
  for (let i = 0; i < 30; i++) {
    const m = (a + b) / 2;
    if (ease(m) < target) a = m;
    else b = m;
  }
  return (a + b) / 2;
};

export const LineChartData = ({
  lang = "vi",
  values = "12, 18, 15, 24, 31, 29, 42",
  labels = "",
  title = "",
  unit = "",
  highlight = "max",
  accent = "#ff8a3d",
}: Props) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const gradId = `lcd-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const t = frame / fps;
  const total = durationInFrames / fps;
  const exitAt = total - EXIT_DUR;
  /** Progress (0..1, eased) of a tween that runs from `start` for `dur` seconds. */
  const pr = (start: number, dur: number, ease: Ease) =>
    ease(interpolate(t, [start, start + dur], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }));
  /** Value of a tween that runs from `start` for `dur` seconds. */
  const tw = (start: number, dur: number, from: number, to: number, ease: Ease) => from + (to - from) * pr(start, dur, ease);

  const code = lang === "en" ? "en" : "vi";
  const copy = COPY[code];
  const fill = (s: string, k: string, v: string) => s.split(`{${k}}`).join(v);

  // Everything the layout needs, computed once per set of props.
  const chart = useMemo(() => {
    const parsed = parseValues(values);
    if (!parsed.ok) return parsed;
    const v = parsed.values;
    const n = v.length;
    const scale = niceScale(v);
    const fmt = (x: number, d: number) => new Intl.NumberFormat(copy.locale, { minimumFractionDigits: d, maximumFractionDigits: d }).format(x);
    const tickText = scale.ticks.map((x) => fmt(x, scale.decimals));
    // The gutter grows with the longest tick label, so "1.400.000" never meets the plot.
    const longest = Math.max(...tickText.map((s) => s.length));
    const left = Math.max(232, 118 + longest * 15);
    const xAt = (i: number) => left + ((PLOT_RIGHT - left) * i) / (n - 1);
    const yAt = (x: number) => PLOT_BOTTOM - ((x - scale.min) / (scale.max - scale.min)) * (PLOT_BOTTOM - PLOT_TOP);
    const pts = v.map((x, i) => ({ x: xAt(i), y: yAt(x) }));
    const d = monotonePath(pts);
    const len = getLength(d);
    // Where along the line each point sits (0..1), so points pop as the line reaches them.
    const at = pts.map((_, i) => (i === 0 ? 0 : getLength(monotonePath(pts, i)) / len));
    // The area closes on the zero line when zero is on the axis, otherwise on the bottom of the plot.
    const baseY = yAt(Math.min(Math.max(0, scale.min), scale.max));
    const area = `${d} L ${pts[n - 1].x.toFixed(2)} ${baseY.toFixed(2)} L ${pts[0].x.toFixed(2)} ${baseY.toFixed(2)} Z`;
    // The highlighted point: the largest value (the latest one on ties), or the last one.
    let hi = -1;
    if (highlight === "last") hi = n - 1;
    else if (highlight !== "none") v.forEach((x, i) => { if (hi < 0 || x >= v[hi]) hi = i; });
    const listed = labels.trim() ? splitList(labels).items : copy.months;
    const names = v.map((_, i) => listed[i] ?? "");
    return { ok: true as const, v, n, scale, tickText, left, pts, d, len, at, area, baseY, hi, names, decimals: parsed.decimals, fmt, yAt };
  }, [values, labels, highlight, copy]);

  // Header: title and unit, top-left. Long titles step down in size (counted in graphemes, not code units).
  const titleText = nfc(title.trim() || copy.title);
  const graphemes = [...new Intl.Segmenter(code, { granularity: "grapheme" }).segment(titleText)].length;
  const titleSize = graphemes <= 34 ? 64 : graphemes <= 52 ? 52 : 44;
  const unitRaw = unit.trim() === "-" ? "" : nfc(unit.trim() || copy.unit);
  const rise = (start: number, px = 24) => ({
    transform: `translateY(${tw(start, 0.8, px, 0, power3Out)}px)`,
    opacity: tw(start, 0.8, 0, 1, power3Out),
  });

  const exit = pr(exitAt, EXIT_DUR, power2In);
  const drift = tw(0, total, 0, 1, sineInOut);
  const glow = t < exitAt ? tw(0, 1.2, 0.3, 1, linear) : 1 - exit;

  const header = (
    <div style={{ position: "absolute", left: 160, top: 84, width: 1600 }}>
      {/* line-height 1.25 leaves room for stacked marks (ỗ, ế) above and the dot below. */}
      <div style={{ fontSize: titleSize, fontWeight: 800, letterSpacing: "-0.03em", wordSpacing: "0.06em", lineHeight: 1.25, maxWidth: 1600, textWrap: "balance", ...rise(0.15) }}>
        {titleText}
      </div>
      {unitRaw ? (
        <div style={{ marginTop: 10, fontSize: 30, fontWeight: 400, color: MUTED, lineHeight: 1.45, ...rise(0.3, 16) }}>
          {fill(copy.unitLine, "u", unitRaw)}
        </div>
      ) : null}
    </div>
  );

  const frameStyle = { background: BG, color: INK, fontFamily, overflow: "hidden" } as const;
  const stage = { position: "absolute" as const, inset: 0, opacity: 1 - exit, transform: `translateY(${-30 * exit}px)` };
  const glowLayer = (
    <div
      style={{
        position: "absolute", width: 1500, height: 1500, left: 980, top: -560, borderRadius: "50%",
        background: `radial-gradient(circle, color-mix(in srgb, ${accent} 18%, transparent) 0%, transparent 62%)`,
        opacity: glow, transform: `translate(${-140 * drift}px, ${70 * drift}px)`,
      }}
    />
  );

  // Bad input renders a readable message in the video instead of throwing.
  if (!chart.ok) {
    const reason =
      chart.kind === "bad" ? fill(copy.errBad, "x", chart.detail) : fill(chart.kind === "few" ? copy.errFew : copy.errMany, "n", String(chart.count));
    return (
      <AbsoluteFill lang={code} style={frameStyle}>
        {glowLayer}
        <div style={stage}>
          {header}
          <div
            style={{
              position: "absolute", left: 160, top: 380, width: 1280, padding: "44px 52px", borderRadius: 24,
              border: `2px solid ${accent}`, background: "rgba(246, 242, 234, 0.04)", ...rise(0.5),
            }}
          >
            <div style={{ fontSize: 44, fontWeight: 800, color: accent, lineHeight: 1.3 }}>{nfc(copy.errTitle)}</div>
            <div style={{ marginTop: 16, fontSize: 36, fontWeight: 600, lineHeight: 1.4 }}>{nfc(reason)}</div>
            <div style={{ marginTop: 20, fontSize: 30, fontWeight: 400, color: MUTED, lineHeight: 1.5 }}>{nfc(copy.errHint)}</div>
          </div>
        </div>
      </AbsoluteFill>
    );
  }

  const { v, n, scale, tickText, left, pts, d, len, at, area, baseY, hi, names, decimals, fmt, yAt } = chart;

  // The line draws along its length; each point pops when the line reaches it.
  const lineP = pr(LINE_AT, LINE_DUR, power2InOut);
  const drawn = evolvePath(lineP, d);
  const popAt = at.map((a) => LINE_AT + LINE_DUR * inverseEase(power2InOut, a));
  // The area follows the tip of the line (a clip that ends at the tip's x) and fades in as it goes.
  const tipX = lineP >= 1 ? W : (getPointAtLength(d, lineP * len)?.x ?? 0);
  const areaOpacity = tw(LINE_AT, LINE_DUR, 0.2, 1, linear);

  // Highlight: ring pulse, guide line to the axis, value label counting up.
  const hlP = pr(HL_AT, 0.5, power3Out);
  const unitGlued = unitRaw.startsWith("%"); // "42%" but "42 nghìn người", "199.000 ₫"
  // A symbol (₫, $, M) reads at number size; a word unit ("nghìn người") steps down and greys.
  const unitShort = [...new Intl.Segmenter(code, { granularity: "grapheme" }).segment(unitRaw)].length <= 2;
  const hp = hi >= 0 ? pts[hi] : null;
  // The label centres on its point, and leans inward near the edges so it stays inside the frame.
  const anchor = hp ? interpolate(hp.x, [left, left + 320, PLOT_RIGHT - 320, PLOT_RIGHT], [0.04, 0.5, 0.5, 0.96], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) : 0.5;
  // Above the point, unless the line comes down into it from above (a "last" point below its neighbour) and there is room below.
  const prevHigher = hi > 0 && v[hi - 1] > v[hi];
  const below = hp !== null && highlight === "last" && prevHigher && hp.y < PLOT_BOTTOM - 150;
  const spacing = (PLOT_RIGHT - left) / (n - 1);
  const guideFrom = hp ? (below ? hp.y + 130 : hp.y + 24) : 0; // the guide starts under the label when the label is below
  const labelSize = n > 9 ? 24 : 26;

  return (
    <AbsoluteFill lang={code} style={frameStyle}>
      {glowLayer}
      <div style={stage}>
        {header}

        <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ position: "absolute", left: 0, top: 0 }}>
          <defs>
            <linearGradient id={gradId} x1="0" y1={PLOT_TOP} x2="0" y2={Math.max(baseY, PLOT_TOP + 1)} gradientUnits="userSpaceOnUse">
              <stop offset="0" stopColor={accent} stopOpacity={0.3} />
              <stop offset="1" stopColor={accent} stopOpacity={0.02} />
            </linearGradient>
            <clipPath id={`${gradId}-clip`}>
              <rect x={0} y={0} width={Math.max(0, tipX)} height={H} />
            </clipPath>
          </defs>
          {/* Gridlines draw from the left, bottom to top, 0.05 s apart. The zero line is stronger. */}
          {scale.ticks.map((tick, i) => {
            const y = yAt(tick);
            const p = pr(0.35 + i * 0.05, 0.9, power3Out);
            const strong = tick === 0 || (i === 0 && scale.min > 0);
            return (
              <line
                key={i} x1={left} x2={left + (PLOT_RIGHT - left) * p} y1={y} y2={y}
                stroke={strong ? "rgba(246, 242, 234, 0.32)" : "rgba(246, 242, 234, 0.09)"} strokeWidth={2}
              />
            );
          })}
          {/* Area under the line, fading in while the line draws. */}
          <path d={area} fill={`url(#${gradId})`} opacity={areaOpacity} clipPath={`url(#${gradId}-clip)`} />
          {/* Highlight guide: a dashed line from the point down to the axis. */}
          {hp && hlP > 0 ? (
            <line
              x1={hp.x} x2={hp.x} y1={guideFrom} y2={guideFrom + Math.max(0, PLOT_BOTTOM - guideFrom) * hlP}
              stroke={accent} strokeOpacity={0.55} strokeWidth={2} strokeDasharray="6 8"
            />
          ) : null}
          <path
            d={d} fill="none" stroke={accent} strokeWidth={6} strokeLinecap="round" strokeLinejoin="round"
            strokeDasharray={drawn.strokeDasharray} strokeDashoffset={drawn.strokeDashoffset}
          />
          {/* Points pop in sequence along the line. */}
          {pts.map((p, i) => {
            const s = tw(popAt[i], 0.35, 0, 1, backOut);
            const isHi = i === hi;
            const r = isHi ? 11 + 5 * hlP : 10;
            return (
              <circle
                key={i} cx={p.x} cy={p.y} r={Math.max(0, r * s)} fill={isHi && hlP > 0 ? accent : BG} stroke={accent} strokeWidth={5}
                strokeOpacity={isHi ? 1 : 1 - 0.4 * hlP}
              />
            );
          })}
          {hp ? (
            <circle
              cx={hp.x} cy={hp.y} r={16 + 34 * pr(HL_AT, 0.9, power3Out)} fill="none" stroke={accent} strokeWidth={3}
              opacity={t < HL_AT ? 0 : 0.6 * (1 - pr(HL_AT, 0.9, linear))}
            />
          ) : null}
        </svg>

        {/* Y axis: tick values right-aligned to the gutter. */}
        {scale.ticks.map((tick, i) => (
          <div
            key={i}
            style={{
              position: "absolute", right: W - left + 22, top: yAt(tick), fontSize: 24, fontWeight: 600, color: FAINT, lineHeight: 1,
              fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap", transform: "translateY(-50%)", opacity: tw(0.6 + i * 0.05, 0.5, 0, 1, linear),
            }}
          >
            {tickText[i]}
          </div>
        ))}

        {/* X labels under each point; their width follows the spacing so 12 points still fit. */}
        {names.map((name, i) => (
          <div
            key={i}
            style={{
              position: "absolute", left: pts[i].x, top: PLOT_BOTTOM + 24, width: Math.min(260, spacing - 10), marginLeft: -Math.min(260, spacing - 10) / 2,
              textAlign: "center", fontSize: labelSize, fontWeight: 600, lineHeight: 1.3, textWrap: "balance",
              color: i === hi && hlP > 0 ? accent : MUTED,
              transform: `translateY(${tw(0.7 + i * 0.04, 0.6, 14, 0, power3Out)}px)`, opacity: tw(0.7 + i * 0.04, 0.6, 0, 1, power3Out),
            }}
          >
            {nfc(name)}
          </div>
        ))}

        {/* Value label on the highlighted point: counts up from 0, formatted per language. */}
        {hp ? (
          <div
            style={{
              position: "absolute", left: hp.x, top: below ? hp.y + 34 : hp.y - 34, whiteSpace: "nowrap",
              transform: `translate(${-anchor * 100}%, ${below ? 0 : -100}%) translateY(${(below ? -1 : 1) * 14 * (1 - hlP)}px)`,
              opacity: hlP, padding: "8px 22px 10px", borderRadius: 16, background: "rgba(13, 15, 20, 0.88)", border: `2px solid ${accent}`,
              display: "flex", alignItems: "baseline", gap: unitGlued ? 0 : 10,
            }}
          >
            <span style={{ fontSize: 56, fontWeight: 800, letterSpacing: "-0.03em", lineHeight: 1.2, fontVariantNumeric: "tabular-nums" }}>
              {fmt(tw(HL_AT, COUNT_DUR, 0, v[hi], power3Out), decimals)}
            </span>
            {unitRaw ? (
              <span style={{ fontSize: unitGlued ? 56 : unitShort ? 44 : 28, fontWeight: unitGlued ? 800 : 600, color: unitGlued || unitShort ? INK : MUTED, lineHeight: 1.2 }}>{unitRaw}</span>
            ) : null}
          </div>
        ) : null}
      </div>
    </AbsoluteFill>
  );
};
