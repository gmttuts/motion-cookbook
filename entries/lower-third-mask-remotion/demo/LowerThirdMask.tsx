// Mask-sweep lower third, Remotion version of the "lower-third-mask" brief (same layout and timing as the HyperFrames entry).
// Adapted from HyperFrames' lt-mask-reveal block by HeyGen (Apache-2.0); see NOTICE.md.
// One file, one exported component: this is also the Remotion Element that `npx remotion elements use` installs.
import { loadFont } from "@remotion/google-fonts/BeVietnamPro";
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";

// Be Vietnam Pro (OFL-1.1) from Google Fonts. The "vietnamese" subset is required: with "latin" alone,
// accented letters fall back to another font without any warning.
const { fontFamily } = loadFont("normal", { weights: ["600", "800"], subsets: ["latin", "vietnamese"] });

// Copy per language. Name and accent come from props; the role from here.
const COPY = {
  vi: { role: "Nhà sáng lập · Nhịp" },
  en: { role: "Founder · Nhịp" },
};

type Props = { lang?: "vi" | "en"; name?: string; accent?: string };

// GSAP's eases, so the motion matches the HyperFrames entry.
type Ease = (t: number) => number;
const linear: Ease = (t) => t;
const power2In: Ease = (t) => t * t * t;
const power2InOut: Ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const power3Out: Ease = (t) => 1 - (1 - t) ** 4;

export const LowerThirdMask = ({ lang = "vi", name = "Đặng Ngọc Hằng", accent = "#ffd23f" }: Props) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const t = frame / fps;
  const total = durationInFrames / fps;
  // Exit counts back from the end, so a longer Sequence holds the lower third longer.
  const exitAt = total - 0.55;
  /** Value of a tween that runs from `start` for `dur` seconds. */
  const tw = (start: number, dur: number, from: number, to: number, ease: Ease) =>
    from + (to - from) * ease(interpolate(t, [start, start + dur], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }));

  const copy = COPY[lang === "en" ? "en" : "vi"];
  const nfc = (s: string) => String(s).normalize("NFC"); // decomposed marks split apart and miss the font subset

  // An accent sweep crosses left to right; the name is wiped in behind it; the role fades up.
  // Exit: the name wipes out to the right (its left inset grows), the role fades.
  const clipRight = tw(0.16, 0.5, 100, 0, power2InOut);
  const clipLeft = tw(exitAt + 0.05, 0.4, 0, 100, power2In);
  const sweepOpacity = tw(0.1, 0.12, 0, 1, linear) * tw(0.6, 0.15, 1, 0, linear);
  const trackX = tw(0.12, 0.55, 0, 100, power2InOut);
  const roleY = tw(0.55, 0.5, 14, 0, power3Out);
  const roleOpacity = tw(0.55, 0.5, 0, 1, power3Out) * tw(exitAt, 0.3, 1, 0, power2In);
  // The plate drifts slowly so the frame reads as footage, not a still.
  const drift = tw(0, total, 0, 1, linear);

  return (
    <AbsoluteFill lang={lang} style={{ background: "#10151c", fontFamily, overflow: "hidden" }}>
      {/* Stand-in for footage: the lower third is meant to sit over video. Replace the plate with <OffthreadVideo> in real use. */}
      <div
        style={{
          position: "absolute", inset: -80, transform: `translate(${-50 * drift}px, ${-20 * drift}px)`,
          background:
            "radial-gradient(60% 70% at 70% 35%, #3a5a78 0%, transparent 70%), radial-gradient(50% 60% at 20% 80%, #5a3b52 0%, transparent 70%), linear-gradient(160deg, #1b2733, #0e1218)",
        }}
      />
      {/* Drop the scrim if the footage is dark enough. */}
      <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 520, background: "linear-gradient(to top, rgba(0,0,0,0.55), transparent)" }} />
      <div style={{ position: "absolute", left: 130, bottom: 122, display: "flex", flexDirection: "column", alignItems: "flex-start" }}>
        <div style={{ position: "relative", overflow: "hidden", fontSize: 76 }}>
          {/* clip-path: inset() clips to the name's own box, so the padding sits on the name:
              0.34em above for stacked marks (Ằ, Ặ, Ễ), 0.26em below for descenders and the dot below (g, ọ, ạ). */}
          <div
            style={{
              padding: "0.34em 0.1em 0.26em 0", fontWeight: 800, color: "#ffffff", lineHeight: 1, letterSpacing: "-0.02em",
              whiteSpace: "nowrap", textShadow: "0 2px 22px rgba(0, 0, 0, 0.45)", clipPath: `inset(0 ${clipRight}% 0 ${clipLeft}%)`,
            }}
          >
            {nfc(name)}
          </div>
          {/* The sweep rides a track as wide as the name, so its travel follows the text instead of a fixed number. */}
          <div style={{ position: "absolute", top: "0.3em", bottom: "0.2em", left: 0, width: "100%", pointerEvents: "none", transform: `translateX(${trackX}%)` }}>
            <div style={{ position: "absolute", top: 0, bottom: 0, left: 0, width: 8, background: accent, opacity: sweepOpacity }} />
          </div>
        </div>
        <div
          style={{
            fontSize: 30, fontWeight: 600, color: "#e7eaf0", lineHeight: 1.3, letterSpacing: "0.02em", whiteSpace: "nowrap",
            textShadow: "0 2px 16px rgba(0, 0, 0, 0.45)", transform: `translateY(${roleY}px)`, opacity: roleOpacity,
          }}
        >
          {nfc(copy.role)}
        </div>
      </div>
    </AbsoluteFill>
  );
};
