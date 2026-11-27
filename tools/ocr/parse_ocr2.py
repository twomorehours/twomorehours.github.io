#!/usr/bin/env python3
"""Parse Vision OCR output (2x images) of Shanghai English word-list PDFs.

Layout model:
- Two columns per page (left x<0.47, right x>=0.47).
- Unit sections flow down the left column then the right column, pages in order.
- At the end of each book there may be appendix sections (Proper nouns / Months /
  Days of the week / Numbers / Cardinal numbers / Ordinal numbers). Those are
  laid out as full-width tables: a centred section header, rows below split over
  both columns.
- Wrapped entries: a long English part can sit on one line, its Chinese gloss on
  the next line (sometimes with a leading English word, e.g. "Arts 国家大剧院").
"""
import json
import re
import sys
import unicodedata
from pathlib import Path

CJK_RE = re.compile(r'[\u3400-\u9fff]')
UNIT_RE = re.compile(r'^(?:Module\s*\d+\s*)?Unit\s*([0-9]+)\s*$', re.I)
PAGE_REF_RE = re.compile(r'^[Pp]\.?\s*\d+$')
FOOTER_RE = re.compile(r'(上海教育出版社|Word list|义务教育|二级词|听、说、读、写)')
NOISE_RE = re.compile(r'^[•·。！!\-—_=~]*$')

APPENDIX_TITLES = {
    'proper nouns': 'proper',
    'months': 'months',
    'days of the week': 'days',
    'numbers': 'cardinal',
    'cardinal numbers': 'cardinal',
    'ordinal numbers': 'ordinal',
    'seasons': 'seasons',
}

BOOKS = [
    ('3a', 3, '上', '三年级上册', 'san-shang'),
    ('3b', 3, '下', '三年级下册', 'san-xia'),
    ('4a', 4, '上', '四年级上册', 'si-shang'),
    ('4b', 4, '下', '四年级下册', 'si-xia'),
    ('5a', 5, '上', '五年级上册', 'wu-shang'),
    ('5b', 5, '下', '五年级下册', 'wu-xia'),
    ('6a', 6, '上', '六年级上册', 'liu-shang'),
    ('6b', 6, '下', '六年级下册', 'liu-xia'),
]

EN_PUNCT_MAP = {'？': '?', '！': '!', '，': ',', '；': ';', '：': ':', '（': '(', '）': ')',
                '’': "'", '‘': "'", '“': '"', '”': '"', '－': '-', '—': '-', '–': '-',
                '．': '.', '　': ' '}


def normalize_english(en):
    en = en.strip()
    for a, b in EN_PUNCT_MAP.items():
        en = en.replace(a, b)
    en = re.sub(r'\s+', ' ', en)
    en = re.sub(r'\s+([?!.,;:])', r'\1', en)
    en = re.sub(r'\(\s+', '(', en)
    en = re.sub(r'\s+\)', ')', en)
    return en.strip()


def normalize_chinese(zh):
    zh = zh.strip()
    zh = re.sub(r'[⋯•·]+', '…', zh)
    zh = re.sub(r'…{2,}', '……', zh)
    zh = re.sub(r'\s+', ' ', zh)
    zh = re.sub(r'(?<=[\u3400-\u9fff])\s+(?=[\u3400-\u9fff])', '', zh)
    zh = zh.replace('（ ', '（').replace(' ）', '）')
    zh = zh.replace('；;', '；').replace('，,', '，')
    return zh.strip()


def split_en_zh(text):
    """Split 'word 中文释义' into (english, chinese)."""
    m = CJK_RE.search(text)
    if not m:
        return text.strip(), ''
    p = m.start()
    if p > 0 and text[p - 1] == '（':
        p -= 1
    # Chinese punctuation right before the first CJK char belongs to Chinese too
    while p > 0 and text[p - 1] in '；，。、：…':
        p -= 1
    return text[:p].strip(), text[p:].strip()


def clean_line_text(text):
    t = text.strip()
    # OCR turns the star bullet into lowercase x before short words
    if re.match(r'^x[a-z]+', t) and not re.search(r'[\u3400-\u9fff]', t.split(' ')[0]):
        t = '*' + t[1:]
    return t


def strip_marker(text):
    t = text.lstrip()
    if t.startswith('*'):
        return True, t[1:].strip()
    return False, t


def is_continuation(text):
    if not text:
        return False
    c = text[0]
    if CJK_RE.match(c):
        return True
    if c in '（(' and len(text) > 1 and (CJK_RE.match(text[1]) or text[1] in '；，。'):
        return True
    if c in '；，。、；！？…':
        return True
    return False


class BookParser:
    def __init__(self, book_id, grade, semester, title):
        self.book_id = book_id
        self.grade = grade
        self.semester = semester
        self.title = title
        self.mode = 'units'
        self.current_unit = None
        self.current_appendix = None
        self.units = {}          # unit_no -> {'unit':'Unit N','words':[]}
        self.appendix = {}       # id -> {'id':id,'title':..., 'words':[]}
        self.appendix_order = []
        self.entries = []        # (section_kind, section_key, word)
        self.pending_en = ''

    # ---- helpers -------------------------------------------------------
    def section_words(self):
        if self.mode == 'units':
            if self.current_unit is None:
                self.current_unit = 1
                self.units.setdefault(1, {'unit': 'Unit 1', 'words': []})
            return self.units[self.current_unit]['words']
        if self.current_appendix is None:
            self.current_appendix = 'proper'
            self._ensure_appendix('proper', 'Proper nouns')
        return self.appendix[self.current_appendix]['words']

    def _ensure_appendix(self, key, title):
        if key not in self.appendix:
            self.appendix[key] = {'id': key, 'title': title, 'words': []}
            self.appendix_order.append(key)

    def flush_pending(self):
        self.pending_en = ''

    def add_line(self, text):
        text = clean_line_text(text)
        if NOISE_RE.match(text):
            return
        text = re.sub(r'\s+', ' ', text).strip()
        # A wrapped English part waiting for its Chinese gloss.
        if self.pending_en:
            while text and text[0] in '？！.?!':
                self.pending_en += text[0]
                text = text[1:].strip()
            en_part, zh_part = split_en_zh(text)
            if zh_part:
                en = (self.pending_en + ' ' + en_part).strip() if en_part else self.pending_en
                self.section_words().append({'en': normalize_english(en), 'zh': normalize_chinese(zh_part)})
                self.pending_en = ''
                return
            self.pending_en = (self.pending_en + ' ' + text).strip()
            return
        if not CJK_RE.search(text):
            self.pending_en = text
            return
        if is_continuation(text):
            words = self.section_words()
            if words:
                words[-1]['zh'] = normalize_chinese(words[-1]['zh'] + text)
            return
        star, body = strip_marker(text)
        en, zh = split_en_zh(body)
        self.section_words().append({'en': normalize_english(en), 'zh': normalize_chinese(zh)})

    # ---- page processing ----------------------------------------------
    def process_units_page(self, lines):
        for col in (0, 1):
            col_lines = [ln for ln in lines if (ln['x'] < 0.47) == (col == 0)]
            col_lines.sort(key=lambda l: (l['y'], l['x']))
            self.flush_pending()
            for ln in col_lines:
                text = ln['text'].strip()
                m = UNIT_RE.match(text)
                if m:
                    self.flush_pending()
                    self.current_unit = int(m.group(1))
                    self.units.setdefault(self.current_unit, {'unit': f'Unit {self.current_unit}', 'words': []})
                    continue
                self.add_line(text)
            self.flush_pending()

    def process_appendix_page(self, lines, headers):
        """lines may include headers; headers is the sorted list of appendix headers."""
        # lines above the first header continue the current appendix section
        if headers:
            y0 = headers[0]['y']
            above = [ln for ln in lines if ln['y'] < y0 - 1e-9]
            if above and self.current_appendix is not None:
                self._process_band(above)
            for i, h in enumerate(headers):
                y_start = h['y'] + 0.005
                y_end = headers[i + 1]['y'] - 0.005 if i + 1 < len(headers) else 2.0
                band = [ln for ln in lines if y_start <= ln['y'] < y_end]
                title = h['text'].strip()
                key = APPENDIX_TITLES.get(re.sub(r'\s+', ' ', title.lower()).strip(), title.lower().replace(' ', '-'))
                self.current_appendix = key
                self._ensure_appendix(key, title)
                self._process_band(band)
        else:
            self._process_band(lines)

    def _process_band(self, band_lines):
        for col in (0, 1):
            col_lines = [ln for ln in band_lines if (ln['x'] < 0.47) == (col == 0)]
            col_lines.sort(key=lambda l: (l['y'], l['x']))
            self.flush_pending()
            for ln in col_lines:
                text = ln['text'].strip()
                if PAGE_REF_RE.match(text) or FOOTER_RE.search(text) or NOISE_RE.match(text):
                    continue
                if ln['y'] > 0.94 or ln['y'] < 0.055:
                    continue
                self.add_line(text)
            self.flush_pending()

    def parse_page(self, page):
        lines = []
        for ln in page['lines']:
            t = ln['text'].strip()
            if not t or ln['y'] < 0.055 or ln['y'] > 0.94:
                continue
            if FOOTER_RE.search(t) or PAGE_REF_RE.match(t) or NOISE_RE.match(t):
                continue
            lines.append(ln)

        headers = [ln for ln in lines if self.is_appendix_header(ln)]
        headers.sort(key=lambda l: l['y'])

        if self.mode == 'units':
            if headers:
                y0 = headers[0]['y']
                unit_lines = [ln for ln in lines if ln['y'] < y0]
                self.process_units_page(unit_lines)
                self.mode = 'appendix'
                rest = [ln for ln in lines if ln['y'] >= y0]
                self.process_appendix_page(rest, headers)
            else:
                self.process_units_page(lines)
        else:
            self.process_appendix_page(lines, headers)

    @staticmethod
    def is_appendix_header(ln):
        t = ln['text'].strip()
        if CJK_RE.search(t) or len(t) < 3:
            return False
        if PAGE_REF_RE.match(t):
            return False
        if ln['h'] < 0.021:
            return False
        return bool(re.match(r"^[A-Z][A-Za-z' ]+$", t))

    # ---- finish --------------------------------------------------------
    def result(self):
        units = [self.units[k] for k in sorted(self.units)]
        app = []
        for key in self.appendix_order:
            sec = self.appendix[key]
            words = [w for w in sec['words'] if w['en'] and w['zh']]
            if words:
                app.append({'id': sec['id'], 'title': sec['title'], 'words': words})
        for u in units:
            u['words'] = [w for w in u['words'] if w['en'] and w['zh']]
        units = [u for u in units if u['words']]
        # dedupe identical en+zh inside same book
        seen = set()
        for sec in units + app:
            out = []
            for w in sec['words']:
                k = (w['en'].lower(), w['zh'])
                if k in seen:
                    continue
                seen.add(k)
                out.append(w)
            sec['words'] = out
        return {
            'id': self.book_id, 'grade': self.grade, 'semester': self.semester,
            'title': self.title, 'units': units, 'appendix': app,
        }


def main():
    root = Path(__file__).resolve().parents[2]
    ocr_dir = Path(sys.argv[1]) if len(sys.argv) > 1 else root / 'word-lists-src' / 'ocr2x'
    out_path = Path(sys.argv[2]) if len(sys.argv) > 2 else root / 'word-lists-src' / 'parsed.json'
    books = []
    for book_id, grade, semester, title, key in BOOKS:
        data = json.load(open(ocr_dir / f'{key}.json'))
        bp = BookParser(book_id, grade, semester, title)
        for page in data:
            bp.parse_page(page)
        b = bp.result()
        books.append(b)
        n = sum(len(u['words']) for u in b['units'])
        units = ', '.join(f"{u['unit']}:{len(u['words'])}" for u in b['units'])
        app = ', '.join(f"{a['id']}:{len(a['words'])}" for a in b['appendix'])
        print(f"{book_id} {title}: {n} unit entries | {units} | appendix: {app}")
    json.dump({'books': books}, open(out_path, 'w'), ensure_ascii=False, indent=1)
    print('wrote', out_path)


if __name__ == '__main__':
    main()