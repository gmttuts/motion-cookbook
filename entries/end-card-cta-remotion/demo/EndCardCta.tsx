// Call-to-action end card, Remotion version of the "end-card-cta" brief (same layout and timing as the HyperFrames entry).
// One file, one exported component: this is also the Remotion Element that `npx remotion elements use` installs.
import type { ReactNode } from "react";
import { loadFont } from "@remotion/google-fonts/BeVietnamPro";
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";

// Be Vietnam Pro (OFL-1.1) from Google Fonts. The "vietnamese" subset is required: with "latin" alone,
// accented letters fall back to another font without any warning.
const { fontFamily } = loadFont("normal", { weights: ["600", "800"], subsets: ["latin", "vietnamese"] });

// Copy per language. Words between *stars* take the accent colour. Brand, URL, headline and accent come from props.
const COPY = {
  vi: { headline: "Tải Nhịp *miễn phí* hôm nay", phone: "Tải cho điện thoại", desktop: "Tải cho máy tính" },
  en: { headline: "Get Nhịp *free* today", phone: "Download for phone", desktop: "Download for desktop" },
};

const GROUND = "#0d0f14";
const INK = "#f6f2ea";

type Props = { lang?: "vi" | "en"; accent?: string; brand?: string; url?: string; headline?: string };

// GSAP's eases, so the motion matches the HyperFrames entry.
type Ease = (t: number) => number;
const power3Out: Ease = (t) => 1 - (1 - t) ** 4;
const power4Out: Ease = (t) => 1 - (1 - t) ** 5;
const expoIn: Ease = (p) => 2 ** (10 * (p - 1)) * p + p ** 6 * (1 - p); // GSAP 3.15 Expo
const expoOut: Ease = (t) => 1 - expoIn(1 - t);
const sineOut: Ease = (t) => Math.sin((t * Math.PI) / 2);
const sineInOut: Ease = (t) => -(Math.cos(Math.PI * t) - 1) / 2;

export const EndCardCta = ({ lang = "vi", accent = "#ff8a3d", brand = "Nhịp", url = "nhip.example", headline = "" }: Props) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const t = frame / fps;
  /** Value of a tween that runs from `start` for `dur` seconds. */
  const tw = (start: number, dur: number, from: number, to: number, ease: Ease) =>
    from + (to - from) * ease(interpolate(t, [start, start + dur], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }));

  const copy = COPY[lang === "en" ? "en" : "vi"];
  const nfc = (s: string) => String(s).normalize("NFC"); // decomposed marks split apart and miss the font subset

  // Headline: split by word (never by character), each word in its own mask; *starred* words take the accent.
  // The mask leaves 0.32em above (stacked marks: ễ, ộ), 0.22em below (the dot below: ị, ạ) and 0.08em at the
  // sides (negative letter-spacing lets the last glyph overhang its box), paid back with negative margins.
  const nodes: ReactNode[] = [];
  let n = 0;
  nfc(headline || copy.headline).split(/(\*[^*]+\*)/).forEach((part) => {
    const hl = /^\*.*\*$/.test(part);
    (hl ? part.slice(1, -1) : part).split(/(\s+)/).forEach((w) => {
      if (!w) return;
      if (/^\s+$/.test(w)) { nodes.push(" "); return; }
      const i = n++;
      nodes.push(
        <span key={i} style={{ display: "inline-block", overflow: "hidden", verticalAlign: "top", padding: "0.32em 0.08em 0.22em", margin: "-0.32em -0.08em -0.22em" }}>
          <span style={{ display: "inline-block", whiteSpace: "pre", color: hl ? accent : undefined, transform: `translateY(${tw(0.45 + i * 0.08, 0.95, 160, 0, expoOut)}%)` }}>
            {w}
          </span>
        </span>,
      );
    });
  });

  // Opaque and larger than the frame: the gradient mixes the accent into the ground colour itself, so the
  // falloff ends exactly on the ground with no visible ring, and the slow drift never shows an edge.
  const mix = (pct: number) => `color-mix(in srgb, ${accent} ${pct}%, ${GROUND})`;
  const glow = `radial-gradient(1000px 760px at 50% 50%, ${mix(16)} 0%, ${mix(11.2)} 22%, ${mix(6.4)} 44%, ${mix(2.72)} 66%, ${mix(0.8)} 84%, ${GROUND} 100%)`;

  const pill = (i: number) => ({
    display: "flex", alignItems: "center", gap: 18, height: 104, padding: "0 46px 0 38px", borderRadius: 52,
    fontSize: 34, fontWeight: 600, lineHeight: 1.3, whiteSpace: "nowrap" as const,
    transform: `translateY(${tw(1.5 + i * 0.12, 0.9, 36, 0, expoOut)}px)`, opacity: tw(1.5 + i * 0.12, 0.9, 0, 1, expoOut),
  });
  const icon = { width: 44, height: 44, flex: "none", fill: "none", stroke: "currentColor", strokeWidth: 2.6, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };

  return (
    <AbsoluteFill lang={lang} style={{ background: GROUND, color: INK, fontFamily, overflow: "hidden" }}>
      <div
        style={{
          position: "absolute", inset: -80, background: glow,
          opacity: tw(0, 1.6, 0.4, 1, sineOut), transform: `translateY(${tw(0, durationInFrames / fps, 40, -40, sineInOut)}px)`,
        }}
      />
      <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", textAlign: "center" }}>
        {/* 1. The brand lockup is already there on the cut (frame 0 is never empty) and settles into place. */}
        <div style={{ display: "flex", alignItems: "center", gap: 22, transform: `translateY(${tw(0, 0.8, 26, 0, expoOut)}px)`, opacity: tw(0, 0.8, 0.35, 1, expoOut) }}>
          {/* The brand mark: swap in your own SVG; the rounded square takes the accent. */}
          <svg viewBox="0 0 200 200" aria-hidden="true" style={{ width: 76, height: 76, flex: "none" }}>
            <path fill={accent} d="M56 0H144A56 56 0 0 1 200 56V144A56 56 0 0 1 144 200H56A56 56 0 0 1 0 144V56A56 56 0 0 1 56 0Z" />
            <g fill={GROUND}>
              <rect x="35" y="78" width="16" height="44" rx="8" />
              <rect x="63" y="52" width="16" height="96" rx="8" />
              <rect x="91" y="36" width="16" height="128" rx="8" />
              <rect x="119" y="60" width="16" height="80" rx="8" />
              <rect x="147" y="80" width="16" height="40" rx="8" />
            </g>
          </svg>
          <div style={{ fontSize: 60, fontWeight: 800, letterSpacing: "-0.035em", lineHeight: 1.3 }}>{nfc(brand || "Nhịp")}</div>
        </div>
        {/* 2. The call to action rises word by word out of its masks. */}
        <div style={{ marginTop: 76, fontSize: 112, fontWeight: 800, letterSpacing: "-0.03em", lineHeight: 1.12, maxWidth: 1640, textWrap: "balance" }}>
          {nodes}
        </div>
        {/* 3. The URL rises 18 px as it fades in (inline-block: transforms do not apply to inline spans), then its underline sweeps. */}
        <div style={{ marginTop: 46, position: "relative", fontSize: 48, fontWeight: 600, letterSpacing: "0.01em", lineHeight: 1.3 }}>
          <span style={{ display: "inline-block", transform: `translateY(${tw(1.15, 0.7, 18, 0, power3Out)}px)`, opacity: tw(1.15, 0.7, 0, 1, power3Out) }}>{nfc(url || "nhip.example")}</span>
          <div
            style={{
              position: "absolute", left: 0, right: 0, bottom: -14, height: 4, borderRadius: 2, background: accent,
              transformOrigin: "0 50%", transform: `scaleX(${tw(1.35, 0.8, 0, 1, power4Out)})`,
            }}
          />
        </div>
        {/* 4. The two download pills, primary first. Generic line icons, never a store badge. */}
        <div style={{ marginTop: 84, display: "flex", gap: 28 }}>
          <div style={{ ...pill(0), background: accent, color: GROUND }}>
            <svg viewBox="0 0 44 44" aria-hidden="true" style={icon}><rect x="12" y="3" width="20" height="38" rx="5" /><path d="M19 35h6" /></svg>
            <span>{nfc(copy.phone)}</span>
          </div>
          <div style={{ ...pill(1), background: "rgba(246, 242, 234, 0.05)", color: INK, boxShadow: "inset 0 0 0 2px rgba(246, 242, 234, 0.28)" }}>
            <svg viewBox="0 0 44 44" aria-hidden="true" style={icon}><rect x="8" y="9" width="28" height="19" rx="3" /><path d="M3 35h38" /></svg>
            <span>{nfc(copy.desktop)}</span>
          </div>
        </div>
        {/* From about 2.5 s the frame holds still to the end: this is the end card. */}
      </div>
    </AbsoluteFill>
  );
};
