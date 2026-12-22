#!/usr/bin/env python3
"""Generate pre-recorded pronunciation audio for RAZ key vocabulary.

RAZ 重点词汇里有的词在沪教版单词表中已经出现过（tools/audio/manifest.json
已有发音）：直接复用 audio/words 下面的文件，不重复合成。
其余的词用同一音色 en-GB-SoniaNeural 生成到 audio/raz/<sha1-16>.mp3，
并写入 tools/audio/raz-manifest.json（{ "display text": "audio/raz/<hash>.mp3" }）。

Usage:
  /tmp/edgevenv3/bin/python tools/audio/generate_raz_audio.py [--voice VOICE] [--force]

Then rebuild js/games/raz-data.js so every word carries its audio path:
  /opt/homebrew/bin/python3 tools/build_raz_data.py
"""
import argparse
import asyncio
import hashlib
import json
from pathlib import Path

import edge_tts

ROOT = Path(__file__).resolve().parents[2]
SRC = ROOT / 'word-lists-src' / 'raz' / 'raz-data.json'
AUDIO_DIR = ROOT / 'audio' / 'raz'
WORD_MANIFEST = ROOT / 'tools' / 'audio' / 'manifest.json'
RAZ_MANIFEST = ROOT / 'tools' / 'audio' / 'raz-manifest.json'
DEFAULT_VOICE = 'en-GB-SoniaNeural'
RATE = '+0%'
CONCURRENCY = 4
RETRIES = 4


def load_words():
    """按出现顺序返回 RAZ 重点词汇里去重后的 en 文本。"""
    data = json.loads(SRC.read_text(encoding='utf-8'))
    texts = []
    seen = set()
    for level in data['levels']:
        for book in level['books']:
            for w in book['words']:
                en = w['en']
                if en not in seen:
                    seen.add(en)
                    texts.append(en)
    return texts


def audio_path(text: str) -> Path:
    digest = hashlib.sha1(text.encode('utf-8')).hexdigest()[:16]
    return AUDIO_DIR / f'{digest}.mp3'


async def synth_plain(text: str, voice: str, dst: Path):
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
            print(f'  ! retry {attempt}/{RETRIES - 1} {text!r}: {exc}')
            await asyncio.sleep(1.5 * attempt)


async def generate_one(text, voice, force, sem, stats):
    dst = audio_path(text)
    if dst.exists() and dst.stat().st_size > 500 and not force:
        stats['cached'] += 1
        return
    async with sem:
        await synth_plain(text, voice, dst)
    stats['generated'] += 1
    print(f'  + {text}  ->  {dst.name}  ({dst.stat().st_size} B)')


async def main_async(args):
    words = load_words()
    word_manifest = json.loads(WORD_MANIFEST.read_text(encoding='utf-8')) if WORD_MANIFEST.exists() else {}
    AUDIO_DIR.mkdir(parents=True, exist_ok=True)

    # 沪教版词表里已有发音的词直接复用，只合成缺的
    todo = [t for t in words if not (word_manifest.get(t) and (ROOT / word_manifest[t]).is_file())]
    print(f'RAZ words: {len(words)} | reuse from words manifest: {len(words) - len(todo)} | to generate: {len(todo)}')

    stats = {'cached': 0, 'generated': 0}
    sem = asyncio.Semaphore(CONCURRENCY)
    await asyncio.gather(*[generate_one(t, args.voice, args.force, sem, stats) for t in todo])

    manifest = {}
    missing = []
    reused = 0
    for text in words:
        shared = word_manifest.get(text)
        if shared and (ROOT / shared).is_file():
            manifest[text] = shared
            reused += 1
        elif audio_path(text).is_file() and audio_path(text).stat().st_size > 500:
            manifest[text] = audio_path(text).relative_to(ROOT).as_posix()
        else:
            missing.append(text)
    if missing:
        raise SystemExit(f'missing audio for: {missing}')

    RAZ_MANIFEST.write_text(json.dumps(manifest, ensure_ascii=False, indent=1, sort_keys=True) + '\n',
                            encoding='utf-8')
    print(f'wrote {RAZ_MANIFEST.relative_to(ROOT)}: {len(manifest)} entries '
          f'(reused {reused}, new {len(manifest) - reused}) | generated {stats["generated"]}, cached {stats["cached"]}')


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--voice', default=DEFAULT_VOICE)
    ap.add_argument('--force', action='store_true', help='regenerate existing RAZ clips')
    args = ap.parse_args()
    asyncio.run(main_async(args))


if __name__ == '__main__':
    main()
