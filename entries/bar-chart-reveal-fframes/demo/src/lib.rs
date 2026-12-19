//! Bar chart reveal, fframes version of the "bar-chart-reveal" brief: the same layout, copy, data,
//! timing and eases as the HyperFrames entry (GSAP) and the Remotion entry. A white data card
//! settles, gridlines sweep in, seven bars grow with values that count up on their tops, then the
//! tallest bar takes the accent and the rest step back to grey.
//!
//! Adapted from the animated-bar-chart component of HyperFrames by HeyGen, Apache-2.0, by way of
//! the bar-chart-reveal entry. Changes are listed in NOTICE.md.
use fframes::{AudioMap, Color, Duration, FFramesContext, Frame, MediaProvider, Svgr, Transform, Video, include_media_dir};
use std::collections::HashMap;
use unicode_normalization::UnicodeNormalization;
use unicode_segmentation::UnicodeSegmentation;

// Be Vietnam Pro 400/600/800 (OFL-1.1, BeVietnamPro-OFL.txt). Full TTFs, so Vietnamese is covered.
include_media_dir!(pub struct BarChartMedia, "media");

pub const WIDTH: usize = 1920;
pub const HEIGHT: usize = 1080;
pub const FPS: usize = 30;
pub const SECONDS: f32 = 6.0;

/// One bar: the team name in each language and the value (hours per week). Sample data,
/// fictional, sorted high to low.
pub struct Datum {
    pub vi: &'static str,
    pub en: &'static str,
    pub v: f64,
}
pub const DATA: [Datum; 7] = [
    Datum { vi: "Chăm sóc khách hàng", en: "Customer care", v: 9.5 },
    Datum { vi: "Kỹ thuật", en: "Engineering", v: 7.5 },
    Datum { vi: "Biên tập", en: "Editorial", v: 6.5 },
    Datum { vi: "Ấn phẩm", en: "Publishing", v: 6.0 },
    Datum { vi: "Kinh doanh", en: "Sales", v: 5.0 },
    Datum { vi: "Pháp chế", en: "Legal", v: 4.5 },
    Datum { vi: "Nhân sự", en: "People", v: 3.5 },
];
/// The one bar the chart is about.
pub const HIGHLIGHT: usize = 0;
/// Axis scale: the top of the plot and the gridlines.
pub const MAX: f64 = 12.0;
pub const TICKS: [f64; 4] = [0.0, 4.0, 8.0, 12.0];

/// Copy per language. Language and accent come from the command line; the rest from here.
pub struct Copy {
    pub eyebrow: &'static str,
    pub title: &'static str,
    pub sub: &'static str,
    pub total_label: &'static str,
    pub note: &'static str,
}
pub const VI: Copy = Copy {
    eyebrow: "Số liệu mẫu · Nhịp",
    title: "Giờ tiết kiệm mỗi tuần",
    sub: "Theo nhóm, sau ba tháng dùng Nhịp",
    total_label: "giờ mỗi tuần, cả công ty",
    note: "Số liệu minh hoạ cho mẫu thiết kế, không phải dữ liệu thật.",
};
pub const EN: Copy = Copy {
    eyebrow: "Sample data · Nhịp",
    title: "Hours saved per week",
    sub: "By team, after three months with Nhịp",
    total_label: "hours a week, company-wide",
    note: "Illustrative numbers for a design template, not real data.",
};

const FAMILY: &str = "Be Vietnam Pro";
const GROUND: &str = "#e9e7e1";
const INK: [f32; 4] = [17.0, 24.0, 39.0, 1.0]; // #111827
const MUTED: [f32; 4] = [95.0, 102.0, 114.0, 1.0]; // #5f6672
const L1: [f32; 4] = [17.0, 24.0, 39.0, 0.72]; // bars before the highlight
const REST: [f32; 4] = [211.0, 214.0, 220.0, 1.0]; // #d3d6dc, the bars that step back

// Layout of the HTML version, in pixels, as Chrome lays it out. The card is 1560×872 at (180, 104)
// with 60/76/44 px padding, so its content is a 1408 px column from (256, 164).
// Be Vietnam Pro: ascender 1.0 em, descender 0.265 em, no line gap. Chrome rounds both to whole
// pixels and puts the baseline at the top of the line box + floor(half-leading) + ascender.
const CARD_X: f32 = 180.0;
const CARD_Y: f32 = 104.0;
const CARD_W: f32 = 1560.0;
const CARD_H: f32 = 872.0;
const LEFT: f32 = 256.0;
const RIGHT: f32 = 1664.0;
// Header, left: eyebrow 22 px (600, tracked 0.14 em, uppercase), title 64 px (800, tracked
// -0.035 em, line-height 1.25), subtitle 28 px. Right: the total 128 px (800, tracked -0.05 em)
// and its label 28 px (600), right-aligned, the column bottoms aligned.
const EYEBROW_BASELINE: f32 = 171.391 + 2.0 + 22.0;
const TITLE_BASELINE: f32 = 214.391 - 1.0 + 64.0;
const SUB_BASELINE: f32 = 302.391 + 2.0 + 28.0;
const TOTAL_BASELINE: f32 = 164.0 - 14.0 + 128.0;
const TOTAL_LABEL_BASELINE: f32 = SUB_BASELINE;
// Chart: a 56 px axis column, a 20 px gap, then the 1332×340 plot, 76 px under the header.
const PLOT_X: f32 = 332.0;
const PLOT_W: f32 = 1332.0;
const PLOT_H: f32 = 340.0;
const PLOT_BOTTOM: f32 = 418.984 + PLOT_H;
const AXIS_RIGHT: f32 = 312.0;
const COL_W: f32 = PLOT_W / 7.0;
const BAR_W: f32 = 112.0;
// Value over each bar: 32 px (800, tracked -0.02 em, line-height 1.2), 12 px above the bar top.
const VALUE_BASELINE_OVER_BAR: f32 = 12.0 + 38.391 + 1.0 - 32.0; // the baseline sits this far above the bar top
// Team labels: 28 px (600, line-height 1.3), centred in their column with 10 px padding,
// two balanced lines at most, 18 px under the plot.
const LABEL_TOP: f32 = PLOT_BOTTOM + 18.0;
const LABEL_LINE: f32 = 36.391;
const LABEL_WIDTH: f32 = COL_W - 20.0;
// Footnote: 22 px at the bottom of the card content.
const NOTE_BASELINE: f32 = 899.0 + 2.0 + 22.0;

// Timing, in seconds (upstream: bars grow over 1.2 s, power3.out).
const GROW: f64 = 1.0;
const GROW_DUR: f64 = 1.2;
const STAGGER: f64 = 0.08;
const HL: f32 = 3.0;

/// Chrome paints boxes on whole pixels and rasterises text on whole-pixel baselines (subpixel
/// positioning is horizontal only). Positions that land between pixels are rounded the same way.
fn snap(v: f32) -> f32 {
    v.round()
}

// GSAP 3.15 eases, copied from its source so the motion matches the HyperFrames entry.
type Ease = fn(f32) -> f32;
fn linear(t: f32) -> f32 {
    t
}
fn power2_in_out(t: f32) -> f32 {
    if t < 0.5 { (2.0 * t).powi(3) / 2.0 } else { 1.0 - (2.0 * (1.0 - t)).powi(3) / 2.0 }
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

/// Value of a tween that runs from `start` for `dur` seconds, held before and after.
fn tween(t: f32, start: f32, dur: f32, from: f32, to: f32, ease: Ease) -> f32 {
    from + (to - from) * ease(((t - start) / dur).clamp(0.0, 1.0))
}

/// A counter: `to` × power3.out from `start` over `dur`, in f64 like the browser, so the value
/// rounds to the same tenth on the same frame.
fn count(t: f64, start: f64, dur: f64, to: f64) -> f64 {
    let p = ((t - start) / dur).clamp(0.0, 1.0);
    to * (1.0 - (1.0 - p).powi(4))
}

/// GSAP blends colours channel by channel, alpha included.
fn mix(a: [f32; 4], b: [f32; 4], k: f32) -> [f32; 4] {
    std::array::from_fn(|i| a[i] + (b[i] - a[i]) * k)
}
fn rgb(c: [f32; 4]) -> String {
    format!("rgb({},{},{})", c[0].round(), c[1].round(), c[2].round())
}
fn parse_hex(hex: &str) -> [f32; 4] {
    let h = hex.trim_start_matches('#');
    let channel = |i: usize| u8::from_str_radix(h.get(i..i + 2).unwrap_or("00"), 16).unwrap_or(0) as f32;
    [channel(0), channel(2), channel(4), 1.0]
}

/// Locale number formats, written out because Rust has no Intl.NumberFormat. They follow what
/// Chrome's `Intl.NumberFormat` gives (ICU), checked by the tests at the end of this file.
pub mod numbers {
    /// Separators: vi-VN groups with "." and writes decimals with ","; en-US the other way round.
    fn separators(lang: &str) -> (char, char) {
        if lang == "en" { (',', '.') } else { ('.', ',') }
    }

    fn group(digits: &str, sep: char) -> String {
        let mut out = String::with_capacity(digits.len() + digits.len() / 3);
        for (i, c) in digits.chars().enumerate() {
            if i > 0 && (digits.len() - i) % 3 == 0 {
                out.push(sep);
            }
            out.push(c);
        }
        out
    }

    /// One decimal, `minimumFractionDigits: 1, maximumFractionDigits: 1`: vi 9,5 and 1.234,6;
    /// en 9.5 and 1,234.6. Like ICU it rounds the shortest decimal form of the number half away
    /// from zero, so 0.15 gives 0,2 even though the double is a little below 0.15.
    pub fn tenths(x: f64, lang: &str) -> String {
        let (group_sep, decimal) = separators(lang);
        let x = if x.is_finite() && x > 0.0 { x } else { 0.0 };
        let shortest = format!("{x}");
        let (whole, fraction) = shortest.split_once('.').unwrap_or((&shortest, ""));
        let mut digits: Vec<u8> = whole.bytes().map(|b| b - b'0').collect();
        let fraction: Vec<u8> = fraction.bytes().map(|b| b - b'0').collect();
        digits.push(fraction.first().copied().unwrap_or(0));
        if fraction.get(1).is_some_and(|&d| d >= 5) {
            // carry the rounding up through the digits
            let mut i = digits.len();
            loop {
                if i == 0 {
                    digits.insert(0, 1);
                    break;
                }
                i -= 1;
                if digits[i] == 9 {
                    digits[i] = 0;
                } else {
                    digits[i] += 1;
                    break;
                }
            }
        }
        let tenth = digits.pop().unwrap_or(0);
        let whole: String = digits.iter().map(|d| char::from(b'0' + d)).collect();
        let whole = whole.trim_start_matches('0');
        let whole = if whole.is_empty() { "0" } else { whole };
        format!("{}{decimal}{tenth}", group(whole, group_sep))
    }

    /// A whole number, grouped: the axis ticks (0, 4, 8, 12).
    pub fn integer(n: u64, lang: &str) -> String {
        group(&n.to_string(), separators(lang).0)
    }
}

/// A piece of text drawn on its own, at `x`.
struct Placed {
    text: String,
    x: f32,
}

/// Shaped advance widths in pixels, kerning included.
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

    /// Width of `text` shaped in Chrome's runs (see `subset_runs`).
    fn runs_width(&self, text: &str) -> f32 {
        subset_runs(text).iter().map(|run| self.width(run)).sum()
    }

    /// `text` placed from `x` in Chrome's runs, each run drawn as its own `<text>`.
    fn runs(&self, text: &str, x: f32) -> Vec<Placed> {
        let mut x = x;
        subset_runs(text)
            .into_iter()
            .map(|text| {
                let placed = Placed { x, text };
                x += self.width(&placed.text);
                placed
            })
            .collect()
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

    /// Advance (tracking included) of every figure a counting value can show, by the figure that
    /// follows it, so a value laid out each frame keeps the kerning of the shaped text.
    fn figure_advances(&self, tracking: f32) -> Figures {
        const FIGURES: &str = "0123456789.,";
        let mut advance = HashMap::new();
        for a in FIGURES.chars() {
            advance.insert((a, None), self.width(&a.to_string()) + tracking);
            for b in FIGURES.chars() {
                advance.insert((a, Some(b)), self.tracked(&format!("{a}{b}"), 0.0, tracking)[1].x);
            }
        }
        Figures { advance }
    }
}

/// Figures of a value that changes every frame, laid out without shaping in `render_frame`.
struct Figures {
    advance: HashMap<(char, Option<char>), f32>,
}
impl Figures {
    /// Each figure of `text` with its x from 0, and the total advance (trailing tracking included,
    /// as Chrome counts it when it aligns the line).
    fn layout(&self, text: &str) -> (Vec<(char, f32)>, f32) {
        let chars: Vec<char> = text.chars().collect();
        let mut x = 0.0;
        let placed = chars
            .iter()
            .enumerate()
            .map(|(i, &c)| {
                let at = x;
                x += self.advance.get(&(c, chars.get(i + 1).copied())).copied().unwrap_or(0.0);
                (c, at)
            })
            .collect();
        (placed, x)
    }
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

/// `text` cut where Chrome cuts it. The HTML entry loads Be Vietnam Pro as a Latin and a
/// Vietnamese unicode-range subset, two font files, so Chrome shapes each stretch of one subset
/// on its own and never kerns across the boundary. Shaping and drawing the same runs puts every
/// glyph where the HyperFrames frames have it.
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

/// Lines of a label `width` px wide, as `text-wrap: balance` breaks them: the fewest lines, and
/// for two lines the break that leaves them closest in width.
fn balance(shaper: &Shaper, text: &str, width: f32) -> Vec<String> {
    let words: Vec<&str> = text.split(' ').filter(|w| !w.is_empty()).collect();
    // Greedy first: how many lines the text needs.
    let mut lines: Vec<String> = Vec::new();
    for w in &words {
        match lines.last_mut() {
            Some(line) if shaper.runs_width(&format!("{line} {w}")) <= width => *line = format!("{line} {w}"),
            _ => lines.push((*w).to_owned()),
        }
    }
    if lines.len() == 2 {
        let best = (1..words.len())
            .map(|k| (words[..k].join(" "), words[k..].join(" ")))
            .filter(|(a, b)| shaper.runs_width(a) <= width && shaper.runs_width(b) <= width)
            .min_by(|x, y| {
                let wx = shaper.runs_width(&x.0).max(shaper.runs_width(&x.1));
                let wy = shaper.runs_width(&y.0).max(shaper.runs_width(&y.1));
                wx.total_cmp(&wy)
            });
        if let Some((a, b)) = best {
            return vec![a, b];
        }
    }
    lines
}

fn shaper<'f>(media: &'f BarChartMedia, file: &str, size: f32) -> Shaper<'f> {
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

/// A bar's team label, one or two centred lines, each line in Chrome's runs.
struct Label {
    lines: Vec<Vec<Placed>>,
}

pub struct BarChartVideo {
    lang: &'static str,
    accent: [f32; 4],
    eyebrow: Vec<Placed>,
    title: Vec<Placed>,
    sub: Vec<Placed>,
    total_label: Vec<Placed>,
    note: Vec<Placed>,
    /// Axis numbers: text and x, one per tick.
    ticks: Vec<Placed>,
    labels: Vec<Label>,
    /// Figures of the total (128 px) and of the bar values (32 px).
    total_figures: Figures,
    value_figures: Figures,
}

impl BarChartVideo {
    /// `lang` "vi" or "en", `accent` a #rrggbb colour.
    pub fn new(media: &BarChartMedia, lang: &str, accent: &str) -> Self {
        let lang: &'static str = if lang == "en" { "en" } else { "vi" };
        let copy = if lang == "en" { &EN } else { &VI };

        let eyebrow = shaper(media, "BeVietnamPro_600SemiBold.ttf", 22.0).tracked(&nfc(&nfc(copy.eyebrow).to_uppercase()), LEFT, 0.14 * 22.0);
        let title = shaper(media, "BeVietnamPro_800ExtraBold.ttf", 64.0).tracked(&nfc(copy.title), LEFT, -0.035 * 64.0);
        let regular28 = shaper(media, "BeVietnamPro_400Regular.ttf", 28.0);
        let sub = regular28.runs(&nfc(copy.sub), LEFT);
        let semibold28 = shaper(media, "BeVietnamPro_600SemiBold.ttf", 28.0);
        let total_label = nfc(copy.total_label);
        let total_label = semibold28.runs(&total_label, RIGHT - semibold28.runs_width(&total_label));
        let note = shaper(media, "BeVietnamPro_400Regular.ttf", 22.0).runs(&nfc(copy.note), LEFT);

        // Axis numbers: right-aligned against the plot, one per gridline.
        let semibold22 = shaper(media, "BeVietnamPro_600SemiBold.ttf", 22.0);
        let ticks = TICKS
            .iter()
            .map(|&tick| {
                let text = numbers::integer(tick as u64, lang);
                Placed { x: AXIS_RIGHT - semibold22.runs_width(&text), text }
            })
            .collect();

        // Team labels: NFC, balanced onto at most two lines, each line centred in its column.
        let labels = DATA
            .iter()
            .enumerate()
            .map(|(i, d)| {
                let text = nfc(if lang == "en" { d.en } else { d.vi });
                let center = PLOT_X + (i as f32 + 0.5) * COL_W;
                let lines = balance(&semibold28, &text, LABEL_WIDTH)
                    .iter()
                    .map(|line| semibold28.runs(line, center - semibold28.runs_width(line) / 2.0))
                    .collect();
                Label { lines }
            })
            .collect();

        let total_figures = shaper(media, "BeVietnamPro_800ExtraBold.ttf", 128.0).figure_advances(-0.05 * 128.0);
        let value_figures = shaper(media, "BeVietnamPro_800ExtraBold.ttf", 32.0).figure_advances(-0.02 * 32.0);

        Self {
            lang,
            accent: parse_hex(accent),
            eyebrow,
            title,
            sub,
            total_label,
            note,
            ticks,
            labels,
            total_figures,
            value_figures,
        }
    }
}

impl std::fmt::Debug for BarChartVideo {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        f.debug_struct("BarChartVideo").finish()
    }
}

/// `<text>` elements for placed pieces, all at one baseline.
fn texts<'a>(pieces: &'a [Placed], y: f32, size: f32, weight: &'a str, fill: String) -> Vec<Svgr<'a>> {
    pieces
        .iter()
        .map(|p| fframes::svgr!(<text x={p.x} y={y} font-family={FAMILY} font-size={size} font-weight={weight} fill={fill.clone()}>{p.text.as_str()}</text>))
        .collect()
}

/// A bar: a 112 px box with 14 px top corners and 5 px bottom corners, standing on `bottom`.
fn bar_path(x: f32, top: f32, bottom: f32) -> String {
    let (r1, r2, w) = (14.0, 5.0, BAR_W);
    format!(
        "M{} {top} H{} A{r1} {r1} 0 0 1 {} {} V{} A{r2} {r2} 0 0 1 {} {bottom} H{} A{r2} {r2} 0 0 1 {x} {} V{} A{r1} {r1} 0 0 1 {} {top} Z",
        x + r1,
        x + w - r1,
        x + w,
        top + r1,
        bottom - r2,
        x + w - r2,
        x + r2,
        bottom - r2,
        top + r1,
        x + r1,
    )
}

impl Video for BarChartVideo {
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
        let t64 = frame.index as f64 / FPS as f64;

        // The card is on screen from frame 0 and settles.
        let card_y = tween(t, 0.0, 1.1, 36.0, 0.0, expo_out);

        // Header lines read in order: eyebrow, title, subtitle 0.08 s apart; the total after them.
        let rise = |start: f32| {
            let k = tween(t, start, 0.8, 0.0, 1.0, power3_out);
            (24.0 * (1.0 - k), k)
        };
        let (eyebrow_y, eyebrow_k) = rise(0.2);
        let (title_y, title_k) = rise(0.28);
        let (sub_y, sub_k) = rise(0.36);
        let (kpi_y, kpi_k) = rise(GROW as f32 - 0.1);
        let eyebrow = texts(&self.eyebrow, snap(EYEBROW_BASELINE + eyebrow_y), 22.0, "600", rgb(MUTED));
        let title = texts(&self.title, snap(TITLE_BASELINE + title_y), 64.0, "800", rgb(INK));
        let sub = texts(&self.sub, snap(SUB_BASELINE + sub_y), 28.0, "400", rgb(MUTED));
        let total_label = texts(&self.total_label, snap(TOTAL_LABEL_BASELINE + kpi_y), 28.0, "600", rgb(MUTED));

        // The total counts up over 1.5 s, right-aligned, so its left edge moves as it grows.
        let total: f64 = DATA.iter().map(|d| d.v).sum();
        let (figures, total_w) = self.total_figures.layout(&numbers::tenths(count(t64, GROW, 1.5, total), self.lang));
        let total: Vec<Svgr<'a>> = figures
            .into_iter()
            .map(|(c, x)| {
                fframes::svgr!(<text x={RIGHT - total_w + x} y={snap(TOTAL_BASELINE + kpi_y)} font-family={FAMILY} font-size="128" font-weight="800" fill={rgb(INK)}>{c.to_string()}</text>)
            })
            .collect();

        // Frame first: gridlines draw from the left 0.04 s apart, then the axis numbers.
        let grid: Vec<Svgr<'a>> = TICKS
            .iter()
            .enumerate()
            .map(|(i, &tick)| {
                let k = tween(t, 0.55 + i as f32 * 0.04, 0.9, 0.0, 1.0, power3_out);
                let top = snap(PLOT_BOTTOM - (tick / MAX) as f32 * PLOT_H - 1.0);
                let opacity = if tick == 0.0 { "0.28" } else { "0.1" };
                if k > 0.0005 {
                    fframes::svgr!(<rect x={PLOT_X} y={top} width={PLOT_W * k} height="2" fill={rgb(INK)} fill-opacity={opacity} />)
                } else {
                    Svgr::empty()
                }
            })
            .collect();
        let ticks: Vec<Svgr<'a>> = self
            .ticks
            .iter()
            .zip(TICKS)
            .enumerate()
            .map(|(i, (p, tick))| {
                let k = tween(t, 0.7 + i as f32 * 0.04, 0.4, 0.0, 1.0, linear);
                let y = snap(PLOT_BOTTOM + 8.0 - (tick / MAX) as f32 * PLOT_H);
                fframes::svgr!(<text x={p.x} y={y} opacity={k} font-family={FAMILY} font-size="22" font-weight="600" fill={rgb(MUTED)}>{p.text.as_str()}</text>)
            })
            .collect();

        // One series carries the point: the top bar takes the accent, the rest step back.
        let hl = tween(t, HL, 0.6, 0.0, 1.0, power2_in_out);
        let bottom = snap(PLOT_BOTTOM);

        // Data: each bar grows from the baseline; its value rides the bar top and counts up on the
        // same ease. The team labels rise in just before.
        let mut bars = Vec::new();
        let mut values = Vec::new();
        let mut labels = Vec::new();
        for (i, d) in DATA.iter().enumerate() {
            let at = GROW + i as f64 * STAGGER;
            let px = (d.v / MAX) as f32 * PLOT_H;
            let center = PLOT_X + (i as f32 + 0.5) * COL_W;
            let grow = tween(t, at as f32, GROW_DUR as f32, 0.0, 1.0, power3_out);
            let colour = mix(L1, if i == HIGHLIGHT { self.accent } else { REST }, hl);
            let text_colour = if i == HIGHLIGHT { INK } else { mix(INK, MUTED, hl) };

            if grow > 0.0005 {
                let x = snap(center - BAR_W / 2.0);
                let top = snap(PLOT_BOTTOM - px);
                // scaleY from the bottom edge: the rounded corners flatten with it, as in CSS.
                let squash = Transform {
                    translate_y: (bottom * (1.0 - grow)) as f64,
                    scale: (1.0f64, grow as f64).into(),
                    ..Default::default()
                };
                bars.push(fframes::svgr!(<path d={bar_path(x, top, bottom)} transform={squash} fill={rgb(colour)} fill-opacity={colour[3]} />));
            }

            let value_k = tween(t, at as f32 + 0.05, 0.3, 0.0, 1.0, linear);
            if value_k > 0.0 {
                let ride = px * (1.0 - grow);
                let (figures, w) = self.value_figures.layout(&numbers::tenths(count(t64, at, GROW_DUR, d.v), self.lang));
                let y = snap(PLOT_BOTTOM - px - VALUE_BASELINE_OVER_BAR + ride);
                let fill = rgb(text_colour);
                let figures: Vec<Svgr<'a>> = figures
                    .into_iter()
                    .map(|(c, x)| {
                        fframes::svgr!(<text x={center - w / 2.0 + x} y={y} font-family={FAMILY} font-size="32" font-weight="800" fill={fill.clone()}>{c.to_string()}</text>)
                    })
                    .collect();
                values.push(fframes::svgr!(<g opacity={value_k}>{figures}</g>));
            }

            let label_k = tween(t, (GROW - 0.15 + i as f64 * STAGGER) as f32, 0.6, 0.0, 1.0, power3_out);
            if label_k > 0.0 {
                let lines: Vec<Svgr<'a>> = self.labels[i]
                    .lines
                    .iter()
                    .enumerate()
                    .flat_map(|(n, line)| {
                        let y = snap(LABEL_TOP + n as f32 * LABEL_LINE + 28.0 + 16.0 * (1.0 - label_k));
                        texts(line, y, 28.0, "600", rgb(text_colour))
                    })
                    .collect();
                labels.push(fframes::svgr!(<g opacity={label_k}>{lines}</g>));
            }
        }

        let note = texts(&self.note, snap(NOTE_BASELINE), 22.0, "400", rgb(MUTED));

        fframes::svgr!(
            <svg xmlns="http://www.w3.org/2000/svg" width={WIDTH} height={HEIGHT} viewBox="0 0 1920 1080">
                <defs>
                    // box-shadow: 0 28px 80px rgba(15, 23, 42, 0.12): an 80 px blur is a Gaussian of σ 40.
                    <filter id="card-shadow" x="-20%" y="-30%" width="140%" height="160%">
                        <feGaussianBlur stdDeviation="40" />
                    </filter>
                </defs>
                <rect width="1920" height="1080" fill={GROUND} />
                <g transform={Transform::translate(0.0, card_y)}>
                    <rect x={CARD_X} y={CARD_Y + 28.0} width={CARD_W} height={CARD_H} rx="28" fill="rgb(15,23,42)" fill-opacity="0.12" filter="url(#card-shadow)" />
                    <rect x={CARD_X} y={CARD_Y} width={CARD_W} height={CARD_H} rx="28" fill="#ffffff" />
                    <g opacity={eyebrow_k}>{eyebrow}</g>
                    <g opacity={title_k}>{title}</g>
                    <g opacity={sub_k}>{sub}</g>
                    <g opacity={kpi_k}>{total}{total_label}</g>
                    {grid}
                    {ticks}
                    {bars}
                    {values}
                    {labels}
                    {note}
                </g>
            </svg>
        )
    }
}

#[cfg(test)]
mod tests {
    use super::numbers::{integer, tenths};

    // Expected strings are what Chrome's Intl.NumberFormat("vi-VN" / "en-US") returns.
    #[test]
    fn one_decimal() {
        for (x, vi, en) in [
            (0.0, "0,0", "0.0"),
            (0.04, "0,0", "0.0"),
            (0.05, "0,1", "0.1"),
            (0.15, "0,2", "0.2"),
            (0.25, "0,3", "0.3"),
            (9.449999, "9,4", "9.4"),
            (9.45, "9,5", "9.5"),
            (9.5, "9,5", "9.5"),
            (9.96, "10,0", "10.0"),
            (42.5, "42,5", "42.5"),
            (999.95, "1.000,0", "1,000.0"),
            (1234.56, "1.234,6", "1,234.6"),
            (12345.67, "12.345,7", "12,345.7"),
        ] {
            assert_eq!(tenths(x, "vi"), vi, "vi {x}");
            assert_eq!(tenths(x, "en"), en, "en {x}");
        }
        assert_eq!(integer(12, "vi"), "12");
        assert_eq!(integer(1200, "vi"), "1.200");
        assert_eq!(integer(1200, "en"), "1,200");
    }
}
