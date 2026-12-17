#!/usr/bin/env python3
"""Build js/games/word-data.js from reviewed per-book JSON.

Uses word-lists-src/review/out-<id>.json when it exists (verified by reviewers),
otherwise falls back to the raw OCR parse in word-lists-src/parsed2x.json.
"""
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / 'word-lists-src'
REVIEW = SRC / 'review'
OUT = ROOT / 'js' / 'games' / 'word-data.js'
AUDIO_MANIFEST = ROOT / 'tools' / 'audio' / 'manifest.json'

BOOK_ORDER = ['3a', '3b', '4a', '4b', '5a', '5b', '6a', '6b', '7a', '7b']
APPENDIX_LABELS = {
    'proper': '专有名词',
    'months': '月份',
    'days': '星期',
    'cardinal': '数字（基数词）',
    'ordinal': '序数词',
    'seasons': '季节',
}

raw = {b['id']: b for b in json.load(open(SRC / 'parsed2x.json'))['books']}


def pick_book(bid):
    p = REVIEW / f'out-{bid}.json'
    if p.exists():
        try:
            b = json.load(open(p))
            # basic sanity checks
            assert b.get('id') == bid
            assert isinstance(b.get('units'), list)
            return b, True
        except Exception as e:
            print(f'!! {bid}: reviewed file unreadable ({e}); fallback to OCR parse')
    return raw[bid], False


AUDIO = {}


def load_audio_manifest():
    if AUDIO_MANIFEST.exists():
        try:
            data = json.load(open(AUDIO_MANIFEST, encoding='utf-8'))
            print(f'audio manifest: {len(data)} clips')
            return data
        except Exception as e:  # noqa: BLE001
            print('!! audio manifest unreadable:', e)
    print('!! audio manifest missing (run tools/audio/generate_audio.py)')
    return {}


def clean_words(words):
    out = []
    seen = set()
    for w in words:
        en = str(w.get('en', '')).strip()
        zh = str(w.get('zh', '')).strip()
        en = re.sub(r'^\*+', '', en).strip()
        en = re.sub(r'\s+', ' ', en)
        if not en or not zh:
            continue
        key = (en.lower(), zh)
        if key in seen:
            continue
        seen.add(key)
        audio = AUDIO.get(en, '')
        out.append([en, zh, audio])
    return out


def main():
    global AUDIO
    AUDIO = load_audio_manifest()
    books = []
    stats = []
    for bid in BOOK_ORDER:
        b, verified = pick_book(bid)
        units = []
        for i, u in enumerate(b.get('units') or [], 1):
            words = clean_words(u.get('words') or [])
            if not words:
                continue
            label = u.get('unit') or f'Unit {i}'
            m = re.match(r'Unit\s*(\d+)', str(label), re.I)
            uid = f'u{m.group(1)}' if m else f'u{i}'
            units.append({'id': uid, 'label': str(label), 'words': words})
        for a in b.get('appendix') or []:
            words = clean_words(a.get('words') or [])
            if not words:
                continue
            aid = a.get('id') or 'proper'
            units.append({
                'id': aid,
                'label': APPENDIX_LABELS.get(aid, a.get('title') or aid),
                'title': a.get('title') or aid,
                'appendix': True,
                'words': words,
            })
        if not units:
            print(f'!! {bid}: no words, skipped')
            continue
        book = {
            'id': bid,
            'grade': b.get('grade'),
            'semester': b.get('semester'),
            'title': b.get('title'),
            'verified': verified,
            'units': units,
        }
        books.append(book)
        n = sum(len(u['words']) for u in units)
        n_units = sum(1 for u in units if not u.get('appendix'))
        stats.append((bid, n, n_units, verified))

    payload = json.dumps(books, ensure_ascii=False, separators=(',', ':'))
    js = (
        '// 沪教版英语单词表（小学三至六年级 + 初中七上/七下）\n'
        '// 依据教材 word-list PDF 整理，经视觉校对。\n'
        '// 数据结构：books[].units[] -> {id,label,words:[[english, chinese, audioPath], ...]}\n'
        '// appendix=true 的单元为书末附录（专有名词/月份/星期/数字/序数词）。\n'
        f'const WORD_BOOKS = {payload};\n'
    )
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(js, encoding='utf-8')
    print('wrote', OUT, f'({OUT.stat().st_size / 1024:.1f} KB)')
    total = 0
    audio_count = 0
    for bid, n, n_units, verified in stats:
        total += n
        print(f"  {bid}: {n} entries, {n_units} units, {'reviewed' if verified else 'OCR-raw'}")
    for b in books:
        for u in b['units']:
            for w in u['words']:
                if len(w) > 2 and w[2]:
                    audio_count += 1
    print('total entries:', total, '| with audio:', audio_count)


if __name__ == '__main__':
    main()
