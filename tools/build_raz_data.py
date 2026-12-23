#!/usr/bin/env python3
"""Build js/games/raz-data.js from word-lists-src/raz/raz-data.json.

RAZ 绘本阅读数据：aa 100 + A 99 + B 99 + C 102 + D 90 + E 82 + F 81 + G 82 + H 71 + I 71 + J 76 = 953 本。
aa / A / B / C 为原文、译文、重点词汇；D / E / F / G / H / I / J 另附重点短语 / 句型解析。
源文件由 tools/build_raz_content.py 生成后保存到 word-lists-src/raz/raz-data.json
（word-lists-src 不入库，与单词表原稿的处理方式一致）。

构建时给每个重点词汇挂上发音路径（w["audio"]）：
  - 沪教版词表里已有的词复用 tools/audio/manifest.json 里的 audio/words 发音
  - RAZ 新增的词取自 tools/audio/raz-manifest.json（audio/raz，见 generate_raz_audio.py）
给每行原文挂上整行朗读路径（l["audio"]）：
  - 取自 tools/audio/raz-line-manifest.json（audio/raz-lines，见 generate_raz_line_audio.py）
并给每本书的标题挂上朗读路径（titleAudio）：
  - 取自 tools/audio/raz-title-manifest.json（audio/raz-titles，见 generate_raz_title_audio.py）
美音（US TTS）：十一级 953 本都带可选的 titleAudioUs / audioUs：
  - 取自 tools/audio/raz-us-manifest.json（audio/raz-us，见 generate_raz_us_audio.py）
  - 没有美音的书不写这些字段，前端仍按原来的英音播放
"""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / 'word-lists-src' / 'raz' / 'raz-data.json'
OUT = ROOT / 'js' / 'games' / 'raz-data.js'
WORD_MANIFEST = ROOT / 'tools' / 'audio' / 'manifest.json'
RAZ_MANIFEST = ROOT / 'tools' / 'audio' / 'raz-manifest.json'
LINE_MANIFEST = ROOT / 'tools' / 'audio' / 'raz-line-manifest.json'
TITLE_MANIFEST = ROOT / 'tools' / 'audio' / 'raz-title-manifest.json'
US_MANIFEST = ROOT / 'tools' / 'audio' / 'raz-us-manifest.json'

# 级别的展示顺序与各自的书目数
LEVEL_SPECS = [('aa', 100), ('A', 99), ('B', 99), ('C', 102), ('D', 90), ('E', 82), ('F', 81), ('G', 82), ('H', 71), ('I', 71), ('J', 76)]


def validate(data):
    levels = data.get('levels')
    assert isinstance(levels, list) and len(levels) == len(LEVEL_SPECS), 'expected eleven levels'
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
            if lv_id in ('D', 'E', 'F', 'G', 'H', 'I', 'J'):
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


def attach_title_audio(levels):
    """按 raz-title-manifest 给每本书的标题挂上朗读路径并校验文件存在。"""
    manifest = json.loads(TITLE_MANIFEST.read_text(encoding='utf-8'))
    total = 0
    for level in levels:
        for b in level['books']:
            rel = manifest.get(b['title'])
            assert rel, f'{b["id"]} title missing audio: {b["title"]}'
            assert rel.startswith('audio/raz-titles/'), f'bad title audio path: {rel}'
            assert (ROOT / rel).is_file(), f'missing title audio file: {rel}'
            b['titleAudio'] = rel
            total += 1
    expected = sum(len(level['books']) for level in levels)
    assert total == expected, f'title audio count mismatch: {total} != {expected}'
    return total


def attach_us_audio(levels):
    """给已在 raz-us-manifest 里的文本挂美音路径（十一级 953 本全部有）。

    manifest = {"books": ["D01", ...], "audio": {text: path}}；只有 books 里列出的书才挂，
    其余书（即使同词同句）仍用原来的英音。只写 titleAudioUs / audioUs 可选字段，
    没有美音的书不写；返回挂上的总数。
    """
    if not US_MANIFEST.exists():
        return 0
    manifest = json.loads(US_MANIFEST.read_text(encoding='utf-8'))
    allowed = set(manifest.get('books', []))
    audios = manifest.get('audio', {})
    total = 0
    for level in levels:
        for b in level['books']:
            if b['id'] not in allowed:
                continue
            rel = audios.get(b['title'])
            if rel:
                assert rel.startswith('audio/raz-us/'), f'bad us title audio path: {rel}'
                assert (ROOT / rel).is_file(), f'missing us audio file: {rel}'
                b['titleAudioUs'] = rel
                total += 1
            for l in b['lines']:
                rel = audios.get(l['en'])
                if rel:
                    assert rel.startswith('audio/raz-us/'), f'bad us line audio path: {rel}'
                    assert (ROOT / rel).is_file(), f'missing us audio file: {rel}'
                    l['audioUs'] = rel
                    total += 1
            for w in b['words']:
                rel = audios.get(w['en'])
                if rel:
                    assert rel.startswith('audio/raz-us/'), f'bad us word audio path: {rel}'
                    assert (ROOT / rel).is_file(), f'missing us audio file: {rel}'
                    w['audioUs'] = rel
                    total += 1
    return total


def main():
    data = json.loads(SRC.read_text(encoding='utf-8'))
    levels = validate(data)
    for level in levels:
        attach_audio(level)
    line_audio = attach_line_audio(levels)
    title_audio = attach_title_audio(levels)
    us_audio = attach_us_audio(levels)
    payload = json.dumps(data['levels'], ensure_ascii=False, separators=(',', ':'))
    js = (
        '// RAZ 绘本阅读数据：aa 100 + A 99 + B 99 + C 102 + D 90 + E 82 + F 81 + G 82 + H 71 + I 71 + J 76 = 953 本（原文 / 译文 / 重点词汇；D–J 另有重点短语与句型解析）\n'
        '// 原文为 RAZ aa–J 级 PDF 绘本（逐页校准；同一页的多句合并为一行；E/F/G/H/I/J 为扫描 PDF，按 OCR 逐页校对）；译文与词汇、短语解析为本站整理。\n'
        '// 数据结构：RAZ_LEVELS[] -> {id,name,intro,books[]}；\n'
        '// book -> {id,level,no,emoji,title,titleZh,wordCount,lexile,lines[],words[],phrases[]}；\n'
        '// lines[] -> {en,zh,audio,audioUs?}；words[] -> {en,pos,zh,note?,audio,audioUs?}；phrases[] -> {en,zh,note}（D–J 有内容，aa–C 为 []）。\n'
        '// lines[].audio = audio/raz-lines/<hash>.mp3（整行原文的预生成朗读）；words[].audio = audio/words 或 audio/raz。\n'
        '// 美音（新 TTS）：十一级 953 本全部带 titleAudioUs / lines[].audioUs / words[].audioUs（audio/raz-us 路径）；旧英音字段保留。\n'
        f'const RAZ_LEVELS = {payload};\n'
    )
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(js, encoding='utf-8')
    print('wrote', OUT, f'({OUT.stat().st_size / 1024:.1f} KB)')
    print('line audio fields:', line_audio)
    print('title audio fields:', title_audio)
    print('US audio fields:', us_audio)
    for level in levels:
        books = level['books']
        extra = ' | phrases: ' + str(sum(len(b['phrases']) for b in books)) if level['id'] in ('D', 'E', 'F', 'G', 'H', 'I', 'J') else ''
        print(f"{level['id']} books:", len(books),
              '| lines:', sum(len(b['lines']) for b in books),
              '| words:', sum(len(b['words']) for b in books), extra)


if __name__ == '__main__':
    main()
