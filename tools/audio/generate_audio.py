#!/usr/bin/env python3
"""Generate pre-recorded pronunciation audio for every word/phrase.

Uses Microsoft Edge neural TTS via the `edge-tts` package (no API key needed).
Default voice: en-GB-SoniaNeural (沪教版教材为英式英语).

Outputs:
  audio/words/<sha1-16>.mp3      one clip per unique display text
  tools/audio/manifest.json      { "display text": "audio/words/<hash>.mp3" }

Usage:
  /tmp/edgevenv/bin/python tools/audio/generate_audio.py [--voice VOICE] [--force]

Then rebuild js/games/word-data.js so every entry carries its audio path:
  /opt/homebrew/bin/python3 tools/build_word_data.py
"""
import argparse
import asyncio
import hashlib
import json
import re
import subprocess
import sys
import tempfile
from pathlib import Path

import edge_tts

ROOT = Path(__file__).resolve().parents[2]
DATA_JS = ROOT / 'js' / 'games' / 'word-data.js'
AUDIO_DIR = ROOT / 'audio' / 'words'
MANIFEST = ROOT / 'tools' / 'audio' / 'manifest.json'
DEFAULT_VOICE = 'en-GB-SoniaNeural'
RATE = '+0%'
CONCURRENCY = 4
RETRIES = 4

# Speech text overrides for display texts that read awkwardly when synthesized
# verbatim (parentheses / ellipsis), or that are heteronyms needing context.
SPEECH_OVERRIDES = {
    'grandfather (grandpa)': 'grandfather, grandpa',
    'grandmother (grandma)': 'grandmother, grandma',
    'a (an)': 'a, an',
    # 拼音地名用英文 TTS 直读会跑偏，改成音近拼写（显示文字不变）
    "Xi'an Bell Tower": 'Shee-ahn Bell Tower',
    'there (is, are)': 'there is, there are',
    'more ... than': 'more than',
    '(be) full of': 'be full of',
    '(be) weak in': 'be weak in',
    'not ... any more': 'not any more',
    'act ... out': 'act out',
    'try ... on': 'try on',
    'put ... on': 'put on',
    'pull ... out': 'pull out',
    'far away from ...': 'far away from',
    '(be) kind to ...': 'be kind to',
    'get ... in': 'get in',
    'praise ... for ...': 'praise someone for something',
    # 七年级新增：省略号占位的短语按自然说法朗读
    'get ... ready for': 'get ready for',
    'provide ... with ...': 'provide someone with something',
    'add ... to...': 'add something to something',
    'play a role in ...': 'play a role in',
}

# Heteronyms: synthesize a carrier sentence (to fix the pronunciation), then cut
# the target word out using edge-tts WordBoundary timestamps.
# 例句把目标词在逗号后重复一遍：逗号产生真实停顿，句尾后面也只有静音，
# 剪裁窗口落在静音里就不会带进相邻词的音。取最后一个（回声）那个词。
CARRIER_OVERRIDES = {
    'read': {'carrier': 'I like to read, read.', 'target': 'read'},
    'live': {'carrier': 'It is a nice place to live, live.', 'target': 'live'},
    'use': {'carrier': 'It is easy to use, use.', 'target': 'use'},
    'wind': {'carrier': 'I can feel the cold wind, wind.', 'target': 'wind'},
    'present': {'carrier': 'This is a birthday present, present.', 'target': 'present'},
    'project': {'carrier': 'I am proud of my project, project.', 'target': 'project'},
}


def load_texts():
    src = DATA_JS.read_text(encoding='utf-8')
    m = re.search(r'const WORD_BOOKS = (\[.*\]);', src, re.S)
    if not m:
        raise SystemExit('cannot parse WORD_BOOKS from ' + str(DATA_JS))
    books = json.loads(m.group(1))
    texts = []
    seen = set()
    for b in books:
        for u in b['units']:
            for w in u['words']:
                en = w[0]
                if en not in seen:
                    seen.add(en)
                    texts.append(en)
    return texts


def audio_path(text: str) -> Path:
    digest = hashlib.sha1(text.encode('utf-8')).hexdigest()[:16]
    return AUDIO_DIR / f'{digest}.mp3'


def speech_text(text: str) -> str:
    if text in SPEECH_OVERRIDES:
        return SPEECH_OVERRIDES[text]
    t = text
    t = re.sub(r'\(([^)]*)\)', r'\1', t)      # (be) -> be
    t = re.sub(r'\.{2,}|…+', ',', t)          # ellipsis -> short pause
    t = re.sub(r'\s+', ' ', t).strip()
    t = re.sub(r'\s+([,.!?;:])', r'\1', t)
    return t or text


def ffmpeg_cut(src: Path, dst: Path, start: float, end: float):
    start = max(0.0, start)
    end = max(start + 0.15, end)
    cmd = [
        'ffmpeg', '-y', '-loglevel', 'error',
        '-ss', f'{start:.3f}', '-to', f'{end:.3f}', '-i', str(src),
        '-ac', '1', '-ar', '24000', '-c:a', 'libmp3lame', '-b:a', '48k',
        str(dst),
    ]
    subprocess.run(cmd, check=True)


async def synth_plain(text: str, voice: str, dst: Path):
    communicate = edge_tts.Communicate(text, voice, rate=RATE)
    await communicate.save(str(dst))


async def synth_carrier(text: str, voice: str, dst: Path):
    info = CARRIER_OVERRIDES[text]
    carrier = info['carrier']
    target = info['target'].lower()
    communicate = edge_tts.Communicate(carrier, voice, rate=RATE, boundary='WordBoundary')
    chunks = []
    boundary = None
    async for chunk in communicate.stream():
        if chunk['type'] == 'audio':
            chunks.append(chunk['data'])
        elif chunk['type'] == 'WordBoundary':
            word = chunk['text'].strip('.,!?;:').lower()
            if word == target:                      # 取最后一个（逗号后的回声词）
                boundary = (chunk['offset'] / 1e7, chunk['duration'] / 1e7)
    if not chunks:
        raise RuntimeError('no audio for carrier: ' + carrier)
    if boundary is None:
        raise RuntimeError('word boundary not found for ' + text)
    start, duration = boundary
    with tempfile.NamedTemporaryFile(suffix='.mp3', delete=False) as fh:
        carrier_path = Path(fh.name)
        fh.write(b''.join(chunks))
    try:
        ffmpeg_cut(carrier_path, dst, start - 0.06, start + duration + 0.20)
    finally:
        carrier_path.unlink(missing_ok=True)
    if not dst.exists() or dst.stat().st_size < 800:
        raise RuntimeError('cut audio too small for ' + text)


async def generate_one(text: str, voice: str, force: bool, sem: asyncio.Semaphore, stats):
    dst = audio_path(text)
    if dst.exists() and not force and dst.stat().st_size > 500:
        stats['skipped'] += 1
        return
    async with sem:
        last_err = None
        for attempt in range(1, RETRIES + 1):
            try:
                if text in CARRIER_OVERRIDES:
                    await synth_carrier(text, voice, dst)
                else:
                    await synth_plain(speech_text(text), voice, dst)
                stats['done'] += 1
                if stats['done'] % 25 == 0:
                    print(f"  ... {stats['done']} generated, {stats['skipped']} cached", flush=True)
                return
            except Exception as e:  # noqa: BLE001 - retry any TTS/network error
                last_err = e
                await asyncio.sleep(1.2 * attempt)
        stats['failed'].append((text, str(last_err)))
        print(f"  !! failed: {text!r} -> {last_err}", flush=True)


async def main_async(args):
    texts = load_texts()
    AUDIO_DIR.mkdir(parents=True, exist_ok=True)
    MANIFEST.parent.mkdir(parents=True, exist_ok=True)
    print(f'texts: {len(texts)}, voice: {args.voice}, concurrency: {CONCURRENCY}')
    sem = asyncio.Semaphore(CONCURRENCY)
    stats = {'done': 0, 'skipped': 0, 'failed': []}
    await asyncio.gather(*(generate_one(t, args.voice, args.force, sem, stats) for t in texts))

    manifest = {}
    for t in texts:
        p = audio_path(t)
        if p.exists() and p.stat().st_size > 500:
            manifest[t] = str(p.relative_to(ROOT))
    MANIFEST.write_text(json.dumps(manifest, ensure_ascii=False, indent=1, sort_keys=True), encoding='utf-8')
    total_bytes = sum((ROOT / p).stat().st_size for p in manifest.values())
    print(f"manifest: {MANIFEST} ({len(manifest)} clips, {total_bytes / 1024 / 1024:.1f} MB)")
    if stats['failed']:
        print(f"FAILED: {len(stats['failed'])}")
        for t, e in stats['failed'][:10]:
            print('  ', t, '->', e)
        sys.exit(1)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--voice', default=DEFAULT_VOICE)
    ap.add_argument('--force', action='store_true', help='regenerate existing clips')
    args = ap.parse_args()
    asyncio.run(main_async(args))


if __name__ == '__main__':
    main()
