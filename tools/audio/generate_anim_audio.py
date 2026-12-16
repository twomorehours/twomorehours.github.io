#!/usr/bin/env python3
"""Generate pronunciation clips for the animated picture dictionary.

Outputs audio/anims/<id>.mp3 (one clip per animation word).
Voice: en-GB-SoniaNeural (same as the vocabulary audio).

Usage:
  /tmp/edgevenv/bin/python tools/audio/generate_anim_audio.py [--force]
"""
import argparse
import asyncio
import subprocess
import sys
import tempfile
from pathlib import Path

import edge_tts

ROOT = Path(__file__).resolve().parents[2]
OUT_DIR = ROOT / 'audio' / 'anims'
VOICE = 'en-GB-SoniaNeural'
RATE = '+0%'

# 同形异音词：单独合成 read 会被读成过去式 /red/，放进逗号回声式例句
# （"I like to read, read."）再按 WordBoundary 时间戳剪出逗号后那个词。
# 逗号带来真实停顿、词后又只有句末静音，剪裁窗口不会带进相邻词的音。
CARRIER_OVERRIDES = {
    'read': {'carrier': 'I like to read, read.', 'target': 'read'},
}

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
    # 介词（第二批）
    ('across', 'across'),
    ('through', 'through'),
    ('along', 'along'),
    ('around', 'around'),
    ('past', 'past'),
    ('towards', 'towards'),
    ('left', 'left'),
    ('right', 'right'),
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
    # 新增动作（第三批）
    ('come', 'come'),
    ('put', 'put'),
    ('take-a-photo', 'take a photo'),
    ('look-at', 'look at'),
    ('wash-my-face', 'wash my face'),
    ('do-exercise', 'do exercise'),
    # 新增动作（第四批）
    ('go-out', 'go out'),
    ('see', 'see'),
    ('watch-tv', 'watch TV'),
    ('talk', 'talk'),
    ('say', 'say'),
    ('ask', 'ask'),
    ('answer', 'answer'),
    ('row-a-boat', 'row a boat'),
    ('tell-a-story', 'tell a story'),
    ('look-at-the-blackboard', 'look at the blackboard'),
    # 新增动作（第五批）
    ('blow', 'blow'),
    ('carry', 'carry'),
]


def ffmpeg_cut(src: Path, dst: Path, start: float, end: float):
    cmd = [
        'ffmpeg', '-y', '-loglevel', 'error',
        '-ss', f'{max(0.0, start):.3f}', '-to', f'{end:.3f}', '-i', str(src),
        '-ac', '1', '-ar', '24000', '-c:a', 'libmp3lame', '-b:a', '48k',
        str(dst),
    ]
    subprocess.run(cmd, check=True)


async def synth_carrier(word_id: str, dst: Path):
    info = CARRIER_OVERRIDES[word_id]
    target = info['target'].lower()
    communicate = edge_tts.Communicate(info['carrier'], VOICE, rate=RATE, boundary='WordBoundary')
    chunks, boundary = [], None
    async for chunk in communicate.stream():
        if chunk['type'] == 'audio':
            chunks.append(chunk['data'])
        elif chunk['type'] == 'WordBoundary':
            word = chunk['text'].strip('.,!?;:').lower()
            if word == target:                      # 取最后一个（逗号后的回声词）
                boundary = (chunk['offset'] / 1e7, chunk['duration'] / 1e7)
    if not chunks or boundary is None:
        raise RuntimeError(f'carrier cut failed for {word_id}')
    with tempfile.NamedTemporaryFile(suffix='.mp3', delete=False) as fh:
        carrier_path = Path(fh.name)
        fh.write(b''.join(chunks))
    try:
        ffmpeg_cut(carrier_path, dst, boundary[0] - 0.06, boundary[0] + boundary[1] + 0.2)
    finally:
        carrier_path.unlink(missing_ok=True)


async def synth(word_id: str, text: str, force: bool):
    dst = OUT_DIR / f'{word_id}.mp3'
    if dst.exists() and not force and dst.stat().st_size > 500:
        return 'cached'
    for attempt in range(1, 4):
        try:
            if word_id in CARRIER_OVERRIDES:
                await synth_carrier(word_id, dst)
            else:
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