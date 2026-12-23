//! Kinetic title, fframes version of the "kinetic-title" brief: the same layout, timing and eases as
//! the HyperFrames entry (GSAP) and the Remotion entry. The product name rises letter by letter out
//! of a mask, an accent bar sweeps in, the tagline arrives word by word, then the block lifts away.
use fframes::{AudioMap, Color, Duration, FFramesContext, Frame, MediaProvider, Svgr, Transform, Video, include_media_dir};
use unicode_normalization::UnicodeNormalization;
use unicode_segmentation::UnicodeSegmentation;

// Be Vietnam Pro 400/600/800 (OFL-1.1, BeVietnamPro-OFL.txt). Full TTFs, so Vietnamese is covered.
include_media_dir!(pub struct KineticTitleMedia, "media");

pub const WIDTH: usize = 1920;
pub const HEIGHT: usize = 1080;
pub const FPS: usize = 30;
pub const SECONDS: f32 = 6.0;

/// Copy per language. Product name, accent and language come from the command line; the rest from here.
pub struct Copy {
    pub eyebrow: &'static str,
    pub tagline: &'static str,
}
pub const VI: Copy = Copy { eyebrow: "Ra mắt", tagline: "Ghi chú bằng giọng nói, tự thành văn bản tiếng Việt." };
pub const EN: Copy = Copy { eyebrow: "Introducing", tagline: "Voice notes that turn into clean text, in any language." };

const FAMILY: &str = "Be Vietnam Pro";
const GROUND: &str = "#0d0f14";
const INK: &str = "#f6f2ea";

// Layout of the HTML version, in pixels: a 1536 px column at (192, 300).
// Be Vietnam Pro: ascender 1.0 em, descender 0.265 em, no line gap.
const LEFT: f32 = 192.0;
const COLUMN: f32 = 1536.0;
const EYEBROW_SIZE: f32 = 34.0;
const EYEBROW_TRACKING: f32 = 0.18 * EYEBROW_SIZE;
const EYEBROW_BASELINE: f32 = 300.0 + 34.0; // line-height normal: 34 + 9 px, baseline 34 px down
const EYEBROW_HEIGHT: f32 = 43.0;
const TITLE_SIZE: f32 = 220.0;
const TITLE_TRACKING: f32 = -0.035 * TITLE_SIZE;
const TITLE_LINE: f32 = 1.05 * TITLE_SIZE; // 231 px: each letter's box, yPercent 155 moves it 1.55 of this
// The mask leaves 0.32 em above the caps (stacked marks: Ẩ, Ỗ, Ữ) and 0.18 em below the baseline
// (dot below: ị, ạ; descenders). It starts 0.12 em above the eyebrow's bottom edge.
const MASK_TOP: f32 = 300.0 + EYEBROW_HEIGHT - 0.12 * TITLE_SIZE;
const MASK_HEIGHT: f32 = 0.32 * TITLE_SIZE + TITLE_LINE + 0.18 * TITLE_SIZE;
const TITLE_BASELINE: f32 = MASK_TOP + 0.32 * TITLE_SIZE + (TITLE_LINE - (220.0 + 58.0)) / 2.0 + 220.0;
const BAR_TOP: f32 = MASK_TOP + MASK_HEIGHT - 0.18 * TITLE_SIZE + 46.0;
const BAR_WIDTH: f32 = 520.0;
const BAR_HEIGHT: f32 = 14.0;
const TAGLINE_SIZE: f32 = 54.0;
const TAGLINE_TOP: f32 = BAR_TOP + BAR_HEIGHT + 44.0;
const TAGLINE_BASELINE: f32 = TAGLINE_TOP + (1.35 * TAGLINE_SIZE - (54.0 + 14.0)) / 2.0 + 54.0;
// The glow: a 1400 px circle at (900, -300) with a radial gradient sized to its farthest corner.
const GLOW_CX: f32 = 900.0 + 700.0;
const GLOW_CY: f32 = -300.0 + 700.0;
const EXIT_AT: f32 = 5.3;

// GSAP 3.15 eases, copied from its source so the motion matches the HyperFrames entry.
type Ease = fn(f32) -> f32;
fn power2_in(t: f32) -> f32 {
    t * t * t
}
fn power3_out(t: f32) -> f32 {
    1.0 - (1.0 - t).powi(4)
}
fn power4_out(t: f32) -> f32 {
    1.0 - (1.0 - t).powi(5)
}
fn expo_in(p: f32) -> f32 {
    2f32.powf(10.0 * (p - 1.0)) * p + p.powi(6) * (1.0 - p)
}
fn expo_out(t: f32) -> f32 {
    1.0 - expo_in(1.0 - t)
}
fn sine_out(t: f32) -> f32 {
    (t * std::f32::consts::FRAC_PI_2).sin()
}
fn sine_in_out(t: f32) -> f32 {
    -((std::f32::consts::PI * t).cos() - 1.0) / 2.0
}

/// Value of a tween that runs from `start` for `dur` seconds, held before and after.
fn tween(t: f32, start: f32, dur: f32, from: f32, to: f32, ease: Ease) -> f32 {
    from + (to - from) * ease(((t - start) / dur).clamp(0.0, 1.0))
}

/// A piece of text drawn on its own, at `x`.
struct Placed {
    text: String,
    x: f32,
}

/// Shaped advance widths in pixels, kerning included: what the browser gives an inline-block.
struct Shaper<'f> {
    face: rustybuzz::Face<'f>,
    size: f32,
}
impl Shaper<'_> {
    fn width(&self, text: &str) -> f32 {
        let mut buffer = rustybuzz::UnicodeBuffer::new();
        buffer.push_str(text);
        let glyphs = rustybuzz::shape(&self.face, &[], buffer);
        let units: i32 = glyphs.glyph_positions().iter().map(|g| g.x_advance).sum();
        units as f32 * self.size / self.face.units_per_em() as f32
    }
}

fn shaper<'f>(media: &'f KineticTitleMedia, file: &str, size: f32) -> Shaper<'f> {
    let (bytes, _) = media
        .get_all_font_data()
        .into_iter()
        .find(|(_, name)| *name == file)
        .unwrap_or_else(|| panic!("media/{file} is missing"));
    let face = rustybuzz::Face::from_slice(bytes, 0).unwrap_or_else(|| panic!("media/{file} is not a font"));
    Shaper { face, size }
}

/// NFC: decomposed marks split apart and miss the font's precomposed glyphs.
fn nfc(s: &str) -> String {
    s.nfc().collect()
}

pub struct KineticTitleVideo {
    accent: String,
    eyebrow: Vec<Placed>,
    letters: Vec<Placed>,
    words: Vec<Placed>,
}

impl KineticTitleVideo {
    /// `lang` "vi" or "en", `product` any name (one line, about 8 letters at most), `accent` a CSS colour.
    pub fn new(media: &KineticTitleMedia, lang: &str, product: &str, accent: &str) -> Self {
        let copy = if lang == "en" { &EN } else { &VI };

        // Eyebrow: uppercase, tracked 0.18 em. With letter-spacing the browser lays each grapheme
        // out on its own (no kerning between them), then adds the tracking after it.
        let semibold = shaper(media, "BeVietnamPro_600SemiBold.ttf", EYEBROW_SIZE);
        let upper = nfc(&nfc(copy.eyebrow).to_uppercase());
        let mut x = LEFT;
        let eyebrow = upper
            .graphemes(true)
            .map(|g| {
                let placed = Placed { text: g.to_owned(), x };
                x += semibold.width(g) + EYEBROW_TRACKING;
                placed
            })
            .collect();

        // Title: split by grapheme, never by char: "ị" must stay one animated unit. Each letter is
        // its own box, as an inline-block span in HTML: no kerning across letters, tracking after each.
        let extrabold = shaper(media, "BeVietnamPro_800ExtraBold.ttf", TITLE_SIZE);
        let mut x = LEFT;
        let letters = nfc(product)
            .graphemes(true)
            .map(|g| {
                let placed = Placed { text: g.to_owned(), x };
                x += extrabold.width(g) + TITLE_TRACKING;
                placed
            })
            .collect();

        // Tagline: words and the spaces between them, each its own box (the stagger counts both).
        let regular = shaper(media, "BeVietnamPro_400Regular.ttf", TAGLINE_SIZE);
        let tagline = nfc(copy.tagline);
        let mut x = LEFT;
        let mut words = Vec::new();
        let mut rest = tagline.as_str();
        while !rest.is_empty() {
            let space = rest.starts_with(char::is_whitespace);
            let end = rest.find(|c: char| c.is_whitespace() != space).unwrap_or(rest.len());
            let (part, tail) = rest.split_at(end);
            words.push(Placed { text: part.to_owned(), x });
            x += regular.width(part);
            rest = tail;
        }

        Self { accent: accent.to_owned(), eyebrow, letters, words }
    }
}

impl std::fmt::Debug for KineticTitleVideo {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        f.debug_struct("KineticTitleVideo").finish()
    }
}

impl Video for KineticTitleVideo {
    const FPS: usize = FPS;
    const WIDTH: usize = WIDTH;
    const HEIGHT: usize = HEIGHT;
    const BACKGROUND_COLOR: Color = Color::BLACK;

    fn duration(&self) -> Duration<'_> {
        Duration::Seconds(SECONDS)
    }

    fn audio(&self) -> AudioMap<'_> {
        AudioMap::none()
    }

    fn render_frame<'a>(&'a self, frame: Frame, _ctx: &FFramesContext<'a, '_>) -> Svgr<'a> {
        let t = frame.seconds();
        let accent: &'a str = self.accent.as_str();

        // Glow: fades up, drifts for the whole video, fades with the exit.
        let glow_opacity = if t < EXIT_AT { tween(t, 0.0, 1.2, 0.7, 1.0, sine_out) } else { tween(t, EXIT_AT, 0.6, 1.0, 0.0, power2_in) };
        let drift = tween(t, 0.0, SECONDS, 0.0, 1.0, sine_in_out);
        // The whole block lifts and fades out.
        let exit = tween(t, EXIT_AT, 0.6, 0.0, 1.0, power2_in);

        // The small line is there from the first frame, so the video never opens on an empty screen.
        let eyebrow: Vec<Svgr<'a>> = self
            .eyebrow
            .iter()
            .map(|p| {
                fframes::svgr!(<text x={p.x} y={EYEBROW_BASELINE} font-family={FAMILY} font-size="34" font-weight="600" fill={accent}>{p.text.as_str()}</text>)
            })
            .collect();

        let letters: Vec<Svgr<'a>> = self
            .letters
            .iter()
            .enumerate()
            .map(|(i, p)| {
                let y = tween(t, 0.05 + i as f32 * 0.045, 0.9, 1.55 * TITLE_LINE, 0.0, expo_out);
                fframes::svgr!(<text x={p.x} y={TITLE_BASELINE + y} font-family={FAMILY} font-size="220" font-weight="800" fill={INK}>{p.text.as_str()}</text>)
            })
            .collect();

        // Second beat at 3.3 s, so the hold does not freeze: the bar leaves to the right and sweeps in again.
        let bar_out = tween(t, 3.3, 0.5, 0.0, 1.0, power2_in);
        let (bar_scale, bar_x) = if t < 3.85 {
            (tween(t, 0.85, 0.8, 0.0, 1.0, power4_out) * (1.0 - bar_out), BAR_WIDTH * bar_out)
        } else {
            (tween(t, 3.85, 0.8, 0.0, 1.0, power4_out), 0.0)
        };
        // scaleX from the left edge, as CSS scales the rounded box: the corners narrow with it.
        let bar = if bar_scale > 0.0005 {
            fframes::svgr!(<rect x={LEFT + bar_x} y={BAR_TOP} width={BAR_WIDTH * bar_scale} height={BAR_HEIGHT} rx={7.0 * bar_scale} ry="7" fill={accent} />)
        } else {
            Svgr::empty()
        };

        let words: Vec<Svgr<'a>> = self
            .words
            .iter()
            .enumerate()
            .filter(|(_, p)| !p.text.trim().is_empty())
            .map(|(i, p)| {
                let k = tween(t, 1.15 + i as f32 * 0.035, 0.6, 0.0, 1.0, power3_out);
                fframes::svgr!(<text x={p.x} y={TAGLINE_BASELINE + 28.0 * (1.0 - k)} opacity={k} font-family={FAMILY} font-size="54" font-weight="400" fill={INK}>{p.text.as_str()}</text>)
            })
            .collect();

        fframes::svgr!(
            <svg xmlns="http://www.w3.org/2000/svg" width={WIDTH} height={HEIGHT} viewBox="0 0 1920 1080">
                <defs>
                    // CSS: radial-gradient(circle, color-mix(accent 38%, transparent) 0%, transparent 62%),
                    // sized to the farthest corner of the 1400 px box (700 · √2 px).
                    <radialGradient id="glow" gradientUnits="userSpaceOnUse" cx={GLOW_CX} cy={GLOW_CY} r="989.95">
                        <stop offset="0" stop-color={accent} stop-opacity="0.38" />
                        <stop offset="0.62" stop-color={accent} stop-opacity="0" />
                    </radialGradient>
                    <clipPath id="title-mask">
                        <rect x={LEFT} y={MASK_TOP} width={COLUMN} height={MASK_HEIGHT} />
                    </clipPath>
                </defs>
                <rect width="1920" height="1080" fill={GROUND} />
                <g opacity={glow_opacity} transform={Transform::translate(-120.0 * drift, 60.0 * drift)}>
                    <circle cx={GLOW_CX} cy={GLOW_CY} r="700" fill="url(#glow)" />
                </g>
                <g opacity={1.0 - exit} transform={Transform::translate(0.0, -60.0 * exit)}>
                    {eyebrow}
                    <g clip-path="url(#title-mask)">{letters}</g>
                    {bar}
                    {words}
                </g>
            </svg>
        )
    }
}
