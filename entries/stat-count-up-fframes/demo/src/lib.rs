//! Stat count-up, fframes version of the "stat-count-up" brief: the same layout, copy, timing and
//! eases as the HyperFrames entry (GSAP) and the Remotion entry. A label rises, a big number counts
//! up from zero while a thin bar fills, lands with a small elastic settle, and a line of context
//! arrives word by word. Numbers are written the way each language writes them: 1.200.000 and
//! "1,2 triệu" in Vietnamese, 1,200,000 and "1.2M" in English.
use fframes::{AudioMap, Color, Duration, FFramesContext, Frame, MediaProvider, Svgr, Transform, Video, include_media_dir};
use std::collections::HashMap;
use unicode_normalization::UnicodeNormalization;
use unicode_segmentation::UnicodeSegmentation;

// Be Vietnam Pro 400/600/800 (OFL-1.1, BeVietnamPro-OFL.txt). Full TTFs, so Vietnamese is covered.
include_media_dir!(pub struct StatCountUpMedia, "media");

pub const WIDTH: usize = 1920;
pub const HEIGHT: usize = 1080;
pub const FPS: usize = 30;
pub const SECONDS: f32 = 5.5;

/// Copy per language. `{n}` in the context line is the value in compact form ("1,2 triệu", "1.2M").
/// Value, label, accent and language come from the command line; the rest from here.
pub struct Copy {
    pub label: &'static str,
    pub context: &'static str,
    pub note: &'static str,
}
pub const VI: Copy = Copy { label: "Người dùng Nhịp", context: "Từ con số 0 đến {n} người chỉ sau 18 tháng.", note: "Số liệu minh hoạ" };
pub const EN: Copy = Copy { label: "Nhịp users", context: "From zero to {n} people in just 18 months.", note: "Illustrative figure" };

const FAMILY: &str = "Be Vietnam Pro";
const GROUND: &str = "#0d0f14";
const INK: &str = "#f6f2ea";
const MUTED: &str = "#9aa1ad";
const NOTE_INK: &str = "#6c7380";

// Layout of the HTML version, in pixels, as Chrome lays it out: a 1536 px column at (192, 286).
// Be Vietnam Pro: ascender 1.0 em, descender 0.265 em, no line gap. Chrome rounds both to whole
// pixels and puts the baseline at the top of the line box + floor(half-leading) + ascender.
const LEFT: f32 = 192.0;
const COLUMN: f32 = 1536.0;
/// Chrome paints boxes on whole pixels and rasterises text on whole-pixel baselines (subpixel
/// positioning is horizontal only). Positions that land between pixels are rounded the same way.
const fn snap(v: f32) -> f32 {
    (v + 0.5) as i32 as f32
}
// Label: 36 px, weight 600, uppercase, tracked 0.16 em, line-height 1.2 (a 43.19 px box at y 286).
const LABEL_SIZE: f32 = 36.0;
const LABEL_TRACKING: f32 = 0.16 * LABEL_SIZE;
const LABEL_BOX: f32 = 43.1875; // 1.2 × 36, as Chrome snaps it; yPercent 160 moves it 1.6 of this
const LABEL_BASELINE: f32 = 286.0 - 2.0 + 36.0; // half-leading floor((43.2 - 46) / 2) = -2
// Masks leave 0.32 em above the caps (stacked marks: Ư, Ờ, Ữ) and 0.18 em below the baseline (ị, ạ).
const LABEL_MASK_TOP: f32 = 286.0 - 0.32 * LABEL_SIZE;
const LABEL_MASK_HEIGHT: f32 = 0.32 * LABEL_SIZE + LABEL_BOX + 0.18 * LABEL_SIZE;
// Number: 248 px, weight 800, line-height 1, tracked -0.03 em, 28 px under the label.
const NUM_SIZE: f32 = 248.0;
const NUM_TRACKING: f32 = -0.03 * NUM_SIZE;
// 363.67: the label mask's -0.18 em bottom margin collapses into the number mask's (more negative)
// top margin, calc(28px - 0.32em), so the 0.18 em of padding below the label stays in the gap.
const NUM_TOP: f32 = 286.0 + LABEL_BOX + 0.18 * LABEL_SIZE + 28.0;
const NUM_BASELINE: f32 = NUM_TOP - 33.0 + NUM_SIZE; // half-leading (248 - 248 - 66) / 2
const NUM_MASK_TOP: f32 = NUM_TOP - 0.32 * NUM_SIZE;
const NUM_MASK_HEIGHT: f32 = 0.32 * NUM_SIZE + NUM_SIZE + 0.18 * NUM_SIZE;
// transform-origin: 0% 70% of the number's box, for the landing swell.
const NUM_ORIGIN_Y: f32 = NUM_TOP + 0.7 * NUM_SIZE;
// Progress track: 6 px, radius 3, 44 px under the number's box.
const TRACK_TOP: f32 = NUM_TOP + NUM_SIZE + 44.0;
const TRACK_HEIGHT: f32 = 6.0;
// Context line: 52 px, weight 400 (the number 600, in ink), line-height 1.35, 44 px under the track.
const CONTEXT_SIZE: f32 = 52.0;
const CONTEXT_TOP: f32 = TRACK_TOP + TRACK_HEIGHT + 44.0;
const CONTEXT_BASELINE: f32 = CONTEXT_TOP + 2.0 + CONTEXT_SIZE; // half-leading (70.2 - 66) / 2, floored
// Footnote: 28 px, tracked 0.02 em, 96 px above the bottom edge.
const NOTE_SIZE: f32 = 28.0;
const NOTE_TRACKING: f32 = 0.02 * NOTE_SIZE;
const NOTE_BASELINE: f32 = 1080.0 - 96.0 - 35.0 + NOTE_SIZE;
// Glow: a 1500 px circle at (-420, -360), a radial gradient sized to its farthest corner (750 · √2).
const GLOW_CX: f32 = -420.0 + 750.0;
const GLOW_CY: f32 = -360.0 + 750.0;

// Timing, in seconds. The count starts at COUNT_AT and lasts COUNT_FOR; the number lands at LAND.
const COUNT_AT: f64 = 0.45;
const COUNT_FOR: f64 = 1.55;
const LAND: f64 = COUNT_AT + COUNT_FOR;
const EXIT_AT: f32 = 5.05;

// GSAP 3.15 eases, copied from its source so the motion matches the HyperFrames entry.
type Ease = fn(f32) -> f32;
fn power1_out(t: f32) -> f32 {
    1.0 - (1.0 - t).powi(2)
}
fn power2_in(t: f32) -> f32 {
    t * t * t
}
fn power2_out(t: f32) -> f32 {
    1.0 - (1.0 - t).powi(3)
}
fn power3_in(t: f32) -> f32 {
    t.powi(4)
}
fn power3_out(t: f32) -> f32 {
    1.0 - (1.0 - t).powi(4)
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
/// elastic.out(1, 0.55), as GSAP builds it: amplitude p1, period p2, phase p3.
fn elastic_out(t: f32) -> f32 {
    const P1: f32 = 1.0;
    const P2: f32 = 0.55;
    let p3 = P2 / std::f32::consts::TAU * (1.0 / P1).asin();
    if t >= 1.0 { 1.0 } else { P1 * 2f32.powf(-10.0 * t) * ((t - p3) * std::f32::consts::TAU / P2).sin() + 1.0 }
}

/// Value of a tween that runs from `start` for `dur` seconds, held before and after.
fn tween(t: f32, start: f32, dur: f32, from: f32, to: f32, ease: Ease) -> f32 {
    from + (to - from) * ease(((t - start) / dur).clamp(0.0, 1.0))
}

/// Locale number formats, written out because Rust has no Intl.NumberFormat. They follow what
/// Chrome's `Intl.NumberFormat` gives (ICU), checked by the tests at the end of this file.
pub mod numbers {
    /// Separators: vi-VN groups with "." and writes decimals with ","; en-US the other way round.
    fn separators(lang: &str) -> (char, char) {
        if lang == "en" { (',', '.') } else { ('.', ',') }
    }

    /// Digits of `n` in groups of three: `maximumFractionDigits: 0` (1.200.000 / 1,200,000).
    pub fn group(n: u64, sep: char) -> String {
        let digits = n.to_string();
        let mut out = String::with_capacity(digits.len() + digits.len() / 3);
        for (i, c) in digits.chars().enumerate() {
            if i > 0 && (digits.len() - i) % 3 == 0 {
                out.push(sep);
            }
            out.push(c);
        }
        out
    }

    /// A whole number, grouped: vi 1.200.000, en 1,200,000.
    pub fn integer(n: u64, lang: &str) -> String {
        group(n, separators(lang).0)
    }

    /// JS `Math.round` of a non-negative value (half up), as the count rounds each frame.
    pub fn js_round(x: f64) -> u64 {
        if x.is_finite() && x > 0.0 { (x + 0.5).floor() as u64 } else { 0 }
    }

    /// `notation: "compact"` with `maximumFractionDigits: 1`: vi long ("1,2 triệu", "1 nghìn"),
    /// en short ("1.2M", "1K"). Rounds half away from zero on the exact value, moves to the next
    /// unit when the rounding reaches 1000 of the current one (999.950 is "1 triệu"), and groups
    /// the integer part only from five digits on, as ICU does in compact notation.
    pub fn compact(n: u64, lang: &str) -> String {
        const VI: [&str; 5] = ["", " nghìn", " triệu", " tỷ", " nghìn tỷ"];
        const EN: [&str; 5] = ["", "K", "M", "B", "T"];
        let (group_sep, decimal) = separators(lang);
        if n < 1000 {
            return n.to_string();
        }
        let n = n as u128;
        let mut unit = ((n.ilog10() / 3) as usize).min(4);
        let tenths = loop {
            let d = 10u128.pow(3 * unit as u32);
            let (q, r) = (n * 10 / d, n * 10 % d);
            let tenths = if 2 * r >= d { q + 1 } else { q };
            if tenths >= 10_000 && unit < 4 {
                unit += 1;
            } else {
                break tenths;
            }
        };
        let whole = (tenths / 10) as u64;
        let whole = if whole >= 10_000 { group(whole, group_sep) } else { whole.to_string() };
        let fraction = if tenths % 10 == 0 { String::new() } else { format!("{decimal}{}", tenths % 10) };
        let name = if lang == "en" { EN[unit] } else { VI[unit] };
        format!("{whole}{fraction}{name}")
    }
}

/// A piece of text drawn on its own, at `x`.
struct Placed {
    text: String,
    x: f32,
}

/// One unit of the context line: a word, a space, or the highlighted compact number, drawn as
/// one or more runs (see `Shaper::runs`).
struct Word {
    runs: Vec<Placed>,
    blank: bool,
    highlight: bool,
}

/// Whether Chrome takes this grapheme from the Vietnamese subset of Be Vietnam Pro: the
/// unicode-range of that @font-face in the HTML entry (the later rule wins where they overlap).
fn vietnamese_subset(g: &str) -> bool {
    g.chars().next().is_some_and(|c| {
        matches!(c as u32,
            0x102..=0x103 | 0x110..=0x111 | 0x128..=0x129 | 0x168..=0x169 | 0x1A0..=0x1A1 | 0x1AF..=0x1B0
            | 0x300..=0x301 | 0x303..=0x304 | 0x308..=0x309 | 0x323 | 0x329 | 0x1EA0..=0x1EF9 | 0x20AB)
    })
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

    /// Advance of each grapheme of `run`, kerning included, ligatures off: what Chrome gives
    /// text with letter-spacing (it keeps kerning but turns ligatures off, so "fi" stays two).
    fn grapheme_advances<'t>(&self, run: &'t str) -> Vec<(&'t str, f32)> {
        let off = |tag: &[u8; 4]| rustybuzz::Feature::new(rustybuzz::ttf_parser::Tag::from_bytes(tag), 0, ..);
        let mut buffer = rustybuzz::UnicodeBuffer::new();
        buffer.push_str(run);
        let glyphs = rustybuzz::shape(&self.face, &[off(b"liga"), off(b"clig"), off(b"calt")], buffer);
        let scale = self.size / self.face.units_per_em() as f32;
        run.grapheme_indices(true)
            .map(|(start, g)| {
                let end = start + g.len();
                let units: i32 = glyphs
                    .glyph_infos()
                    .iter()
                    .zip(glyphs.glyph_positions())
                    .filter(|(info, _)| (start..end).contains(&(info.cluster as usize)))
                    .map(|(_, pos)| pos.x_advance)
                    .sum();
                (g, units as f32 * scale)
            })
            .collect()
    }

    /// `text` placed from `x` in the runs Chrome shapes it in (see `subset_runs`). Returns the
    /// runs and the x after them.
    fn runs(&self, text: &str, x: f32) -> (Vec<Placed>, f32) {
        let mut x = x;
        let placed = subset_runs(text)
            .into_iter()
            .map(|text| {
                let placed = Placed { x, text };
                x += self.width(&placed.text);
                placed
            })
            .collect();
        (placed, x)
    }

    /// Graphemes of `text` placed from `x` with letter-spacing: shaped in Chrome's runs, then the
    /// tracking added after every grapheme. Each grapheme is drawn on its own, never split by char.
    fn tracked(&self, text: &str, x: f32, tracking: f32) -> Vec<Placed> {
        let mut x = x;
        let mut placed = Vec::new();
        for run in subset_runs(text) {
            for (g, advance) in self.grapheme_advances(&run) {
                placed.push(Placed { text: g.to_owned(), x });
                x += advance + tracking;
            }
        }
        placed
    }
}

/// `text` cut where Chrome cuts it. The HTML entry loads Be Vietnam Pro as a Latin and a
/// Vietnamese unicode-range subset, two font files, so Chrome shapes each stretch of one subset
/// on its own and never kerns across the boundary ("T|ừ" keeps its gap). Shaping and drawing the
/// same runs puts every glyph where the HyperFrames frames have it.
fn subset_runs(text: &str) -> Vec<String> {
    let mut runs: Vec<(bool, String)> = Vec::new();
    for g in text.graphemes(true) {
        let vi = vietnamese_subset(g);
        match runs.last_mut() {
            Some((v, run)) if *v == vi => run.push_str(g),
            _ => runs.push((vi, g.to_owned())),
        }
    }
    runs.into_iter().map(|(_, run)| run).collect()
}

fn shaper<'f>(media: &'f StatCountUpMedia, file: &str, size: f32) -> Shaper<'f> {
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

pub struct StatCountUpVideo {
    lang: &'static str,
    accent: String,
    value: u64,
    label: Vec<Placed>,
    /// Advance (with tracking) of every figure the count can show, by the figure that follows it.
    digit_advance: HashMap<(char, Option<char>), f32>,
    words: Vec<Word>,
    note: Vec<Placed>,
}

impl StatCountUpVideo {
    /// `lang` "vi" or "en", `value` the number to count to, `label` empty for the language's
    /// label, `accent` a CSS colour.
    pub fn new(media: &StatCountUpMedia, lang: &str, value: f64, label: &str, accent: &str) -> Self {
        let lang: &'static str = if lang == "en" { "en" } else { "vi" };
        let copy = if lang == "en" { &EN } else { &VI };
        let value = numbers::js_round(value);

        // Label: uppercase (text-transform), tracked, split by grapheme, never by char.
        let semibold = shaper(media, "BeVietnamPro_600SemiBold.ttf", LABEL_SIZE);
        let label = if label.trim().is_empty() { copy.label } else { label };
        let label = semibold.tracked(&nfc(&nfc(label).to_uppercase()), LEFT, LABEL_TRACKING);

        // Number: Be Vietnam Pro has no tabular figures (no tnum feature), so Chrome draws
        // proportional digits and the number's width follows the count. Same here. The count
        // changes every frame, so the advance of every figure before every other one (kerning
        // included) is measured once, here.
        let extrabold = shaper(media, "BeVietnamPro_800ExtraBold.ttf", NUM_SIZE);
        const FIGURES: &str = "0123456789.,";
        let mut digit_advance = HashMap::new();
        for a in FIGURES.chars() {
            digit_advance.insert((a, None), extrabold.width(&a.to_string()) + NUM_TRACKING);
            for b in FIGURES.chars() {
                let pair = extrabold.tracked(&format!("{a}{b}"), 0.0, NUM_TRACKING);
                digit_advance.insert((a, Some(b)), pair[1].x);
            }
        }

        // Context line: words and the spaces between them, each its own inline-block (the stagger
        // counts both). The compact number is one highlighted unit, held together by a no-break space.
        let regular = shaper(media, "BeVietnamPro_400Regular.ttf", CONTEXT_SIZE);
        let semibold_context = shaper(media, "BeVietnamPro_600SemiBold.ttf", CONTEXT_SIZE);
        let context = nfc(copy.context);
        let (before, after) = context.split_once("{n}").unwrap_or((context.as_str(), ""));
        let mut words = Vec::new();
        let mut x = LEFT;
        let mut push = |text: &str, highlight: bool, words: &mut Vec<Word>| {
            let (runs, end) = if highlight { semibold_context.runs(text, x) } else { regular.runs(text, x) };
            words.push(Word { runs, blank: text.trim().is_empty(), highlight });
            x = end;
        };
        let split = |s: &str| -> Vec<String> {
            let mut parts = Vec::new();
            let mut rest = s;
            while !rest.is_empty() {
                let space = rest.starts_with(char::is_whitespace);
                let end = rest.find(|c: char| c.is_whitespace() != space).unwrap_or(rest.len());
                parts.push(rest[..end].to_owned());
                rest = &rest[end..];
            }
            parts
        };
        for part in split(before) {
            push(&part, false, &mut words);
        }
        push(&nfc(&numbers::compact(value, lang)).replace(' ', "\u{a0}"), true, &mut words);
        for part in split(after) {
            push(&part, false, &mut words);
        }

        let note_shaper = shaper(media, "BeVietnamPro_400Regular.ttf", NOTE_SIZE);
        let note = note_shaper.tracked(&nfc(copy.note), LEFT, NOTE_TRACKING);

        Self { lang, accent: accent.to_owned(), value, label, digit_advance, words, note }
    }

    /// The number shown at `t`: the count is a function of time, rounded like `Math.round`.
    fn shown(&self, t: f64) -> String {
        let p = ((t - COUNT_AT) / COUNT_FOR).clamp(0.0, 1.0);
        let eased = 1.0 - (1.0 - p).powi(4); // power3.out, in f64 like the browser
        numbers::integer(numbers::js_round(self.value as f64 * eased), self.lang)
    }
}

impl std::fmt::Debug for StatCountUpVideo {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        f.debug_struct("StatCountUpVideo").finish()
    }
}

impl Video for StatCountUpVideo {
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
        let exit_fade = tween(t, EXIT_AT, 0.4, 0.0, 1.0, power2_in);
        let glow_opacity = tween(t, 0.0, 1.4, 0.3, 1.0, sine_out) * (1.0 - exit_fade);
        let drift = tween(t, 0.0, SECONDS, 0.0, 1.0, sine_in_out);
        // The stage (label, number, bar, context) lifts and fades out.
        let exit = tween(t, EXIT_AT, 0.4, 0.0, 1.0, power3_in);

        // Label: rises out of its mask from yPercent 160. The HyperFrames entry starts at 130, where
        // the stacked marks of a label such as "Ữ Ẩ Ỗ" already show in the mask at frame 0; 160
        // (1.9 em below) keeps them hidden, as the library's Vietnamese rule 5 asks.
        let label_y = tween(t, 0.15, 0.8, 1.6 * LABEL_BOX, 0.0, expo_out);
        let label: Vec<Svgr<'a>> = self
            .label
            .iter()
            .map(|p| {
                fframes::svgr!(<text x={p.x} y={LABEL_BASELINE + label_y} font-family={FAMILY} font-size="36" font-weight="600" fill={accent}>{p.text.as_str()}</text>)
            })
            .collect();

        // Number: rises out of its mask, counts, swells 3% in the last 0.2 s of the count and
        // settles with elastic.out(1, 0.55) around transform-origin 0% 70%.
        // It starts at yPercent 150: from the HyperFrames entry's 105, the top of the "0" already
        // shows above the mask's bottom edge at frame 0.
        let num_y = tween(t, 0.3, 0.9, 1.5 * NUM_SIZE, 0.0, expo_out);
        let land = LAND as f32;
        let scale = if t < land { tween(t, land - 0.2, 0.2, 1.0, 1.03, power2_in) } else { tween(t, land, 0.75, 1.03, 1.0, elastic_out) };
        let shown: Vec<char> = self.shown(frame.index as f64 / FPS as f64).chars().collect();
        let mut x = LEFT;
        let digits: Vec<Svgr<'a>> = shown
            .iter()
            .enumerate()
            .map(|(i, &c)| {
                let at = x;
                x += self.digit_advance.get(&(c, shown.get(i + 1).copied())).copied().unwrap_or(0.0);
                fframes::svgr!(<text x={at} y={snap(NUM_BASELINE)} font-family={FAMILY} font-size="248" font-weight="800" fill={INK}>{c.to_string()}</text>)
            })
            .collect();
        // translate then scale (fframes' order): p' = s·p + origin·(1 - s) + (0, yPercent).
        let number = Transform {
            translate_x: (LEFT * (1.0 - scale)) as f64,
            translate_y: (NUM_ORIGIN_Y * (1.0 - scale) + num_y) as f64,
            scale: (scale as f64).into(),
            ..Default::default()
        };

        // Bar: fills with the count, scaleX from the left; the rounded ends narrow with it.
        let fill_scale = tween(t, COUNT_AT as f32, COUNT_FOR as f32, 0.0, 1.0, power3_out);
        let fill = if fill_scale > 0.0005 {
            fframes::svgr!(<rect x={LEFT} y={snap(TRACK_TOP)} width={COLUMN * fill_scale} height={TRACK_HEIGHT} rx={3.0 * fill_scale} ry="3" fill={accent} />)
        } else {
            Svgr::empty()
        };

        // Context: each unit (spaces count) fades in from blur(8px), 0.06 s apart, from LAND - 0.1.
        let words: Vec<Svgr<'a>> = self
            .words
            .iter()
            .enumerate()
            .filter(|(_, w)| !w.blank)
            .map(|(i, w)| {
                let at = land - 0.1 + i as f32 * 0.06;
                let k = tween(t, at, 0.35, 0.0, 1.0, power2_out);
                if k <= 0.0 {
                    return Svgr::empty();
                }
                let (fill, weight) = if w.highlight { (INK, "600") } else { (MUTED, "400") };
                let blur = 8.0 * (1.0 - k);
                let text: Vec<Svgr<'a>> = w
                    .runs
                    .iter()
                    .map(|r| fframes::svgr!(<text x={r.x} y={snap(CONTEXT_BASELINE)} font-family={FAMILY} font-size="52" font-weight={weight} fill={fill}>{r.text.as_str()}</text>))
                    .collect();
                if blur > 0.01 {
                    fframes::svgr!(<g opacity={k} filter={format!("blur({blur}px)")}>{text}</g>)
                } else {
                    fframes::svgr!(<g opacity={k}>{text}</g>)
                }
            })
            .collect();

        let note_opacity = tween(t, land + 0.35, 0.5, 0.0, 1.0, power1_out) * (1.0 - exit_fade);
        let note: Vec<Svgr<'a>> = self
            .note
            .iter()
            .map(|p| {
                fframes::svgr!(<text x={p.x} y={NOTE_BASELINE} font-family={FAMILY} font-size="28" font-weight="400" fill={NOTE_INK}>{p.text.as_str()}</text>)
            })
            .collect();

        fframes::svgr!(
            <svg xmlns="http://www.w3.org/2000/svg" width={WIDTH} height={HEIGHT} viewBox="0 0 1920 1080">
                <defs>
                    // CSS: radial-gradient(circle, color-mix(accent 30%, transparent) 0%, transparent 60%),
                    // sized to the farthest corner of the 1500 px box (750 · √2 px).
                    <radialGradient id="glow" gradientUnits="userSpaceOnUse" cx={GLOW_CX} cy={GLOW_CY} r="1060.66">
                        <stop offset="0" stop-color={accent} stop-opacity="0.3" />
                        <stop offset="0.6" stop-color={accent} stop-opacity="0" />
                    </radialGradient>
                    <clipPath id="label-mask">
                        <rect x={LEFT} y={LABEL_MASK_TOP} width={COLUMN} height={LABEL_MASK_HEIGHT} />
                    </clipPath>
                    <clipPath id="num-mask">
                        <rect x={LEFT} y={NUM_MASK_TOP} width={COLUMN} height={NUM_MASK_HEIGHT} />
                    </clipPath>
                    <clipPath id="track">
                        <rect x={LEFT} y={snap(TRACK_TOP)} width={COLUMN} height={TRACK_HEIGHT} rx="3" />
                    </clipPath>
                </defs>
                <rect width="1920" height="1080" fill={GROUND} />
                <g opacity={glow_opacity} transform={Transform::translate(140.0 * drift, 50.0 * drift)}>
                    <circle cx={GLOW_CX} cy={GLOW_CY} r="750" fill="url(#glow)" />
                </g>
                <g opacity={1.0 - exit} transform={Transform::translate(0.0, -50.0 * exit)}>
                    <g clip-path="url(#label-mask)">{label}</g>
                    <g clip-path="url(#num-mask)">
                        <g transform={number}>{digits}</g>
                    </g>
                    <g clip-path="url(#track)">
                        <rect x={LEFT} y={snap(TRACK_TOP)} width={COLUMN} height={TRACK_HEIGHT} rx="3" fill={INK} fill-opacity="0.1" />
                        {fill}
                    </g>
                    {words}
                </g>
                <g opacity={note_opacity}>{note}</g>
            </svg>
        )
    }
}

#[cfg(test)]
mod tests {
    use super::numbers::{compact, integer, js_round};

    // Expected strings are what Chrome's Intl.NumberFormat("vi-VN" / "en-US") returns.
    #[test]
    fn full_numbers() {
        for (n, vi, en) in [
            (0, "0", "0"),
            (999, "999", "999"),
            (1000, "1.000", "1,000"),
            (1_200_000, "1.200.000", "1,200,000"),
            (12_345_678, "12.345.678", "12,345,678"),
            (1_000_000_000, "1.000.000.000", "1,000,000,000"),
        ] {
            assert_eq!(integer(n, "vi"), vi);
            assert_eq!(integer(n, "en"), en);
        }
        assert_eq!(js_round(2.5), 3);
        assert_eq!(js_round(1_199_999.5), 1_200_000);
        assert_eq!(js_round(-4.0), 0);
        assert_eq!(js_round(f64::NAN), 0);
    }

    #[test]
    fn compact_numbers() {
        for (n, vi, en) in [
            (0, "0", "0"),
            (999, "999", "999"),
            (1000, "1 nghìn", "1K"),
            (1049, "1 nghìn", "1K"),
            (1050, "1,1 nghìn", "1.1K"),
            (9999, "10 nghìn", "10K"),
            (12_345, "12,3 nghìn", "12.3K"),
            (99_950, "100 nghìn", "100K"),
            (999_949, "999,9 nghìn", "999.9K"),
            (999_950, "1 triệu", "1M"),
            (1_200_000, "1,2 triệu", "1.2M"),
            (1_249_999, "1,2 triệu", "1.2M"),
            (1_250_000, "1,3 triệu", "1.3M"),
            (12_345_678, "12,3 triệu", "12.3M"),
            (999_950_000, "1 tỷ", "1B"),
            (1_500_000_000, "1,5 tỷ", "1.5B"),
            (1_234_567_890_123, "1,2 nghìn tỷ", "1.2T"),
            (1_000_000_000_000_000, "1000 nghìn tỷ", "1000T"),
            (1_000_000_000_000_000_000, "1.000.000 nghìn tỷ", "1,000,000T"),
        ] {
            assert_eq!(compact(n, "vi"), vi, "vi {n}");
            assert_eq!(compact(n, "en"), en, "en {n}");
        }
    }
}
