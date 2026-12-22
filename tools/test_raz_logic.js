// RAZ reading data & UI logic unit tests (Node, no browser needed).
// Run: /opt/homebrew/bin/node tools/test_raz_logic.js
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.resolve(__dirname, '..');
const dataSrc = fs.readFileSync(path.join(root, 'js/games/raz-data.js'), 'utf8');
const uiSrc = fs.readFileSync(path.join(root, 'js/games/raz-reading.js'), 'utf8');

const sandbox = { console };
vm.createContext(sandbox);
vm.runInContext(dataSrc + '\n;this.RAZ_LEVELS = RAZ_LEVELS;', sandbox);
vm.runInContext(uiSrc + '\n;this.RazReading = RazReading;', sandbox);

const RAZ_LEVELS = sandbox.RAZ_LEVELS;
const RazReading = sandbox.RazReading;

let failures = 0;
function assert(cond, msg) {
    if (!cond) {
        failures++;
        console.error('FAIL:', msg);
    }
}
function test(name, fn) {
    try {
        fn();
        console.log('ok  -', name);
    } catch (e) {
        failures++;
        console.error('FAIL:', name, '->', e && e.message);
    }
}

// ---------- data shape ----------
test('RAZ_LEVELS has one level D with 92 books', () => {
    assert(Array.isArray(RAZ_LEVELS), 'RAZ_LEVELS should be an array');
    assert(RAZ_LEVELS.length === 1, 'expected 1 level, got ' + RAZ_LEVELS.length);
    assert(RAZ_LEVELS[0].id === 'D', 'level id should be D');
    assert(RAZ_LEVELS[0].name === 'D 级', 'level name');
    assert(RAZ_LEVELS[0].books.length === 92, 'expected 92 books');
});

test('books are D01..D92 in order', () => {
    RAZ_LEVELS[0].books.forEach((b, i) => {
        assert(b.id === 'D' + String(i + 1).padStart(2, '0'), 'book id order at ' + i + ': ' + b.id);
        assert(b.no === i + 1, b.id + ' no');
        assert(b.level === 'D', b.id + ' level');
        assert(b.id === ('D' + String(b.no).padStart(2, '0')), b.id + ' no/id mismatch');
    });
});

test('every book has title, titleZh, emoji, wordCount and optional lexile', () => {
    RAZ_LEVELS[0].books.forEach(b => {
        assert(typeof b.title === 'string' && b.title.trim().length > 0, b.id + ' title');
        assert(typeof b.titleZh === 'string' && b.titleZh.trim().length > 0, b.id + ' titleZh');
        assert(typeof b.emoji === 'string' && b.emoji.length > 0, b.id + ' emoji');
        assert(typeof b.wordCount === 'number' && b.wordCount > 0, b.id + ' wordCount');
        assert(b.lexile == null || /^(约)?\d+L$/.test(b.lexile), b.id + ' lexile: ' + b.lexile);
    });
});

test('total counts: 693 lines, 1092 words, 593 phrases, 5072 wordCount', () => {
    const books = RAZ_LEVELS[0].books;
    const lines = books.reduce((s, b) => s + b.lines.length, 0);
    const words = books.reduce((s, b) => s + b.words.length, 0);
    const phrases = books.reduce((s, b) => s + b.phrases.length, 0);
    const wc = books.reduce((s, b) => s + b.wordCount, 0);
    assert(lines === 693, 'lines: ' + lines);
    assert(words === 1092, 'words: ' + words);
    assert(phrases === 593, 'phrases: ' + phrases);
    assert(wc === 5072, 'wordCount total: ' + wc);
});

test('every book has a reasonable amount of content', () => {
    RAZ_LEVELS[0].books.forEach(b => {
        assert(b.lines.length >= 4, b.id + ' lines: ' + b.lines.length);
        assert(b.words.length >= 7, b.id + ' words: ' + b.words.length);
        assert(b.phrases.length >= 3, b.id + ' phrases: ' + b.phrases.length);
    });
});

test('every line has non-empty en/zh, sentence-like English', () => {
    RAZ_LEVELS[0].books.forEach(b => {
        b.lines.forEach((l, i) => {
            assert(typeof l.en === 'string' && l.en.trim().length > 0, b.id + ' line ' + i + ' en');
            assert(typeof l.zh === 'string' && l.zh.trim().length > 0, b.id + ' line ' + i + ' zh');
            assert(/[.!?]["'”’]?$/.test(l.en.trim()), b.id + ' line ' + i + ' missing end punctuation: ' + l.en);
        });
    });
});

test('repeated refrains from the books are preserved', () => {
    const books = RAZ_LEVELS[0].books;
    const d07 = books.find(b => b.id === 'D07');
    assert(d07.lines[0].en === d07.lines[7].en, 'D07 opens and closes with the same line');
    const d12 = books.find(b => b.id === 'D12');
    const refrain = d12.lines.filter(l => l.en.includes('But winter is coming')).length;
    assert(refrain === 4, 'D12 keeps all 4 "But winter is coming" refrains: ' + refrain);
});

test('every word has en, pos, zh; notes are plain text', () => {
    const VALID_POS = new Set(['n.', 'v.', 'adj.', 'adv.', 'prep.', 'conj.', 'pron.', 'phr.', 'interj.']);
    RAZ_LEVELS[0].books.forEach(b => {
        b.words.forEach(w => {
            assert(typeof w.en === 'string' && w.en.trim().length > 0, b.id + ' word en: ' + JSON.stringify(w));
            assert(typeof w.zh === 'string' && w.zh.trim().length > 0, b.id + '/' + w.en + ' word zh');
            assert(VALID_POS.has(w.pos), b.id + '/' + w.en + ' bad pos: ' + w.pos);
            if (w.note != null) assert(typeof w.note === 'string' && w.note.trim().length > 0, b.id + '/' + w.en + ' empty note');
        });
    });
});

test('every word has an existing pronunciation file (audio field)', () => {
    const all = [];
    RAZ_LEVELS[0].books.forEach(b => {
        b.words.forEach(w => {
            assert(typeof w.audio === 'string' && /^audio\/(words|raz)\/[0-9a-f]{16}\.mp3$/.test(w.audio),
                b.id + '/' + w.en + ' bad audio path: ' + w.audio);
            const file = path.join(root, w.audio || '');
            assert(fs.existsSync(file), b.id + '/' + w.en + ' missing audio file: ' + w.audio);
            assert(fs.existsSync(file) && fs.statSync(file).size > 500, b.id + '/' + w.en + ' empty audio file');
            all.push(w.audio);
        });
    });
    assert(all.length === 1092, 'audio fields on all 1092 word entries');
    assert(new Set(all).size === 705, 'expected 705 unique audio files, got ' + new Set(all).size);
    const razor = all.filter(a => a.startsWith('audio/raz/')).length;
    assert(razor > 0 && razor < all.length, 'expected a mix of reused audio/words and new audio/raz clips');
});

test('every phrase has en, zh and a note', () => {
    RAZ_LEVELS[0].books.forEach(b => {
        b.phrases.forEach(p => {
            assert(typeof p.en === 'string' && p.en.trim().length > 0, b.id + ' phrase en');
            assert(typeof p.zh === 'string' && p.zh.trim().length > 0, b.id + '/' + p.en + ' phrase zh');
            assert(typeof p.note === 'string' && p.note.trim().length > 0, b.id + '/' + p.en + ' phrase note');
            assert(p.note.trim() !== p.zh.trim(), b.id + '/' + p.en + ' note repeats zh');
        });
    });
});

test('no replacement chars / placeholder markers in any text', () => {
    const dump = JSON.stringify(RAZ_LEVELS);
    assert(dump.indexOf('\ufffd') === -1, 'replacement character found');
    assert(!/TODO|TBD|待补|占位/.test(dump), 'placeholder marker found');
});

test('D03 Whale Watching uses the OCR-corrected text', () => {
    const d03 = RAZ_LEVELS[0].books.find(b => b.id === 'D03');
    const text = d03.lines.map(l => l.en).join(' ');
    assert(d03.title === 'Whale Watching', 'D03 title');
    assert((text.match(/No luck\./g) || []).length === 5, 'expected five "No luck." lines');
    assert(text.includes('I watch for whales in the waves. No luck.'), 'in the waves line');
    assert(text.includes('I watch for whales by the docks. No luck.'), 'by the docks line');
    assert(text.includes('I watched three whales follow the fish.'), 'watched line');
});

test('new D41–D92 content is present (spot checks)', () => {
    const books = RAZ_LEVELS[0].books;
    const d41 = books.find(b => b.id === 'D41');
    assert(d41 && d41.title === 'My New School' && d41.titleZh === '我的新学校', 'D41 title');
    assert(d41.lines.length === 9 && d41.lines[0].en === 'I go to a new school.', 'D41 first line');
    assert(d41.words[0].en === 'school' && !!d41.words[0].audio, 'D41 first word has audio');
    const d70 = books.find(b => b.id === 'D70');
    assert(d70 && d70.title === 'Senses' && d70.lines.length === 6, 'D70 Senses');
    const d92 = books[books.length - 1];
    assert(d92.id === 'D92' && d92.title === 'So Many Fish' && d92.titleZh === '好多鱼', 'D92 title');
    assert(d92.lines.length === 8 && d92.lines[7].en === 'There are so many fish in the sea!', 'D92 last line');
    assert(d92.words.length === 13 && d92.phrases.length === 7, 'D92 word/phrase count');
});

// ---------- UI module (pure parts) ----------
test('RazReading exposes data helpers and default state', () => {
    assert(RazReading && typeof RazReading === 'object', 'RazReading global');
    assert(RazReading.levels().length === 1, 'levels()');
    assert(RazReading.state.showZh === false, 'translations hidden by default');
    assert(RazReading.state.levelId === null && RazReading.state.bookId === null, 'starts on level view');
    assert(typeof RazReading.show === 'function' && typeof RazReading.render === 'function', 'methods exist');
    assert(typeof RazReading.playWord === 'function' && typeof RazReading.stopAudio === 'function', 'audio methods exist');
});

test('RazReading.level()/book() resolve by state', () => {
    RazReading.state.levelId = 'D';
    RazReading.state.bookId = 'D05';
    const lv = RazReading.level();
    const b = RazReading.book();
    assert(lv && lv.id === 'D', 'level resolved');
    assert(b && b.id === 'D05' && b.title === 'Where Animals Live', 'book resolved by id');
    RazReading.state.levelId = 'Z';
    assert(RazReading.level() === null, 'unknown level -> null');
    assert(RazReading.book() === null, 'unknown book -> null');
    RazReading.state.levelId = null;
    RazReading.state.bookId = null;
});

test('esc() escapes HTML special characters', () => {
    assert(RazReading.esc('<b>"x" & \'y\'</b>') === '&lt;b&gt;&quot;x&quot; &amp; &#39;y&#39;&lt;/b&gt;', RazReading.esc('<b>"x" & \'y\'</b>'));
    assert(RazReading.esc(null) === '', 'null -> empty');
    assert(RazReading.esc(undefined) === '', 'undefined -> empty');
});

test('every book can be selected by id and has unique title', () => {
    const books = RazReading.levels()[0].books;
    const titles = new Set(books.map(b => b.title));
    assert(titles.size === books.length, 'titles unique');
    books.forEach(b => {
        RazReading.state.levelId = 'D';
        RazReading.state.bookId = b.id;
        assert(RazReading.book() === b, 'book() resolves ' + b.id);
    });
    RazReading.state.levelId = null;
    RazReading.state.bookId = null;
});

console.log('\n===== summary =====');
if (failures) {
    console.error('failures:', failures);
    process.exit(1);
}
console.log('ALL RAZ LOGIC TESTS PASSED');
