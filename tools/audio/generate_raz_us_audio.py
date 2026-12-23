#!/usr/bin/env python3
"""Generate US-English (local TTS service) audio for RAZ reading items.

给 RAZ 的标题 / 整行原文 / 重点词汇合成美音音频（本地 TTS 服务
qwen-audio-3.0-tts-plus，longanlingxin，speed 0.95，en）。
输出到 audio/raz-us/<sha1-16>.mp3，并写入 tools/audio/raz-us-manifest.json：
  {"books": ["D01", ...], "audio": {"display text": "audio/raz-us/<hash>.mp3"}}
其中 books 记录挂美音的书（只有这些书会挂 audioUs / titleAudioUs）。

已给全部十一级 953 本书生成美音（H / I / J 于 2026-12-23 补齐）。
重跑相同的 --level / --book 命令会跳过已有文件（需要重做可加 --force）。
每条新生成的美音会用 ffmpeg loudnorm 归一到 -17.5 LUFS（和原先整行英音的音量对齐）。

Usage:
  python3 tools/audio/generate_raz_us_audio.py --level D
  python3 tools/audio/generate_raz_us_audio.py --book D01

Then rebuild js/games/raz-data.js:
  /opt/homebrew/bin/python3 tools/build_raz_data.py
"""
import argparse
import concurrent.futures
import hashlib
import json
import os
import subprocess
import time
import urllib.error
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
SRC = ROOT / 'word-lists-src' / 'raz' / 'raz-data.json'
AUDIO_DIR = ROOT / 'audio' / 'raz-us'
MANIFEST = ROOT / 'tools' / 'audio' / 'raz-us-manifest.json'
BASE = os.environ.get('RAZ_US_TTS_URL', 'http://127.0.0.1:8000/v1/audio/speech')
VOICE = 'longanlingxin'
SPEED = 0.95
# 美音文件生成后用 ffmpeg loudnorm 归一到这个响度（旧的整行英音约为 -17 LUFS）。
LOUDNESS_I = -17.5

SENT_INSTR = ('Read in clear, natural American English. Use a warm, friendly teacher voice, '
              'a relaxed pace, and clear pauses at punctuation.')
WORD_INSTR = ('Say the word or phrase clearly and naturally, like a friendly teacher introducing '
              'a new vocabulary word. Use a relaxed pace.')


def load_items(level_id=None, book_ids=None):
    """Return {text: kind} in order of appearance; kind is 'sentence' or 'word'."""
    data = json.loads(SRC.read_text(encoding='utf-8'))
    items = {}
    for level in data['levels']:
        if level_id and level['id'] != level_id:
            continue
        for b in level['books']:
            if book_ids and b['id'] not in book_ids:
                continue
            for text in [b['title']] + [l['en'] for l in b['lines']]:
                if text not in items:
                    items[text] = 'sentence'
                elif items[text] == 'word':
                    items[text] = 'sentence'  # sentence instruction wins if shared
            for w in b['words']:
                items.setdefault(w['en'], 'word')
    return items


def selected_book_ids(level_id=None, book_ids=None):
    data = json.loads(SRC.read_text(encoding='utf-8'))
    ids = []
    for level in data['levels']:
        if level_id and level['id'] != level_id:
            continue
        for b in level['books']:
            if book_ids and b['id'] not in book_ids:
                continue
            ids.append(b['id'])
    return ids


def audio_path(text):
    digest = hashlib.sha1(text.encode('utf-8')).hexdigest()[:16]
    return AUDIO_DIR / f'{digest}.mp3'


def synth(text, kind, out):
    payload = {
        'input': text,
        'voice': VOICE,
        'response_format': 'mp3',
        'speed': SPEED,
        'language_hints': ['en'],
        'instructions': SENT_INSTR if kind == 'sentence' else WORD_INSTR,
    }
    data = json.dumps(payload, ensure_ascii=False).encode('utf-8')
    last = None
    for attempt in range(3):
        req = urllib.request.Request(BASE, data=data,
                                     headers={'Content-Type': 'application/json'}, method='POST')
        try:
            with urllib.request.urlopen(req, timeout=150) as r:
                ct = r.headers.get('Content-Type', '')
                body = r.read()
                if not (200 <= r.status < 300) or not ct.startswith('audio/') or len(body) < 1000:
                    raise RuntimeError(f'bad response {r.status} {ct} {len(body)}')
                out.write_bytes(body)
                return len(body)
        except urllib.error.HTTPError as e:
            err = e.read().decode('utf-8', 'replace')[:300]
            last = f'HTTP {e.code}: {err}'
            if e.code in (429, 502, 504):
                time.sleep(2 * (attempt + 1))
                continue
            raise RuntimeError(last)
        except Exception as e:  # noqa: BLE001 - retry network failures
            last = str(e)
            time.sleep(2 * (attempt + 1))
    raise RuntimeError('failed after retries: ' + str(last))


def normalize_loudness(path, target=LOUDNESS_I):
    """用 ffmpeg loudnorm 把一条美音归一到 target LUFS（和原本的英音音量对齐）。"""
    tmp = path.with_name(path.name + '.norm.mp3')
    subprocess.run(['ffmpeg', '-y', '-hide_banner', '-loglevel', 'error', '-i', str(path),
                    '-af', f'loudnorm=I={target}:TP=-1.5:LRA=11',
                    '-ar', '24000', '-ac', '1', '-c:a', 'libmp3lame', '-b:a', '160k', str(tmp)],
                   check=True)
    tmp.replace(path)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--book', action='append', default=None, help='book id, e.g. D01 (repeatable)')
    ap.add_argument('--level', default=None, help='level id, e.g. D (all its books)')
    ap.add_argument('--concurrency', type=int, default=4)
    ap.add_argument('--force', action='store_true')
    args = ap.parse_args()

    items = load_items(args.level, set(args.book) if args.book else None)
    if not items:
        raise SystemExit('no items selected')
    AUDIO_DIR.mkdir(parents=True, exist_ok=True)
    manifest = {'books': [], 'audio': {}}
    if MANIFEST.exists():
        old = json.loads(MANIFEST.read_text(encoding='utf-8'))
        if isinstance(old, dict) and 'audio' in old:
            manifest = {'books': list(old.get('books', [])), 'audio': dict(old.get('audio', {}))}
        elif isinstance(old, dict):  # 兼容最开始的扁平格式
            manifest = {'books': [], 'audio': dict(old)}
    for bid in selected_book_ids(args.level, set(args.book) if args.book else None):
        if bid not in manifest['books']:
            manifest['books'].append(bid)

    todo = []
    cached = 0
    for text, kind in items.items():
        dst = audio_path(text)
        if dst.exists() and dst.stat().st_size > 1000 and not args.force:
            cached += 1
        else:
            todo.append((text, kind, dst))
    print(f'{len(items)} unique texts selected; {cached} cached; {len(todo)} to generate '
          f'(voice={VOICE}, speed={SPEED}, concurrency={args.concurrency})', flush=True)

    t0 = time.time()
    errors = []

    def work(item):
        text, kind, dst = item
        try:
            size = synth(text, kind, dst)
            normalize_loudness(dst)
        except Exception as exc:  # noqa: BLE001
            errors.append((text, str(exc)))
            return
        manifest['audio'][text] = f'audio/raz-us/{dst.name}'
        print(f'  ok {text[:60]!r} {size}B', flush=True)

    with concurrent.futures.ThreadPoolExecutor(max_workers=args.concurrency) as ex:
        list(ex.map(work, todo))

    # All selected items (cached or new) go into the manifest.
    for text in items:
        manifest['audio'][text] = f'audio/raz-us/{audio_path(text).name}'
    MANIFEST.write_text(json.dumps(manifest, ensure_ascii=False, indent=1, sort_keys=True) + '\n',
                        encoding='utf-8')
    print(f'wrote {MANIFEST}: books {manifest["books"]}, {len(manifest["audio"])} audio entries; '
          f'generated {len(todo) - len(errors)}, '
          f'cached {cached}, errors {len(errors)}, {time.time() - t0:.0f}s', flush=True)
    if errors:
        for text, err in errors[:10]:
            print('  ERROR', repr(text), err)
        raise SystemExit(1)


if __name__ == '__main__':
    main()
