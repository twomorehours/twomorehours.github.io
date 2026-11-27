#!/usr/bin/env python3
"""Prepare per-book review packets for human/AI visual verification."""
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
SRC = ROOT / 'word-lists-src'
REVIEW = SRC / 'review'
REVIEW.mkdir(exist_ok=True)

KEYS = {
    '3a': 'san-shang', '3b': 'san-xia', '4a': 'si-shang', '4b': 'si-xia',
    '5a': 'wu-shang', '5b': 'wu-xia', '6a': 'liu-shang', '6b': 'liu-xia',
}

p2 = {b['id']: b for b in json.load(open(SRC / 'parsed2x.json'))['books']}
p1 = {b['id']: b for b in json.load(open(SRC / 'parsed1x.json'))['books']}

def flat(book):
    out = []
    for sec in book['units']:
        for w in sec['words']:
            out.append(('unit', sec['unit'], w))
    for sec in book.get('appendix', []):
        for w in sec['words']:
            out.append(('app', sec['id'], w))
    return out

lines = []
lines.append('# 单词表校对输入\n')
lines.append('每册包含 parsed2x（主数据）与 parsed1x（另一版 OCR，仅作对照）。\n')
lines.append('页面图片：`word-lists-src/pages2x/<key>/page-XX.jpg`（2 倍放大版，文字清晰）。\n')

for bid, key in KEYS.items():
    b = p2[bid]
    pages = len(list((SRC / 'pages2x' / key).glob('*.jpg')))
    json.dump(b, open(REVIEW / f'input-{bid}.json', 'w'), ensure_ascii=False, indent=1)
    json.dump(p1[bid], open(REVIEW / f'alt-{bid}.json', 'w'), ensure_ascii=False, indent=1)
    # diff between the two OCR passes (by en+zh identity)
    fa = set((s, w['en'], w['zh']) for s, _, w in flat(p1[bid]))
    fb = set((s, w['en'], w['zh']) for s, _, w in flat(p2[bid]))
    only2 = [x for x in fb if x not in fa]
    only1 = [x for x in fa if x not in fb]
    lines.append(f"## {bid} {b['title']}（{pages} 页图片：page-01.jpg … page-{pages:02d}.jpg）\n")
    lines.append(f"- 主数据文件：`word-lists-src/review/input-{bid}.json`")
    lines.append(f"- 对照 OCR：`word-lists-src/review/alt-{bid}.json`")
    lines.append(f"- 词条总数：{len(flat(b))}；两版 OCR 差异 {len(only2) + len(only1)} 条（下表，供重点核对）\n")
    if only2 or only1:
        lines.append('| 仅主数据（可能是 2x OCR 更好，也可能是错） | 仅对照 OCR |')
        lines.append('| --- | --- |')
        for i in range(max(len(only2), len(only1))):
            a = ' / '.join(str(x) for x in only2[i]) if i < len(only2) else ''
            c = ' / '.join(str(x) for x in only1[i]) if i < len(only1) else ''
            lines.append(f'| {a} | {c} |')
        lines.append('')

(REVIEW / 'README.txt').write_text('\n'.join(lines), encoding='utf-8')
print('wrote review packets to', REVIEW)
for bid in KEYS:
    b = p2[bid]
    n = len(flat(b))
    print(bid, n)