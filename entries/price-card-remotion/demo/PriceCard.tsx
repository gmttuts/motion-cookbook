// Price card, Remotion version of the "price-card" brief (same layout, copy and timing as the HyperFrames entry).
// One file, one exported component: this is also the Remotion Element that `npx remotion elements use` installs.
import { loadFont } from "@remotion/google-fonts/BeVietnamPro";
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";

// Be Vietnam Pro (OFL-1.1) from Google Fonts. The "vietnamese" subset is required: with "latin" alone,
// accented letters and the dong sign ₫ (U+20AB) fall back to another font without any warning.
const { fontFamily } = loadFont("normal", { weights: ["400", "600", "800"], subsets: ["latin", "vietnamese"] });

// Copy per language. The plan name and both prices come from props; another currency: change locale and currency.
const COPY = {
  vi: {
    locale: "vi-VN", currency: "VND", per: "/tháng",
    desc: "Cho người ghi chú bằng giọng nói mỗi ngày",
    perks: ["Ghi âm không giới hạn thời lượng", "Tự chấm câu, viết hoa đúng chỗ", "Đồng bộ điện thoại và máy tính"],
    cta: "Dùng thử miễn phí 14 ngày", note: "Giá minh hoạ",
  },
  en: {
    locale: "en-US", currency: "USD", per: "/month",
    desc: "For people who speak their notes every day",
    perks: ["Unlimited recording time", "Punctuation and capitals, automatic", "Syncs between phone and computer"],
    cta: "Try it free for 14 days", note: "Sample pricing",
  },
};

const GROUND = "#0d0f14";
const CARD = "#151922";
const INK = "#f6f2ea";
const MUTED = "#9aa1ad";
const CHECK_D = "M14.5 23.5 L20.5 29.5 L31.5 17";

type Props = { lang?: "vi" | "en"; plan?: string; price_vnd?: number; price_usd?: number; accent?: string };

// GSAP's eases, so the motion matches the HyperFrames entry.
type Ease = (t: number) => number;
const power1Out: Ease = (t) => 1 - (1 - t) ** 2;
const power2In: Ease = (t) => t ** 3;
const power2Out: Ease = (t) => 1 - (1 - t) ** 3;
const power2InOut: Ease = (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2);
const power3In: Ease = (t) => t ** 4;
const power3Out: Ease = (t) => 1 - (1 - t) ** 4;
const power4Out: Ease = (t) => 1 - (1 - t) ** 5;
const expoIn: Ease = (p) => 2 ** (10 * (p - 1)) * p + p ** 6 * (1 - p); // GSAP 3.15 Expo
const expoOut: Ease = (t) => 1 - expoIn(1 - t);
const sineOut: Ease = (t) => Math.sin((t * Math.PI) / 2);

export const PriceCard = ({ lang = "vi", plan = "Nhịp Pro", price_vnd = 199000, price_usd = 7.99, accent = "#3ddc97" }: Props) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const t = frame / fps;
  // The card and the plan name are there from the first frame, so the video never opens on an empty screen.
  // Exit counts back from the end, so a longer Sequence holds the card longer.
  const exitAt = durationInFrames / fps - 0.55;
  /** Value of a tween that runs from `start` for `dur` seconds. */
  const tw = (start: number, dur: number, from: number, to: number, ease: Ease) =>
    from + (to - from) * ease(interpolate(t, [start, start + dur], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }));

  // Second beat, so the hold does not freeze: the check marks nod one after another, then the button.
  const nod = (start: number, up: number, down: number, by: number) => (t < start + up ? tw(start, up, 0, by, power2Out) : tw(start + up, down, by, 0, power2InOut));

  const l = lang === "en" ? "en" : "vi";
  const copy = COPY[l];
  const nfc = (s: string) => String(s).normalize("NFC"); // decomposed marks split apart and miss the font subset

  // Locale-correct price: vi "199.000 ₫" (Intl puts a no-break space before the sign), en "$7.99".
  // Each part becomes a span so the sign can be set smaller; the text stays exactly what Intl returns.
  const price = l === "vi" ? Number(price_vnd) : Number(price_usd);
  const fmt = new Intl.NumberFormat(copy.locale, { style: "currency", currency: copy.currency });
  const parts = fmt.formatToParts(price);
  const curIndex = parts.findIndex((p) => p.type === "currency");
  const signAfter = curIndex > 0; // "₫/tháng" sits tight, "$7.99 /month" keeps a gap

  const exitCard = tw(exitAt, 0.4, 0, 1, power3In);
  const exitFade = tw(exitAt, 0.4, 0, 1, power2In);
  const noteIn = tw(2.05, 0.5, 0, 1, power1Out);

  return (
    <AbsoluteFill lang={l} style={{ background: GROUND, color: INK, fontFamily, overflow: "hidden" }}>
      <div
        style={{
          position: "absolute", width: 1600, height: 1100, left: 160, top: -380, borderRadius: "50%",
          background: `radial-gradient(closest-side, color-mix(in srgb, ${accent} 22%, transparent) 0%, transparent 100%)`,
          opacity: t < exitAt ? tw(0, 1.4, 0.6, 1, sineOut) : 1 - exitFade,
        }}
      />
      <div
        style={{
          position: "absolute", left: 520, top: 112, width: 880, padding: "64px 72px 68px", borderRadius: 40, boxSizing: "border-box",
          background: CARD, border: "1px solid rgba(246, 242, 234, 0.09)", boxShadow: "0 40px 120px rgba(0, 0, 0, 0.45)",
          transform: `translateY(${t < exitAt ? tw(0, 0.9, 46, 0, expoOut) : -40 * exitCard}px)`,
          opacity: 1 - exitCard,
        }}
      >
        {/* Masks leave 0.32em above the caps (stacked marks, the bar of ₫) and 0.18em below the baseline (dot below, descenders). */}
        <div style={{ overflow: "hidden", padding: "0.32em 0 0.18em", margin: "-0.32em 0 -0.18em", fontSize: 60 }}>
          <div style={{ fontWeight: 800, lineHeight: 1.1, letterSpacing: "-0.02em", whiteSpace: "nowrap" }}>
            {nfc(plan || "Nhịp Pro")}
          </div>
        </div>
        <div
          style={{ marginTop: 10, fontSize: 32, fontWeight: 400, lineHeight: 1.35, color: MUTED }}
        >
          {nfc(copy.desc)}
        </div>
        <div style={{ overflow: "hidden", padding: "0.32em 0 0.18em", margin: "calc(36px - 0.32em) 0 -0.18em", fontSize: 120 }}>
          <div style={{ display: "flex", alignItems: "baseline", whiteSpace: "nowrap", lineHeight: 1, transform: `translateY(${tw(0.2, 0.9, 125, 0, expoOut)}%)` }}>
            <span aria-label={nfc(fmt.format(price))} style={{ fontWeight: 800, letterSpacing: "-0.035em", fontVariantNumeric: "tabular-nums" }}>
              {parts.map((p, i) => {
                // Currency sign set smaller, placed by locale: a raised "$" before the amount (US), "₫" after it on the baseline (vi).
                // The space beside the sign shrinks with it.
                const cur = p.type === "currency" || (p.type === "literal" && Math.abs(i - curIndex) === 1);
                const pre = p.type === "currency" && i === 0;
                return (
                  <span
                    key={i}
                    style={cur ? { fontSize: "0.5em", fontWeight: 600, letterSpacing: 0, ...(pre ? { position: "relative", top: "-0.84em", marginRight: "0.06em" } : {}) } : undefined}
                  >
                    {nfc(p.value)}
                  </span>
                );
              })}
            </span>
            <span
              style={{
                marginLeft: signAfter ? 2 : 12, fontSize: 38, fontWeight: 600, color: MUTED,
                transform: `translateX(${tw(0.55, 0.5, -12, 0, power3Out)}px)`, opacity: tw(0.55, 0.5, 0, 1, power3Out),
              }}
            >
              {nfc(copy.per)}
            </span>
          </div>
        </div>
        <div style={{ height: 2, margin: "40px 0 38px", background: "rgba(246, 242, 234, 0.1)", transformOrigin: "0 50%", transform: `scaleX(${tw(0.7, 0.8, 0, 1, power4Out)})` }} />
        <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
          {copy.perks.map((perk, i) => {
            const at = 0.9 + i * 0.22;
            return (
              <div key={i} style={{ display: "flex", alignItems: "center", gap: 22, fontSize: 36, fontWeight: 400, lineHeight: 1.3 }}>
                <svg
                  viewBox="0 0 46 46" aria-hidden="true"
                  style={{ flex: "none", width: 46, height: 46, transform: `scale(${tw(at, 0.45, 0.5, 1, expoOut) + nod(3.3 + i * 0.22, 0.18, 0.32, 0.16)})`, opacity: tw(at, 0.45, 0, 1, expoOut) }}
                >
                  <circle cx={23} cy={23} r={23} fill={`color-mix(in srgb, ${accent} 18%, transparent)`} />
                  <path
                    d={CHECK_D} pathLength={1} fill="none" stroke={accent} strokeWidth={3.4} strokeLinecap="round" strokeLinejoin="round"
                    strokeDasharray={1} strokeDashoffset={tw(at + 0.12, 0.38, 1, 0, power2Out)}
                  />
                </svg>
                <span style={{ whiteSpace: "nowrap", transform: `translateX(${tw(at + 0.06, 0.55, -16, 0, power3Out)}px)`, opacity: tw(at + 0.06, 0.55, 0, 1, power3Out) }}>
                  {nfc(perk)}
                </span>
              </div>
            );
          })}
        </div>
        <div
          style={{
            marginTop: 48, height: 92, borderRadius: 46, background: accent, color: GROUND, display: "flex", alignItems: "center", justifyContent: "center",
            fontSize: 34, fontWeight: 600, lineHeight: 1.3, transform: `translateY(${tw(1.8, 0.7, 24, 0, expoOut)}px) scale(${1 + nod(4.1, 0.25, 0.4, 0.035)})`, opacity: tw(1.8, 0.7, 0, 1, expoOut),
          }}
        >
          <span>{nfc(copy.cta)}</span>
        </div>
      </div>
      <div
        style={{
          position: "absolute", left: 0, width: 1920, top: 966, textAlign: "center", fontSize: 28, fontWeight: 400, color: "#6c7380", letterSpacing: "0.02em",
          opacity: t < exitAt ? noteIn : 1 - exitFade,
        }}
      >
        {nfc(copy.note)}
      </div>
    </AbsoluteFill>
  );
};
