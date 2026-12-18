// Logo sting, Remotion version of the "logo-sting" brief (same layout, copy and timing as the HyperFrames entry).
// One file, one exported component: this is also the Remotion Element that `npx remotion elements use` installs.
import { loadFont } from "@remotion/google-fonts/BeVietnamPro";
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";

// Be Vietnam Pro (OFL-1.1) from Google Fonts. The "vietnamese" subset is required: with "latin" alone,
// accented letters fall back to another font without any warning.
const { fontFamily } = loadFont("normal", { weights: ["400", "800"], subsets: ["latin", "vietnamese"] });

// Copy per language. Wordmark and accent come from props; the tagline from here.
const COPY = {
  vi: { tagline: "Nói là thành chữ." },
  en: { tagline: "Your voice, written down." },
};

const GROUND = "#0d0f14";
const INK = "#f6f2ea";
const MUTED = "#a9b0bc";

// The mark: a 200×200 rounded square, its outline, and five bars (a beat, not a spectrum).
// Swap BARS for your own shape inside the 200×200 box.
const FILL_D = "M56 0H144A56 56 0 0 1 200 56V144A56 56 0 0 1 144 200H56A56 56 0 0 1 0 144V56A56 56 0 0 1 56 0Z";
const LINE_D = "M100 5H144A51 51 0 0 1 195 56V144A51 51 0 0 1 144 195H56A51 51 0 0 1 5 144V56A51 51 0 0 1 56 5Z";
const BARS = [
  { x: 35, y: 78, h: 44 },
  { x: 63, y: 52, h: 96 },
  { x: 91, y: 36, h: 128 },
  { x: 119, y: 60, h: 80 },
  { x: 147, y: 80, h: 40 },
];

type Props = { lang?: "vi" | "en"; accent?: string; brand?: string };

// GSAP's eases, so the motion matches the HyperFrames entry.
type Ease = (t: number) => number;
const linear: Ease = (t) => t;
const power3Out: Ease = (t) => 1 - (1 - t) ** 4;
const power3InOut: Ease = (t) => (t < 0.5 ? 8 * t ** 4 : 1 - (2 - 2 * t) ** 4 / 2);
const expoIn: Ease = (p) => 2 ** (10 * (p - 1)) * p + p ** 6 * (1 - p); // GSAP 3.15 Expo
const expoOut: Ease = (t) => 1 - expoIn(1 - t);
const expoInOut: Ease = (t) => (t < 0.5 ? expoIn(2 * t) / 2 : 1 - expoIn(2 * (1 - t)) / 2);
const sineOut: Ease = (t) => Math.sin((t * Math.PI) / 2);
const sineInOut: Ease = (t) => -(Math.cos(Math.PI * t) - 1) / 2;

export const LogoSting = ({ lang = "vi", accent = "#ff8a3d", brand = "Nhịp" }: Props) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const t = frame / fps;
  /** Value of a tween that runs from `start` for `dur` seconds. */
  const tw = (start: number, dur: number, from: number, to: number, ease: Ease) =>
    from + (to - from) * ease(interpolate(t, [start, start + dur], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }));

  const l = lang === "en" ? "en" : "vi";
  const nfc = (s: string) => String(s).normalize("NFC"); // decomposed marks fall outside the font's Vietnamese subset
  // Tagline split into words (spaces kept), each word whole, so no mark is separated from its letter.
  const words = nfc(COPY[l].tagline).split(/(\s+)/).filter((w) => w !== "");

  // The glow mixes the accent into the ground itself, so the falloff ends exactly on the ground with no ring.
  const mix = (pct: number) => `color-mix(in srgb, ${accent} ${pct}%, ${GROUND})`;
  const glow = `radial-gradient(820px 820px at 50% 50%, ${mix(20)} 0%, ${mix(14)} 22%, ${mix(8)} 44%, ${mix(3.4)} 66%, ${mix(1)} 84%, ${GROUND} 100%)`;

  // 1. Outline draws on, clockwise from the top. 2. Fill grows from the centre. 3. Bars beat up, left to right.
  const fillScale = tw(0.66, 0.55, 0, 1, expoOut);
  // 4. The mark slides to its slot while the wordmark comes out from behind it (from 1.78 s, once the mark has cleared the mask edge).
  const shift = tw(1.3, 0.95, 50, 0, expoInOut);
  const word = tw(1.78, 1.0, -104, 0, expoOut);

  return (
    <AbsoluteFill lang={l} style={{ background: GROUND, color: INK, fontFamily, overflow: "hidden" }}>
      <div
        style={{
          position: "absolute", inset: -80, background: glow,
          opacity: tw(0, 2.2, 0, 1, sineOut), transform: `translateX(${tw(0, durationInFrames / fps, -50, 50, sineInOut)}px)`,
        }}
      />
      {/* Full-frame centring: the lockup row, then the tagline under it. */}
      <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
        <div style={{ display: "flex", alignItems: "center" }}>
          {/* The mark's slot in the final lockup. The mark itself lives in the shift layer so it can start centred alone. */}
          <div style={{ width: 200, height: 200, flex: "none" }} />
          {/* Gap + wordmark. The shift layer spans exactly that width, so translateX(50%) on it moves the mark by
              half of (gap + wordmark): the mark starts centred on the frame whatever the brand name's length. */}
          <div style={{ position: "relative", paddingLeft: 60 }}>
            <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: "100%", zIndex: 2, pointerEvents: "none", transform: `translateX(${shift}%)` }}>
              <svg viewBox="0 0 200 200" aria-hidden="true" style={{ position: "absolute", right: "100%", top: "50%", marginTop: -100, width: 200, height: 200, overflow: "visible" }}>
                {/* The fill is the same rounded square as the outline; it grows from the centre into the stroke. */}
                <path d={FILL_D} fill={accent} transform={`translate(100 100) scale(${fillScale}) translate(-100 -100)`} />
                <path
                  d={LINE_D} pathLength={1} fill="none" stroke={accent} strokeWidth={10} strokeLinecap="round" strokeLinejoin="round"
                  strokeDasharray="1 1" strokeDashoffset={tw(0.1, 0.72, 1, 0, power3InOut)} opacity={tw(0.1, 0.08, 0, 1, linear)}
                />
                <g fill={GROUND}>
                  {BARS.map((b, i) => {
                    const cx = b.x + 8;
                    const cy = b.y + b.h / 2;
                    const s = tw(0.84 + i * 0.06, 0.6, 0, 1, expoOut);
                    return <rect key={i} x={b.x} y={b.y} width={16} height={b.h} rx={8} transform={`translate(${cx} ${cy}) scale(1 ${s}) translate(${-cx} ${-cy})`} />;
                  })}
                </g>
              </svg>
            </div>
            {/* Wordmark mask: 0.32em above for stacked marks, 0.22em below for the dot under "ị" and the "p" descender.
                Negative margins give the space back to the layout. */}
            <div style={{ overflow: "hidden", fontSize: 184, lineHeight: 1, padding: "0.32em 0.04em 0.22em 0", margin: "-0.32em 0 -0.22em 0" }}>
              <div style={{ fontWeight: 800, letterSpacing: "-0.04em", whiteSpace: "nowrap", position: "relative", top: "-0.04em", transform: `translateX(${word}%)` }}>
                {nfc(brand || "Nhịp")}
              </div>
            </div>
          </div>
        </div>
        {/* 5. The tagline settles in word by word, then everything holds to the end. */}
        <div style={{ marginTop: 64, fontSize: 46, fontWeight: 400, lineHeight: 1.3, color: MUTED, letterSpacing: "0.005em", whiteSpace: "nowrap" }}>
          {words.map((w, i) => (
            <span
              key={i}
              style={{
                display: "inline-block", whiteSpace: "pre",
                transform: `translateY(${tw(1.88 + i * 0.07, 0.7, 18, 0, power3Out)}px)`, opacity: tw(1.88 + i * 0.07, 0.7, 0, 1, power3Out),
              }}
            >
              {w}
            </span>
          ))}
        </div>
      </div>
    </AbsoluteFill>
  );
};
