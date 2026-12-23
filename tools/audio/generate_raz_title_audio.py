#!/usr/bin/env python3
"""Generate pre-recorded audio for every RAZ book title.

绘本标题（如 "A Day of Firsts"）直接交给 edge-tts 合成朗读，音色与单词、整行
朗读一致（en-GB-SoniaNeural，rate +0%）。相同标题只合成一次，输出到
audio/raz-titles/<sha1-16>.mp3，并写入 tools/audio/raz-title-manifest.json
（{ "display title": "audio/raz-titles/<hash>.mp3" }）。

Usage:
  /tmp/edgevenv3/bin/python tools/audio/generate_raz_title_audio.py [--voice VOICE] [--force]

Then rebuild js/games/raz-data.js so every book carries its titleAudio path:
  /opt/homebrew/bin/python3 tools/build_raz_data.py
"""
import argparse
import asyncio
import hashlib
import json
import re
import time
from pathlib import Path

import edge_tts

ROOT = Path(__file__).resolve().parents[2]
SRC = ROOT / 'word-lists-src' / 'raz' / 'raz-data.json'
AUDIO_DIR = ROOT / 'audio' / 'raz-titles'
MANIFEST = ROOT / 'tools' / 'audio' / 'raz-title-manifest.json'
DEFAULT_VOICE = 'en-GB-SoniaNeural'
RATE = '+0%'
CONCURRENCY = 4
RETRIES = 4


def load_titles():
    """按出现顺序返回去重后的绘本标题文本。"""
    data = json.loads(SRC.read_text(encoding='utf-8'))
    titles = []
    seen = set()
    for level in data['levels']:
        for book in level['books']:
            title = book['title']
            if title not in seen:
                seen.add(title)
                titles.append(title)
    return titles


def tts_text(title: str) -> str:
    """标题里个别逗号后没空格（如 "Oh,Raccoon"），合成时补一个空格让停顿更自然。"""
    return re.sub(r',(?=\S)', ', ', title)


def audio_path(title: str) -> Path:
    digest = hashlib.sha1(title.encode('utf-8')).hexdigest()[:16]
    return AUDIO_DIR / f'{digest}.mp3'


async def synth_plain(title: str, voice: str, dst: Path):
    text = tts_text(title)
    for attempt in range(1, RETRIES + 1):
        try:
            if dst.exists():
                dst.unlink()
            comm = edge_tts.Communicate(text, voice, rate=RATE)
            await comm.save(str(dst))
            if dst.exists() and dst.stat().st_size > 500:
                return
            size = dst.stat().st_size if dst.exists() else 0
            raise RuntimeError(f'empty audio file ({size} bytes)')
        except Exception as exc:  # noqa: BLE001 - retry the TTS request
            if attempt == RETRIES:
                raise
            print(f'  ! retry {attempt}/{RETRIES - 1} {title!r}: {exc}', flush=True)
            await asyncio.sleep(1.5 * attempt)


async def generate_one(title, voice, force, sem, stats):
    dst = audio_path(title)
    if dst.exists() and dst.stat().st_size > 500 and not force:
        stats['cached'] += 1
        return
    async with sem:
        await synth_plain(title, voice, dst)
    stats['generated'] += 1
    if stats['generated'] % 50 == 0:
        print(f"  ... {stats['generated']} generated / {stats['cached']} cached "
              f"({time.strftime('%H:%M:%S')})", flush=True)


async def main_async(args):
    AUDIO_DIR.mkdir(parents=True, exist_ok=True)
    titles = load_titles()
    sem = asyncio.Semaphore(args.concurrency)
    stats = {'generated': 0, 'cached': 0}
    print(f'{len(titles)} unique titles -> {AUDIO_DIR} (voice={args.voice}, concurrency={args.concurrency})', flush=True)
    t0 = time.time()
    tasks = [asyncio.create_task(generate_one(t, args.voice, args.force, sem, stats)) for t in titles]
    await asyncio.gather(*tasks)
    manifest = {t: f'audio/raz-titles/{audio_path(t).name}' for t in titles}
    MANIFEST.write_text(json.dumps(manifest, ensure_ascii=False, indent=1, sort_keys=True) + '\n', encoding='utf-8')
    print(f'wrote {MANIFEST}: {len(manifest)} entries '
          f'(generated {stats["generated"]}, cached {stats["cached"]}) in {time.time() - t0:.0f}s', flush=True)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--voice', default=DEFAULT_VOICE)
    ap.add_argument('--force', action='store_true')
    ap.add_argument('--concurrency', type=int, default=CONCURRENCY)
    args = ap.parse_args()
    asyncio.run(main_async(args))


if __name__ == '__main__':
    main()
