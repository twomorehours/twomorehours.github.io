#!/usr/bin/env python3
"""Build js/games/raz-data.js from word-lists-src/raz/raz-data.json.

RAZ D 级 92 本绘本的阅读内容（原文、译文、重点词汇、重点短语/句型解析）。
源文件由 tools/build_raz_content.py 生成后保存到 word-lists-src/raz/raz-data.json
（word-lists-src 不入库，与单词表原稿的处理方式一致）。

构建时给每个重点词汇挂上发音路径（w["audio"]）：
  - 沪教版词表里已有的词复用 tools/audio/manifest.json 里的 audio/words 发音
  - RAZ 新增的词取自 tools/audio/raz-manifest.json（audio/raz，见 generate_raz_audio.py）
"""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / 'word-lists-src' / 'raz' / 'raz-data.json'
OUT = ROOT / 'js' / 'games' / 'raz-data.js'
WORD_MANIFEST = ROOT / 'tools' / 'audio' / 'manifest.json'
RAZ_MANIFEST = ROOT / 'tools' / 'audio' / 'raz-manifest.json'


def validate(data):
    levels = data.get('levels')
    assert isinstance(levels, list) and len(levels) == 1, 'expected one level'
    level = levels[0]
    assert level['id'] == 'D', 'expected level D'
    books = level['books']
    assert len(books) == 92, f'expected 92 books, got {len(books)}'
    seen = set()
    for i, b in enumerate(books, 1):
        assert b['id'] == f'D{i:02d}', f'bad id {b.get("id")}'
        assert b['id'] not in seen
        seen.add(b['id'])
        assert b['no'] == i
        assert b['title'] and b['titleZh'] and b['emoji']
        assert b['lines'] and all(l.get('en') and l.get('zh') for l in b['lines'])
        assert b['words'] and all(w.get('en') and w.get('zh') for w in b['words'])
        assert b['phrases'] and all(p.get('en') and p.get('zh') for p in b['phrases'])
        for w in b['words']:
            assert w.get('pos'), f'{b["id"]} word missing pos: {w.get("en")}'
        for p in b['phrases']:
            assert p.get('note'), f'{b["id"]} phrase missing note: {p.get("en")}'
    return level


def attach_audio(level):
    """按 raz-manifest（已包含复用的 words 发音）给每个重点词汇挂上 audio 路径并校验文件存在。"""
    manifest = json.loads(RAZ_MANIFEST.read_text(encoding='utf-8'))
    total = 0
    for b in level['books']:
        for w in b['words']:
            rel = manifest.get(w['en'])
            assert rel, f'{b["id"]} word missing pronunciation: {w["en"]}'
            assert rel.startswith(('audio/raz/', 'audio/words/')), f'bad audio path: {rel}'
            assert (ROOT / rel).is_file(), f'missing audio file: {rel}'
            w['audio'] = rel
            total += 1
    expected = sum(len(b['words']) for b in level['books'])
    assert total == expected, f'audio count mismatch: {total} != {expected}'
    return total


def main():
    data = json.loads(SRC.read_text(encoding='utf-8'))
    level = validate(data)
    attach_audio(level)
    payload = json.dumps(data['levels'], ensure_ascii=False, separators=(',', ':'))
    js = (
        '// RAZ D 级 92 本绘本阅读数据（原文 / 译文 / 重点词汇 / 重点短语与句型解析）\n'
        '// 原文为用户提供的 RAZ D 级 92 本文字版；译文与词汇、短语解析为本站整理。\n'
        '// 数据结构：RAZ_LEVELS[] -> {id,name,intro,books[]}；\n'
        '// book -> {id,level,no,emoji,title,titleZh,wordCount,lexile,lines[],words[],phrases[]}；\n'
        '// lines[] -> {en,zh}；words[] -> {en,pos,zh,note?,audio}；phrases[] -> {en,zh,note}。\n'
        f'const RAZ_LEVELS = {payload};\n'
    )
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(js, encoding='utf-8')
    print('wrote', OUT, f'({OUT.stat().st_size / 1024:.1f} KB)')
    books = level['books']
    print('books:', len(books),
          '| lines:', sum(len(b['lines']) for b in books),
          '| words:', sum(len(b['words']) for b in books),
          '| phrases:', sum(len(b['phrases']) for b in books))
    for b in books:
        print(f"  {b['id']} {b['title']} — {len(b['lines'])} lines, {len(b['words'])} words, {len(b['phrases'])} phrases")


if __name__ == '__main__':
    main()
