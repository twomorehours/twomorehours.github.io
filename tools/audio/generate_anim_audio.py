#!/usr/bin/env python3
"""Generate pronunciation clips for the animated picture dictionary.

Outputs audio/anims/<id>.mp3 (one clip per animation word).
Voice: en-GB-SoniaNeural (same as the vocabulary audio).

Usage:
  /tmp/edgevenv/bin/python tools/audio/generate_anim_audio.py [--force]
"""
import argparse
import asyncio
import sys
from pathlib import Path

import edge_tts

ROOT = Path(__file__).resolve().parents[2]
OUT_DIR = ROOT / 'audio' / 'anims'
VOICE = 'en-GB-SoniaNeural'
RATE = '+0%'

WORDS = [
    # 位置介词
    ('in', 'in'),
    ('on', 'on'),
    ('under', 'under'),
    ('behind', 'behind'),
    ('in-front-of', 'in front of'),
    ('next-to', 'next to'),
    ('between', 'between'),
    ('over', 'over'),
    ('near', 'near'),
    # 常用动作
    ('push', 'push'),
    ('pull', 'pull'),
    ('jump', 'jump'),
    ('run', 'run'),
    ('walk', 'walk'),
    ('open', 'open'),
    ('close', 'close'),
    ('eat', 'eat'),
    ('drink', 'drink'),
    ('throw', 'throw'),
    ('catch', 'catch'),
    ('sit', 'sit'),
    ('stand', 'stand'),
    ('sleep', 'sleep'),
    ('swim', 'swim'),
    ('read', 'read'),
    ('write', 'write'),
    ('sing', 'sing'),
    ('dance', 'dance'),
    ('draw', 'draw'),
    ('count', 'count'),
    ('clap', 'clap'),
    ('nod', 'nod'),
    ('laugh', 'laugh'),
    ('cry', 'cry'),
    ('think', 'think'),
    ('skip', 'skip'),
    ('ride-a-bike', 'ride a bike'),
    ('fly-a-kite', 'fly a kite'),
    ('play-football', 'play football'),
    ('play-basketball', 'play basketball'),
    ('get-up', 'get up'),
    ('brush-my-teeth', 'brush my teeth'),
]


async def synth(word_id: str, text: str, force: bool):
    dst = OUT_DIR / f'{word_id}.mp3'
    if dst.exists() and not force and dst.stat().st_size > 500:
        return 'cached'
    for attempt in range(1, 4):
        try:
            await edge_tts.Communicate(text, VOICE, rate=RATE).save(str(dst))
            if dst.stat().st_size < 500:
                raise RuntimeError('empty audio')
            return 'ok'
        except Exception as e:  # noqa: BLE001
            if attempt == 3:
                print(f'  !! failed {word_id}: {e}', file=sys.stderr)
                return 'failed'
            await asyncio.sleep(attempt)


async def main(force: bool):
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    results = await asyncio.gather(*(synth(i, t, force) for i, t in WORDS))
    ok = results.count('ok')
    cached = results.count('cached')
    failed = results.count('failed')
    total = sum(f.stat().st_size for f in OUT_DIR.glob('*.mp3'))
    print(f'audio/anims: {ok} generated, {cached} cached, {failed} failed, {total / 1024:.1f} KB')
    if failed:
        sys.exit(1)


if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('--force', action='store_true')
    args = ap.parse_args()
    asyncio.run(main(args.force))