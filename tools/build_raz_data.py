#!/usr/bin/env python3
"""Build js/games/raz-data.js from word-lists-src/raz/raz-data.json.

RAZ 绘本阅读数据：aa 级 100 本、A 级 99 本、B 级 99 本、C 级 102 本（原文、译文、重点词汇）+ D 级 90 本（重点短语/句型解析）。
源文件由 tools/build_raz_content.py 生成后保存到 word-lists-src/raz/raz-data.json
（word-lists-src 不入库，与单词表原稿的处理方式一致）。

构建时给每个重点词汇挂上发音路径（w["audio"]）：
  - 沪教版词表里已有的词复用 tools/audio/manifest.json 里的 audio/words 发音
  - RAZ 新增的词取自 tools/audio/raz-manifest.json（audio/raz，见 generate_raz_audio.py）
并给每行原文挂上整行朗读路径（l["audio"]）：
  - 取自 tools/audio/raz-line-manifest.json（audio/raz-lines，见 generate_raz_line_audio.py）
"""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / 'word-lists-src' / 'raz' / 'raz-data.json'
OUT = ROOT / 'js' / 'games' / 'raz-data.js'
WORD_MANIFEST = ROOT / 'tools' / 'audio' / 'manifest.json'
RAZ_MANIFEST = ROOT / 'tools' / 'audio' / 'raz-manifest.json'
LINE_MANIFEST = ROOT / 'tools' / 'audio' / 'raz-line-manifest.json'

# 级别的展示顺序与各自的书目数
LEVEL_SPECS = [('aa', 100), ('A', 99), ('B', 99), ('C', 102), ('D', 90)]


def validate(data):
    levels = data.get('levels')
    assert isinstance(levels, list) and len(levels) == len(LEVEL_SPECS), 'expected five levels'
    for level, (lv_id, count) in zip(levels, LEVEL_SPECS):
        assert level['id'] == lv_id, f'expected level {lv_id}'
        assert level.get('name') and level.get('intro')
        books = level['books']
        assert len(books) == count, f'expected {count} books, got {len(books)}'
        seen = set()
        for i, b in enumerate(books, 1):
            assert b['id'] == f'{lv_id}{i:02d}', f'bad id {b.get("id")}'
            assert b['id'] not in seen
            seen.add(b['id'])
            assert b['level'] == lv_id, f'{b["id"]} level'
            assert b['no'] == i
            assert b['title'] and b['titleZh'] and b['emoji']
            assert b['lines'] and all(l.get('en') and l.get('zh') for l in b['lines'])
            assert b['words'] and all(w.get('en') and w.get('zh') for w in b['words'])
            assert isinstance(b.get('phrases'), list), f'{b["id"]} phrases must be a list'
            if lv_id == 'D':
                assert 2 <= len(b['phrases']) <= 4, f'{b["id"]} phrases count'
                assert all(p.get('en') and p.get('zh') for p in b['phrases'])
            else:
                assert b['phrases'] == [], f'{b["id"]} {lv_id} level should have no phrases'
            for w in b['words']:
                assert w.get('pos'), f'{b["id"]} word missing pos: {w.get("en")}'
            for p in b['phrases']:
                assert p.get('note'), f'{b["id"]} phrase missing note: {p.get("en")}'
    return levels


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


def attach_line_audio(levels):
    """按 raz-line-manifest 给每行原文挂上整行朗读的 audio 路径并校验文件存在。"""
    manifest = json.loads(LINE_MANIFEST.read_text(encoding='utf-8'))
    total = 0
    for level in levels:
        for b in level['books']:
            for l in b['lines']:
                rel = manifest.get(l['en'])
                assert rel, f'{b["id"]} line missing audio: {l["en"]}'
                assert rel.startswith('audio/raz-lines/'), f'bad line audio path: {rel}'
                assert (ROOT / rel).is_file(), f'missing line audio file: {rel}'
                l['audio'] = rel
                total += 1
    expected = sum(len(b['lines']) for level in levels for b in level['books'])
    assert total == expected, f'line audio count mismatch: {total} != {expected}'
    return total


def main():
    data = json.loads(SRC.read_text(encoding='utf-8'))
    levels = validate(data)
    for level in levels:
        attach_audio(level)
    line_audio = attach_line_audio(levels)
    payload = json.dumps(data['levels'], ensure_ascii=False, separators=(',', ':'))
    js = (
        '// RAZ 绘本阅读数据：aa 级 100 本、A 级 99 本、B 级 99 本、C 级 102 本（原文 / 译文 / 重点词汇）+ D 级 90 本（另附重点短语与句型解析）\n'
        '// 原文为 RAZ aa / A / B / C / D 级 PDF 绘本（逐页校准；同一页的多句合并为一行，见 tools/raz_page_groups.json）；译文与词汇、短语解析为本站整理。\n'
        '// 数据结构：RAZ_LEVELS[] -> {id,name,intro,books[]}；\n'
        '// book -> {id,level,no,emoji,title,titleZh,wordCount,lexile,lines[],words[],phrases[]}；\n'
        '// lines[] -> {en,zh,audio}；words[] -> {en,pos,zh,note?,audio}；phrases[] -> {en,zh,note}（仅 D 级有内容，其余级别为 []）。\n'
        '// lines[].audio = audio/raz-lines/<hash>.mp3（整行原文的预生成朗读）；words[].audio = audio/words 或 audio/raz。\n'
        f'const RAZ_LEVELS = {payload};\n'
    )
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(js, encoding='utf-8')
    print('wrote', OUT, f'({OUT.stat().st_size / 1024:.1f} KB)')
    print('line audio fields:', line_audio)
    for level in levels:
        books = level['books']
        extra = ' | phrases: ' + str(sum(len(b['phrases']) for b in books)) if level['id'] == 'D' else ''
        print(f"{level['id']} books:", len(books),
              '| lines:', sum(len(b['lines']) for b in books),
              '| words:', sum(len(b['words']) for b in books), extra)


if __name__ == '__main__':
    main()
