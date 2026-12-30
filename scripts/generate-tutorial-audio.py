#!/usr/bin/env python3
"""Generate warm English neural voiceover MP3s for all Digital Store tutorials.

Reads src/data/productTutorials.json and synthesizes each slide's narration
into public/tutorials/audio/<filename>.mp3 using Microsoft Edge Neural TTS
(en-US-AvaNeural). Existing files are skipped unless --force is passed.

Usage:
  python3 scripts/generate-tutorial-audio.py
  python3 scripts/generate-tutorial-audio.py --force
  python3 scripts/generate-tutorial-audio.py --only medledger
"""

import argparse
import asyncio
import json
from pathlib import Path
import edge_tts

ROOT = Path(__file__).resolve().parent.parent
DATA_PATH = ROOT / "src" / "data" / "productTutorials.json"
PUBLIC_DIR = ROOT / "public"
DEFAULT_VOICE = "en-US-AvaNeural"
DEFAULT_RATE = "+3%"


async def synth_one(sem: asyncio.Semaphore, text: str, out_path: Path, voice: str, rate: str, force: bool):
    if out_path.exists() and out_path.stat().st_size > 1024 and not force:
        return ("skip", out_path.name)
    out_path.parent.mkdir(parents=True, exist_ok=True)
    async with sem:
        communicate = edge_tts.Communicate(text=text, voice=voice, rate=rate)
        await communicate.save(str(out_path))
    return ("ok", out_path.name)


async def main():
    parser = argparse.ArgumentParser(description="Generate neural TTS audio for Digital Store tutorials.")
    parser.add_argument("--voice", default=DEFAULT_VOICE, help="Edge TTS voice name")
    parser.add_argument("--rate", default=DEFAULT_RATE, help="Speech rate (e.g. +3%%)")
    parser.add_argument("--only", default="", help="Only generate for a specific tutorial id")
    parser.add_argument("--force", action="store_true", help="Regenerate existing MP3 files")
    args = parser.parse_args()

    tutorials = json.loads(DATA_PATH.read_text(encoding="utf-8"))
    sem = asyncio.Semaphore(6)
    tasks = []

    for tut in tutorials:
        if args.only and tut["id"] != args.only:
            continue
        for slide in tut["slides"]:
            rel_audio = slide["audioUrl"].lstrip("/")
            out_path = PUBLIC_DIR / rel_audio
            tasks.append(synth_one(sem, slide["narration"], out_path, args.voice, args.rate, args.force))

    results = await asyncio.gather(*tasks)
    created = sum(1 for status, _ in results if status == "ok")
    skipped = sum(1 for status, _ in results if status == "skip")
    total_bytes = sum(
        (PUBLIC_DIR / s["audioUrl"].lstrip("/")).stat().st_size
        for t in tutorials
        if not args.only or t["id"] == args.only
        for s in t["slides"]
        if (PUBLIC_DIR / s["audioUrl"].lstrip("/")).exists()
    )
    print(f"Done: {created} generated, {skipped} skipped. Total audio size: {total_bytes / (1024 * 1024):.2f} MB")


if __name__ == "__main__":
    asyncio.run(main())
