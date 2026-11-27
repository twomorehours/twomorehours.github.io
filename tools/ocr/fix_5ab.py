#!/usr/bin/env python3
"""Manual corrections for 5a/5b (reviewer-5 stalled; checked against page images)."""
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
SRC = ROOT / 'word-lists-src'
REVIEW = SRC / 'review'

books = {b['id']: b for b in json.load(open(SRC / 'parsed2x.json'))['books']}

# (book, old_en, old_zh) -> (new_en, new_zh)
FIXES = {
    ('5a', 'more …than', '超过；比…更…'): ('more ... than', '超过；比……更……'),
    ('5a', 'near', '在…附近'): ('near', '在……附近'),
    ('5a', 'makejiaozi', '包饺子'): ('make jiaozi', '包饺子'),

    ('5b', 'tidy up', '把…整理好'): ('tidy up', '把……整理好'),
    ('5b', '(be) full of', '装满…充满…'): ('(be) full of', '装满……；充满……'),
    ('5b', 'in front of', '在…前面'): ('in front of', '在……前面'),
    ('5b', 'not... any more', '不再'): ('not ... any more', '不再'),
    ('5b', 'act.Out', '表演'): ('act ... out', '表演'),
    ('5b', 'in the south of', '在…的南部'): ('in the south of', '在……的南部'),
    ('5b', 'show', '给…看'): ('show', '给……看'),
    ('5b', 'build', '建筑：建造'): ('build', '建筑；建造'),
    ('5b', 'try ••.on', '试穿（衣物）'): ('try ... on', '试穿（衣物）'),
    ('5b', 'put..on', '穿；戴'): ('put ... on', '穿；戴'),
    ('5b', 'pull.out', '把…拔出'): ('pull ... out', '把……拔出'),
    ('5b', 'invent', '发明某物'): ('invent', '发明'),
    ('5b', 'something', '某事；'): ('something', '某事；某物'),
    ('5b', 'far away from.', '远离……'): ('far away from ...', '远离……'),
    ('5b', 'call', '把…叫做'): ('call', '把……叫做'),
    ('5b', 'at the end of', '在…的最后'): ('at the end of', '在……的最后'),
    ('5b', 'wall', '墙；围墻'): ('wall', '墙；围墙'),
    ('5b', '(be) kind to...', '对…友好拆掉'): ('(be) kind to ...', '对……友好'),
    ('5b', 'knock down', '推倒；'): ('knock down', '推倒；拆掉'),
}

ZH_SINGLE_ELLIPSIS = re.compile(r'(?<!…)…(?!…)')


def clean_en(en):
    if '…' in en or '••' in en or '..' in en or '•' in en:
        en = en.replace('•', '.')
        en = re.sub(r'\.{2,}', '...', en)
        en = en.replace('…', '...')
        # ensure spaces around the ellipsis
        en = re.sub(r'\s*\.\.\.\s*', ' ... ', en)
        en = re.sub(r'\s+', ' ', en).strip()
    return en


def clean_zh(zh):
    zh = re.sub(r'…{3,}', '……', zh)
    zh = ZH_SINGLE_ELLIPSIS.sub('……', zh)
    zh = zh.replace('；；', '；').replace('，，', '，').replace('。。', '。')
    zh = zh.replace('围墻', '围墙')
    return zh


def process(bid):
    book = books[bid]
    out = {'id': book['id'], 'grade': book['grade'], 'semester': book['semester'],
           'title': book['title'], 'units': [], 'appendix': []}
    for sec in book['units'] + book.get('appendix', []):
        words = []
        for w in sec['words']:
            key = (bid, w['en'], w['zh'])
            en, zh = FIXES.get(key, (w['en'], w['zh']))
            en, zh = clean_en(en), clean_zh(zh)
            words.append({'en': en, 'zh': zh})
        target = out['appendix'] if 'id' in sec else out['units']
        item = {'unit': sec['unit']} if 'unit' in sec else {'id': sec['id'], 'title': sec['title']}
        item['words'] = words
        target.append(item)
    return out


for bid in ('5a', '5b'):
    data = process(bid)
    path = REVIEW / f'out-{bid}.json'
    json.dump(data, open(path, 'w'), ensure_ascii=False, indent=1)
    n = sum(len(u['words']) for u in data['units']) + sum(len(a['words']) for a in data['appendix'])
    print('wrote', path, n, 'entries')