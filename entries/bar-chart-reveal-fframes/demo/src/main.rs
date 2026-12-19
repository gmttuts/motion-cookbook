#[cfg(all(
    not(test),
    feature = "dynamic-linking",
    any(target_os = "macos", target_os = "linux"),
    not(target_feature = "crt-static"),
))]
use fframes_dylib as _;
use bar_chart_reveal_fframes::{BarChartMedia, BarChartVideo, HEIGHT, WIDTH};
use fframes::cli::clap; // the derive below expands to `clap::...`
use fframes::{EncoderOptions, RenderOptions, StaticMediaProvider, cli};
use fframes_skia_renderer::{SkiaFFramesRenderer, SkiaPipelineConcurrencyPolicy, SkiaPipelineConfig};
use std::process::ExitCode;

/// The entry's variables, next to the standard commands of `fframes::cli` (render, preview, frame,
/// strip, inspect...). Run `cargo run --release -- --help`.
#[derive(Debug, clap::Args)]
struct VideoArgs {
    /// Language of the copy and of the number format (vi: 9,5, en: 9.5)
    #[arg(long, default_value = "vi", value_parser = ["vi", "en"], global = true)]
    lang: String,
    /// Accent colour of the highlighted bar (#rrggbb)
    #[arg(long, default_value = "#ff8a3d", value_parser = hex_colour, global = true)]
    accent: String,
}

/// A #rgb or #rrggbb colour, returned as #rrggbb (the highlight blends from grey into it).
fn hex_colour(s: &str) -> Result<String, String> {
    let hex = s.strip_prefix('#').unwrap_or(s);
    if !hex.chars().all(|c| c.is_ascii_hexdigit()) {
        return Err(format!("{s} is not a #rrggbb colour"));
    }
    match hex.len() {
        6 => Ok(format!("#{hex}")),
        3 => Ok(format!("#{}", hex.chars().flat_map(|c| [c, c]).collect::<String>())),
        _ => Err(format!("{s} is not a #rrggbb colour")),
    }
}

fn main() -> ExitCode {
    let args = cli::parse::<VideoArgs>();
    let media = BarChartMedia::prepare().expect("media");
    let video = BarChartVideo::new(&media, &args.app.lang, &args.app.accent);

    #[cfg(target_os = "macos")]
    let gpu = fframes_skia_renderer::metal::SkiaMetalCtx::new(WIDTH, HEIGHT).expect("GPU context (Metal)");
    #[cfg(not(target_os = "macos"))]
    let gpu = fframes_skia_renderer::vulkan::SkiaVulkanCtx::new(WIDTH, HEIGHT).expect("GPU context (Vulkan)");
    let config = SkiaPipelineConfig { concurrency_policy: SkiaPipelineConcurrencyPolicy::MaxPerformance, ..Default::default() };
    #[cfg(target_os = "macos")]
    let backend = SkiaFFramesRenderer::new_metal(&gpu, config).expect("skia renderer");
    #[cfg(not(target_os = "macos"))]
    let backend = SkiaFFramesRenderer::new_vulkan(&gpu, config).expect("skia renderer");

    cli::new(
        &video,
        RenderOptions {
            media: Some(&media),
            video_encoder_options: EncoderOptions {
                preferred_encoder: Some("libx264"),
                codec_params: Some(&[("crf", "20"), ("preset", "medium"), ("tune", "animation")]),
                ..Default::default()
            },
            ..Default::default()
        },
    )
    .args(args)
    // Frame previews (frame, strip, onion) and inspect use the same Skia backend.
    .backend(backend)
    // `preview` opens the real-time GPU player; right-click the picture to leave a review comment.
    .preview(fframes_native_player::cli_preview)
    .run()
}
