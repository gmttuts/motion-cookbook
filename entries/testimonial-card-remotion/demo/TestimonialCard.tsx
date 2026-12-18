// Testimonial card, Remotion version of the "testimonial-card" brief (same layout, copy and timing as the HyperFrames entry).
// One file, one exported component: this is also the Remotion Element that `npx remotion elements use` installs.
import { loadFont } from "@remotion/google-fonts/BeVietnamPro";
import { AbsoluteFill, interpolate, interpolateColors, useCurrentFrame, useVideoConfig } from "remotion";

// Be Vietnam Pro (OFL-1.1) from Google Fonts. The "vietnamese" subset is required: with "latin" alone,
// accented letters fall back to another font without any warning.
const { fontFamily } = loadFont("normal", { weights: ["400", "600", "800"], subsets: ["latin", "vietnamese"] });

// Copy per language. Name, accent and language come from props; everything else from here.
// The "Sample content" tag stays until the quote is real and its speaker agreed.
const COPY = {
  vi: {
    tag: "Nội dung mẫu",
    quote: "Phỏng vấn xong là có bản ghi. Tôi chỉ việc nói, Nhịp chép lại đúng từng dấu.",
    role: "Phóng viên tự do · người dùng mẫu",
  },
  en: {
    tag: "Sample content",
    quote: "The transcript is ready the moment the interview ends. I just talk, and Nhịp gets every accent right.",
    role: "Freelance reporter · sample user",
  },
};

const GROUND = "#ece6dc";
const CARD = "#fffdf9";
const INK = "#1b1d23";
const MUTED = "#6f685e";
const LINE = "#e6dfd3";
const STAR_OFF = "#e3ddd2";
const STARS = 5;
// Five-point star in a 48×48 box.
const STAR = "M24 3.5l6.1 13.2 14.4 1.6-10.7 9.8 3 14.2L24 35.1 11.2 42.3l3-14.2L3.5 18.3l14.4-1.6z";

type Props = { lang?: "vi" | "en"; name?: string; accent?: string };

// GSAP's eases, so the motion matches the HyperFrames entry.
type Ease = (t: number) => number;
const power1Out: Ease = (t) => 1 - (1 - t) ** 2;
const power2In: Ease = (t) => t * t * t;
const power3Out: Ease = (t) => 1 - (1 - t) ** 4;
// GSAP 3.15 expo: easeIn(p) = 2^(10(p-1))·p + p^6·(1-p), so expo.out lands exactly on 1 (not 1 - 2^-10t).
const expoIn: Ease = (p) => 2 ** (10 * (p - 1)) * p + p ** 6 * (1 - p);
const expoOut: Ease = (t) => 1 - expoIn(1 - t);

export const TestimonialCard = ({ lang = "vi", name = "Đỗ Ngọc Ánh", accent = "#e4572e" }: Props) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const t = frame / fps;
  // Exit counts back from the end, so a longer Sequence holds the card longer.
  const exitAt = durationInFrames / fps - 0.55;
  /** Progress (0..1, eased) of a tween that runs from `start` for `dur` seconds. */
  const pr = (start: number, dur: number, ease: Ease) =>
    ease(interpolate(t, [start, start + dur], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }));
  /** Value of a tween that runs from `start` for `dur` seconds. */
  const tw = (start: number, dur: number, from: number, to: number, ease: Ease) => from + (to - from) * pr(start, dur, ease);

  const l = lang === "en" ? "en" : "vi";
  const copy = COPY[l];
  const nfc = (s: string) => String(s).normalize("NFC"); // decomposed marks split apart and miss the font subset
  const who = nfc(name || "Đỗ Ngọc Ánh").trim();

  // Initials: first grapheme of the first and last word, never split by code unit. Tone marks are dropped
  // ("Ánh" -> "A", else "Đỗ Ngọc Ánh" reads as the word "ĐÁ"), letter marks stay (Đ, Ơ, Ư, Ă, Â).
  const seg = new Intl.Segmenter(l, { granularity: "grapheme" });
  const TONES = /[\u0300\u0301\u0303\u0309\u0323]/g;
  const first = (w: string) => ([...seg.segment(w)][0]?.segment ?? "").normalize("NFD").replace(TONES, "").normalize("NFC");
  const parts = who.split(/\s+/);
  const initials = (first(parts[0]) + (parts.length > 1 ? first(parts[parts.length - 1]) : "")).toLocaleUpperCase(l);

  // Quote: one inline-block per word and per space; only words animate. The closing mark rides on the last word.
  const tokens = nfc(copy.quote).split(/(\s+)/);
  let wordIndex = 0;

  const exit = pr(exitAt, 0.45, power2In);
  const rise = (start: number) => ({ transform: `translateX(${tw(start, 0.6, -18, 0, expoOut)}px)`, opacity: tw(start, 0.6, 0, 1, expoOut) });

  return (
    <AbsoluteFill lang={l} style={{ background: GROUND, color: INK, fontFamily, overflow: "hidden" }}>
      <div
        style={{
          position: "absolute", inset: 0,
          background: `radial-gradient(70% 90% at 18% 10%, color-mix(in srgb, ${accent} 12%, transparent) 0%, transparent 70%)`,
        }}
      />
      {/* The card grows with its quote (2 lines in vi, 3 in en) and stays centred. */}
      <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center" }}>
        <div
          style={{
            position: "relative", width: 1440, padding: "56px 120px 72px", boxSizing: "border-box", borderRadius: 36, background: CARD,
            boxShadow: "0 2px 4px rgba(60, 45, 30, 0.05), 0 30px 80px rgba(60, 45, 30, 0.12)",
            transform: `translateY(${-30 * exit}px)`, opacity: 1 - exit,
          }}
        >
          {/* "Sample content" tag: the card can never pass as a real review. */}
          <div
            style={{
              position: "absolute", right: 56, top: 52, padding: "8px 24px 6px", border: `2px solid ${LINE}`, borderRadius: 999,
              fontSize: 28, fontWeight: 600, lineHeight: 1.4, letterSpacing: "0.01em", color: MUTED,
            }}
          >
            {nfc(copy.tag)}
          </div>
          <div
            style={{
              marginLeft: -8, fontSize: 260, fontWeight: 800, lineHeight: 1, height: 150, width: 150, color: accent, transformOrigin: "30% 40%",
              transform: `scale(${tw(0.15, 0.8, 0.6, 1, expoOut)})`, opacity: tw(0.15, 0.8, 0, 1, expoOut),
            }}
          >
            “
          </div>
          <div style={{ width: 1180, fontSize: 60, fontWeight: 600, lineHeight: 1.38, letterSpacing: "-0.012em", textWrap: "pretty" }}>
            {tokens.map((tok, i) => {
              const last = i === tokens.length - 1;
              const close = last ? <span style={{ color: accent }}>”</span> : null;
              if (/^\s+$/.test(tok)) return <span key={i} style={{ display: "inline-block", whiteSpace: "pre" }}>{tok}{close}</span>;
              // Each word resolves from an 8 px blur, 0.075 s after the previous one.
              const at = 0.4 + wordIndex++ * 0.075;
              return (
                <span
                  key={i}
                  style={{
                    display: "inline-block", whiteSpace: "pre",
                    opacity: tw(at, 0.45, 0, 1, power3Out), filter: `blur(${tw(at, 0.45, 8, 0, power3Out)}px)`,
                  }}
                >
                  {tok}
                  {close}
                </span>
              );
            })}
          </div>
          <div
            style={{
              marginTop: 60, paddingTop: 44, borderTop: `2px solid ${LINE}`, display: "flex", alignItems: "center", justifyContent: "space-between",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 28 }}>
              {/* Initials avatar drawn in CSS: no photo of anyone. */}
              <div
                style={{
                  width: 104, height: 104, boxSizing: "border-box", borderRadius: "50%", background: accent, color: "#fff",
                  display: "flex", alignItems: "center", justifyContent: "center", fontSize: 38, fontWeight: 800, letterSpacing: "0.02em",
                  lineHeight: 1, paddingTop: 4, transform: `scale(${tw(2.15, 0.6, 0.8, 1, expoOut)})`, opacity: tw(2.15, 0.6, 0, 1, expoOut),
                }}
              >
                {initials}
              </div>
              <div>
                <div style={{ fontSize: 38, fontWeight: 800, lineHeight: 1.35, letterSpacing: "-0.01em", ...rise(2.25) }}>{who}</div>
                <div style={{ fontSize: 28, fontWeight: 400, lineHeight: 1.4, color: MUTED, ...rise(2.33) }}>{nfc(copy.role)}</div>
              </div>
            </div>
            <div style={{ display: "flex", gap: 12 }}>
              {/* Stars fill with the accent one by one, 0.12 s apart. */}
              {Array.from({ length: STARS }, (_, i) => {
                const at = 2.55 + i * 0.12;
                return (
                  <svg key={i} viewBox="0 0 48 48" aria-hidden="true" style={{ width: 48, height: 48, display: "block", transform: `scale(${tw(at, 0.5, 0.7, 1, expoOut)})` }}>
                    <path d={STAR} fill={interpolateColors(pr(at, 0.25, power1Out), [0, 1], [STAR_OFF, accent])} />
                  </svg>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};
