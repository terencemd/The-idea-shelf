#!/usr/bin/env python3
"""Export any Digital Store narrated tutorial as a social-media-ready MP4 video.

Reads src/data/productTutorials.json and public/tutorials/audio/*.mp3, renders
editorial slide frames with subtitles + progress bar using Pillow, and muxes
each slide with its neural voiceover MP3 via ffmpeg (H.264 + AAC, yuv420p).

Requirements:
  - ffmpeg on PATH (sudo apt-get install -y ffmpeg)
  - Pillow (pip install pillow)
  - Audio generated first via: python3 scripts/generate-tutorial-audio.py

Usage:
  python3 scripts/export-tutorial-mp4.py --id medledger --format vertical
  python3 scripts/export-tutorial-mp4.py --id digital-store-overview --format landscape
  python3 scripts/export-tutorial-mp4.py --all --format vertical
"""

import argparse
import json
import shutil
import subprocess
import tempfile
import textwrap
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
DATA_PATH = ROOT / "src" / "data" / "productTutorials.json"
PUBLIC_DIR = ROOT / "public"
OUT_DIR = ROOT / "exports" / "tutorials"

ACCENTS = {
    "indigo": (99, 102, 241),
    "emerald": (16, 185, 129),
    "amber": (245, 158, 11),
    "rose": (244, 63, 94),
    "slate": (148, 163, 184),
}


def load_font(size: int, bold: bool = False) -> ImageFont.FreeTypeFont:
    candidates = (
        [
            "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
            "/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf",
        ]
        if bold
        else [
            "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
            "/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf",
        ]
    )
    for path in candidates:
        if Path(path).exists():
            return ImageFont.truetype(path, size)
    return ImageFont.load_default()


def render_slide_png(
    slide: dict,
    slide_idx: int,
    total_slides: int,
    tutorial_title: str,
    width: int,
    height: int,
    out_png: Path,
):
    is_vertical = height > width
    bg = Image.new("RGB", (width, height), (11, 15, 23))
    draw = ImageDraw.Draw(bg)
    accent = ACCENTS.get(slide.get("accent", "indigo"), ACCENTS["indigo"])

    # Subtle top accent glow bar
    draw.rectangle([0, 0, width, 12], fill=accent)

    margin = 84 if is_vertical else 110
    content_w = width - margin * 2

    # Segmented story progress bar
    bar_y = 56 if is_vertical else 44
    gap = 12
    seg_w = (content_w - gap * (total_slides - 1)) // total_slides
    for i in range(total_slides):
        x0 = margin + i * (seg_w + gap)
        color = accent if i <= slide_idx else (48, 54, 68)
        draw.rounded_rectangle([x0, bar_y, x0 + seg_w, bar_y + 10], radius=5, fill=color)

    # Brand header
    brand_font = load_font(28 if is_vertical else 24, bold=True)
    meta_font = load_font(24 if is_vertical else 20, bold=False)
    draw.text((margin, bar_y + 34), "THE IDEA SHELF  ·  theideashelfph.com", font=brand_font, fill=(180, 190, 210))
    draw.text((margin, bar_y + 72), tutorial_title, font=meta_font, fill=(120, 132, 154))

    # Kicker pill
    kicker_y = 260 if is_vertical else 190
    kicker_font = load_font(30 if is_vertical else 24, bold=True)
    kicker_text = slide["kicker"].upper()
    kb = draw.textbbox((0, 0), kicker_text, font=kicker_font)
    kw, kh = kb[2] - kb[0], kb[3] - kb[1]
    draw.rounded_rectangle(
        [margin, kicker_y, margin + kw + 36, kicker_y + kh + 22],
        radius=20,
        fill=(26, 33, 48),
        outline=accent,
        width=2,
    )
    draw.text((margin + 18, kicker_y + 10), kicker_text, font=kicker_font, fill=accent)

    # Headline
    head_y = kicker_y + kh + 64
    head_font = load_font(68 if is_vertical else 58, bold=True)
    wrap_chars = 24 if is_vertical else 38
    head_lines = textwrap.wrap(slide["headline"], width=wrap_chars)
    y = head_y
    for line in head_lines:
        draw.text((margin, y), line, font=head_font, fill=(255, 255, 255))
        y += int((68 if is_vertical else 58) * 1.24)

    # Body
    y += 28
    body_font = load_font(38 if is_vertical else 32, bold=False)
    body_lines = textwrap.wrap(slide["body"], width=36 if is_vertical else 60)
    for line in body_lines:
        draw.text((margin, y), line, font=body_font, fill=(203, 213, 225))
        y += int((38 if is_vertical else 32) * 1.35)

    # Bullet pills
    y += 36
    bullet_font = load_font(34 if is_vertical else 28, bold=True)
    for item in slide.get("bullets", []):
        bb = draw.textbbox((0, 0), f"✓  {item}", font=bullet_font)
        bw, bh = bb[2] - bb[0], bb[3] - bb[1]
        draw.rounded_rectangle(
            [margin, y, margin + bw + 44, y + bh + 28],
            radius=14,
            fill=(22, 28, 42),
            outline=(55, 65, 81),
            width=2,
        )
        draw.text((margin + 22, y + 12), f"✓  {item}", font=bullet_font, fill=(241, 245, 249))
        y += bh + 46

    # Bottom captions box
    cap_font = load_font(32 if is_vertical else 26, bold=False)
    cap_lines = textwrap.wrap(slide["narration"], width=42 if is_vertical else 78)
    cap_line_h = int((32 if is_vertical else 26) * 1.35)
    cap_box_h = len(cap_lines) * cap_line_h + 48
    cap_y0 = height - cap_box_h - (84 if is_vertical else 56)
    draw.rounded_rectangle(
        [margin, cap_y0, width - margin, cap_y0 + cap_box_h],
        radius=18,
        fill=(18, 22, 32),
        outline=(45, 55, 72),
        width=2,
    )
    cy = cap_y0 + 24
    for line in cap_lines:
        draw.text((margin + 28, cy), line, font=cap_font, fill=(248, 250, 252))
        cy += cap_line_h

    bg.save(out_png, "PNG")


def export_tutorial(tutorial: dict, fmt: str):
    if not shutil.which("ffmpeg"):
        raise RuntimeError("ffmpeg not found on PATH. Install it first (e.g. sudo apt-get install -y ffmpeg).")

    width, height = (1080, 1920) if fmt == "vertical" else (1920, 1080)
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    out_mp4 = OUT_DIR / f"{tutorial['id']}-{fmt}.mp4"

    with tempfile.TemporaryDirectory(prefix="shelf_mp4_") as tmp:
        tmp_dir = Path(tmp)
        segment_paths = []
        slides = tutorial["slides"]

        for idx, slide in enumerate(slides):
            audio_path = PUBLIC_DIR / slide["audioUrl"].lstrip("/")
            if not audio_path.exists():
                raise FileNotFoundError(
                    f"Missing audio file {audio_path}. Run: python3 scripts/generate-tutorial-audio.py"
                )
            png_path = tmp_dir / f"slide-{idx:02d}.png"
            seg_path = tmp_dir / f"seg-{idx:02d}.mp4"
            render_slide_png(slide, idx, len(slides), tutorial["title"], width, height, png_path)

            subprocess.run(
                [
                    "ffmpeg",
                    "-y",
                    "-loglevel",
                    "error",
                    "-loop",
                    "1",
                    "-i",
                    str(png_path),
                    "-i",
                    str(audio_path),
                    "-c:v",
                    "libx264",
                    "-tune",
                    "stillimage",
                    "-c:a",
                    "aac",
                    "-b:a",
                    "128k",
                    "-pix_fmt",
                    "yuv420p",
                    "-shortest",
                    str(seg_path),
                ],
                check=True,
            )
            segment_paths.append(seg_path)

        concat_file = tmp_dir / "concat.txt"
        concat_file.write_text("\n".join(f"file '{p}'" for p in segment_paths), encoding="utf-8")

        subprocess.run(
            [
                "ffmpeg",
                "-y",
                "-loglevel",
                "error",
                "-f",
                "concat",
                "-safe",
                "0",
                "-i",
                str(concat_file),
                "-c",
                "copy",
                "-movflags",
                "+faststart",
                str(out_mp4),
            ],
            check=True,
        )

    size_mb = out_mp4.stat().st_size / (1024 * 1024)
    print(f"Exported {out_mp4.relative_to(ROOT)} ({size_mb:.2f} MB)")


def main():
    parser = argparse.ArgumentParser(description="Export Digital Store narrated tutorials to social-ready MP4.")
    parser.add_argument("--id", default="", help="Tutorial id (e.g. medledger, digital-store-overview)")
    parser.add_argument("--all", action="store_true", help="Export all 14 tutorials")
    parser.add_argument("--format", choices=["vertical", "landscape"], default="vertical", help="Video aspect ratio")
    args = parser.parse_args()

    tutorials = json.loads(DATA_PATH.read_text(encoding="utf-8"))
    if args.all:
        targets = tutorials
    elif args.id:
        targets = [t for t in tutorials if t["id"] == args.id]
        if not targets:
            valid = ", ".join(t["id"] for t in tutorials)
            raise SystemExit(f"Unknown tutorial id '{args.id}'. Valid ids: {valid}")
    else:
        raise SystemExit("Pass --id <tutorial_id> or --all")

    for tut in targets:
        export_tutorial(tut, args.format)


if __name__ == "__main__":
    main()
