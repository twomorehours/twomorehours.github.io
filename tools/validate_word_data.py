#!/usr/bin/env python3
"""Validate generated word data (js/games/word-data.js) and flag likely OCR issues."""
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / 'js' / 'games' / 'word-data.js'
DICT = Path('/usr/share/dict/words')

# words that are fine but missing from the old web2 dictionary
WHITELIST = set('''
skateboard skatepark sandcastle firefighter erhu vlog internet jiaozi mooncake mooncakes
neighbours craft craftsman craftsmen theatre centre colourful favourite programme
snowballs snowball homeless postcard ourselves yourselves playground sunglasses
downstairs upstairs birthday cupcakes firecracker firecrackers dumpling dumplings
relative relatives toothache toothless headache backache stomachache toothbrush
wheelchair historic snapshot opera bored emperor once venue amphitheatre
x-ray ps ok hi hello goodbye
'''.split())

# suspicious Chinese snippets produced by common OCR confusions
SUSPICIOUS_ZH = [
    '白然', '墻', '乌叫', '加人', '小公', '公圆', '图害', '找不', '…•', '••', '⋯',
    '；；', '，，', '。。', '（）', '（ ）', '衣报', '兴岠', '已生', '声青',
]


def load_js(path):
    src = path.read_text(encoding='utf-8')
    m = re.search(r'const WORD_BOOKS = (\[.*\]);', src, re.S)
    if not m:
        raise SystemExit('cannot parse ' + str(path))
    return json.loads(m.group(1))


def english_unknown(en):
    bad = []
    for tok in re.findall(r"[A-Za-z][A-Za-z'\-]*", en):
        base = tok.lower().strip("'-")
        parts = [p for p in re.split(r"[-']", base) if p]
        ok = True
        for p in parts:
            variants = {p, p.rstrip('s'), p.rstrip('es'), p.rstrip('ed'), p.rstrip('d'),
                        p.rstrip('ing'), p + 's', p + 'es', p + 'ed', p + 'ing'}
            if not (variants & DICT_WORDS):
                ok = False
        if not ok and base not in WHITELIST:
            bad.append(tok)
    return bad


if __name__ == '__main__':
    DICT_WORDS = set(w.strip().lower() for w in DICT.read_text(errors='ignore').splitlines()) if DICT.exists() else set()
    books = load_js(DATA)
    total = 0
    problems = 0
    print(f'books: {len(books)}')
    for b in books:
        n = 0
        en_issues = []
        zh_issues = []
        for u in b['units']:
            for item in u['words']:
                en, zh = item[0], item[1]
                n += 1
                for tok in english_unknown(en):
                    en_issues.append((en, zh, tok))
                for s in SUSPICIOUS_ZH:
                    if s in zh or s in en:
                        zh_issues.append((en, zh, s))
                        break
        total += n
        print(f"  {b['id']} {b['title']}: {n} entries, {len(b['units'])} units"
              f"{' [verified]' if b.get('verified') else ' [OCR-RAW]'}")
        for x in en_issues:
            print(f'    EN?  {x[0]!r} | {x[1]!r}  (token {x[2]!r})')
        for x in zh_issues:
            print(f'    ZH?  {x[0]!r} | {x[1]!r}  (contains {x[2]!r})')
        problems += len(en_issues) + len(zh_issues)
    print(f'total entries: {total}')
    print(f'flagged: {problems}')

    # duplicate en+zh across a book
    for b in books:
        seen = {}
        for u in b['units']:
            for item in u['words']:
                en, zh = item[0], item[1]
                k = (en.lower(), zh)
                seen.setdefault(k, []).append(u['label'])
        dups = {k: v for k, v in seen.items() if len(v) > 1}
        if dups:
            print(f"  duplicates in {b['id']}: {len(dups)}")
            for k, v in list(dups.items())[:10]:
                print('   ', k, v)
