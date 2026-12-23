// Kinetic title, Remotion version of the "kinetic-title" brief (same layout and timing as the HyperFrames entry).
// One file, one exported component: this is also the Remotion Element that `npx remotion elements use` installs.
import { loadFont } from "@remotion/google-fonts/BeVietnamPro";
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";

// Be Vietnam Pro (OFL-1.1) from Google Fonts. The "vietnamese" subset is required: with "latin" alone,
// accented letters fall back to another font without any warning.
const { fontFamily } = loadFont("normal", { weights: ["400", "600", "800"], subsets: ["latin", "vietnamese"] });

// Copy per language. Product name and accent come from props; everything else from here.
const COPY = {
  vi: { eyebrow: "Ra mắt", tagline: "Ghi chú bằng giọng nói, tự thành văn bản tiếng Việt." },
  en: { eyebrow: "Introducing", tagline: "Voice notes that turn into clean text, in any language." },
};

type Props = { lang?: "vi" | "en"; product?: string; accent?: string };

// GSAP's eases, so the motion matches the HyperFrames entry.
type Ease = (t: number) => number;
const power2In: Ease = (t) => t * t * t;
const power3Out: Ease = (t) => 1 - (1 - t) ** 4;
const power4Out: Ease = (t) => 1 - (1 - t) ** 5;
const expoIn: Ease = (p) => 2 ** (10 * (p - 1)) * p + p ** 6 * (1 - p); // GSAP 3.15 Expo
const expoOut: Ease = (t) => 1 - expoIn(1 - t);
const sineOut: Ease = (t) => Math.sin((t * Math.PI) / 2);
const sineInOut: Ease = (t) => -(Math.cos(Math.PI * t) - 1) / 2;

export const KineticTitle = ({ lang = "vi", product = "Nhịp", accent = "#ff8a3d" }: Props) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const t = frame / fps;
  // Exit counts back from the end, so a longer Sequence holds the title longer.
  const exitAt = durationInFrames / fps - 0.7;
  /** Value of a tween that runs from `start` for `dur` seconds. */
  const tw = (start: number, dur: number, from: number, to: number, ease: Ease) =>
    from + (to - from) * ease(interpolate(t, [start, start + dur], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }));

  const copy = COPY[lang === "en" ? "en" : "vi"];
  const nfc = (s: string) => String(s).normalize("NFC"); // decomposed marks split apart and miss the font subset
  // Split by grapheme, never by code unit: "ị" must stay one animated unit.
  const letters = [...new Intl.Segmenter(lang, { granularity: "grapheme" }).segment(nfc(product))].map((s) => s.segment);
  const words = nfc(copy.tagline).split(/(\s+)/);

  const exit = tw(exitAt, 0.6, 0, 1, power2In);
  const glowOpacity = t < exitAt ? tw(0, 1.2, 0.7, 1, sineOut) : 1 - exit;
  // Second beat, so the hold does not freeze: the bar leaves to the right and sweeps in again.
  const barOut = tw(3.3, 0.5, 0, 1, power2In), barAgain = t >= 3.85;
  const drift = tw(0, durationInFrames / fps, 0, 1, sineInOut);

  return (
    <AbsoluteFill lang={lang} style={{ background: "#0d0f14", color: "#f6f2ea", fontFamily, overflow: "hidden" }}>
      <div
        style={{
          position: "absolute", width: 1400, height: 1400, left: 900, top: -300, borderRadius: "50%",
          background: `radial-gradient(circle, color-mix(in srgb, ${accent} 38%, transparent) 0%, transparent 62%)`,
          opacity: glowOpacity, transform: `translate(${-120 * drift}px, ${60 * drift}px)`,
        }}
      />
      <div style={{ position: "absolute", left: 192, top: 300, width: 1536, transform: `translateY(${-60 * exit}px)`, opacity: 1 - exit }}>
        <div
          style={{
            fontSize: 34, fontWeight: 600, letterSpacing: "0.18em", textTransform: "uppercase", color: accent,
          }}
        >
          {nfc(copy.eyebrow)}
        </div>
        {/* The mask leaves 0.32em above the caps (stacked marks: Ẩ, Ỗ, Ữ) and 0.18em below the baseline (ị, ạ, descenders). */}
        <div style={{ overflow: "hidden", padding: "0.32em 0 0.18em", margin: "-0.12em 0 -0.18em", fontSize: 220, lineHeight: 1.05 }}>
          <div style={{ fontWeight: 800, letterSpacing: "-0.035em", whiteSpace: "nowrap" }}>
            {letters.map((ch, i) => (
              <span key={i} style={{ display: "inline-block", whiteSpace: "pre", transform: `translateY(${tw(0.05 + i * 0.045, 0.9, 155, 0, expoOut)}%)` }}>
                {ch}
              </span>
            ))}
          </div>
        </div>
        <div
          style={{
            height: 14, width: 520, marginTop: 46, background: accent, borderRadius: 7, transformOrigin: "0 50%",
            transform: `translateX(${barAgain ? 0 : 520 * barOut}px) scaleX(${barAgain ? tw(3.85, 0.8, 0, 1, power4Out) : tw(0.85, 0.8, 0, 1, power4Out) * (1 - barOut)})`,
          }}
        />
        <div style={{ marginTop: 44, fontSize: 54, fontWeight: 400, lineHeight: 1.35, maxWidth: 1400 }}>
          {words.map((w, i) => (
            <span
              key={i}
              style={{
                display: "inline-block", whiteSpace: "pre",
                transform: `translateY(${tw(1.15 + i * 0.035, 0.6, 28, 0, power3Out)}px)`, opacity: tw(1.15 + i * 0.035, 0.6, 0, 1, power3Out),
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
