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
const AA = RAZ_LEVELS[0];
const D = RAZ_LEVELS[1];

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
function allBooks() {
    return RAZ_LEVELS.reduce((out, lv) => out.concat(lv.books), []);
}

// ---------- data shape ----------
test('RAZ_LEVELS has aa (103 books) then D (92 books)', () => {
    assert(Array.isArray(RAZ_LEVELS), 'RAZ_LEVELS should be an array');
    assert(RAZ_LEVELS.length === 2, 'expected 2 levels, got ' + RAZ_LEVELS.length);
    assert(RAZ_LEVELS[0].id === 'aa' && RAZ_LEVELS[0].name === 'aa 级', 'level 0 is aa 级');
    assert(RAZ_LEVELS[0].books.length === 103, 'expected 103 aa books, got ' + RAZ_LEVELS[0].books.length);
    assert(RAZ_LEVELS[1].id === 'D' && RAZ_LEVELS[1].name === 'D 级', 'level 1 is D 级');
    assert(RAZ_LEVELS[1].books.length === 92, 'expected 92 D books, got ' + RAZ_LEVELS[1].books.length);
    assert(RAZ_LEVELS[0].intro === '每本都有原文、译文和重点词汇', 'aa intro');
    assert(RAZ_LEVELS[1].intro === '每本都有原文、译文、重点词汇和句型解析', 'D intro');
});

test('books are aa01..aa103 and D01..D92 in order', () => {
    [['aa', AA], ['D', D]].forEach(([id, lv]) => {
        lv.books.forEach((b, i) => {
            assert(b.id === id + String(i + 1).padStart(2, '0'), 'book id order at ' + i + ': ' + b.id);
            assert(b.no === i + 1, b.id + ' no');
            assert(b.level === id, b.id + ' level');
            assert(b.id === (id + String(b.no).padStart(2, '0')), b.id + ' no/id mismatch');
        });
    });
});

test('every book has title, titleZh, emoji, wordCount and optional lexile', () => {
    allBooks().forEach(b => {
        assert(typeof b.title === 'string' && b.title.trim().length > 0, b.id + ' title');
        assert(typeof b.titleZh === 'string' && b.titleZh.trim().length > 0, b.id + ' titleZh');
        assert(typeof b.emoji === 'string' && b.emoji.length > 0, b.id + ' emoji');
        assert(typeof b.wordCount === 'number' && b.wordCount > 0, b.id + ' wordCount');
        assert(b.lexile == null || /^(约)?\d+L$/.test(b.lexile), b.id + ' lexile: ' + b.lexile);
    });
});

test('total counts: 195 books, 1308 lines, 1782 words, 320 phrases, 6269 wordCount', () => {
    const books = allBooks();
    const lines = books.reduce((s, b) => s + b.lines.length, 0);
    const words = books.reduce((s, b) => s + b.words.length, 0);
    const phrases = books.reduce((s, b) => s + b.phrases.length, 0);
    const wc = books.reduce((s, b) => s + b.wordCount, 0);
    assert(books.length === 195, 'books: ' + books.length);
    assert(lines === 1308, 'lines: ' + lines);
    assert(words === 1782, 'words: ' + words);
    assert(phrases === 320, 'phrases: ' + phrases);
    assert(wc === 6269, 'wordCount total: ' + wc);
});

test('per-level counts: aa 615/690/0/1197, D 693/1092/320/5072', () => {
    [['aa', AA, 615, 690, 0, 1197], ['D', D, 693, 1092, 320, 5072]].forEach(([id, lv, l, w, p, c]) => {
        const lines = lv.books.reduce((s, b) => s + b.lines.length, 0);
        const words = lv.books.reduce((s, b) => s + b.words.length, 0);
        const phrases = lv.books.reduce((s, b) => s + b.phrases.length, 0);
        const wc = lv.books.reduce((s, b) => s + b.wordCount, 0);
        assert(lines === l, id + ' lines: ' + lines);
        assert(words === w, id + ' words: ' + words);
        assert(phrases === p, id + ' phrases: ' + phrases);
        assert(wc === c, id + ' wordCount: ' + wc);
    });
});

test('every book has a reasonable amount of content', () => {
    AA.books.forEach(b => {
        assert(b.lines.length >= 4, b.id + ' lines: ' + b.lines.length);
        assert(b.words.length >= 4, b.id + ' words: ' + b.words.length);
        assert(b.phrases.length === 0, b.id + ' aa phrases should be empty: ' + b.phrases.length);
    });
    D.books.forEach(b => {
        assert(b.lines.length >= 4, b.id + ' lines: ' + b.lines.length);
        assert(b.words.length >= 7, b.id + ' words: ' + b.words.length);
        assert(b.phrases.length >= 1 && b.phrases.length <= 4, b.id + ' phrases: ' + b.phrases.length);
    });
});

test('every line has non-empty en/zh, sentence-like English', () => {
    allBooks().forEach(b => {
        b.lines.forEach((l, i) => {
            assert(typeof l.en === 'string' && l.en.trim().length > 0, b.id + ' line ' + i + ' en');
            assert(typeof l.zh === 'string' && l.zh.trim().length > 0, b.id + ' line ' + i + ' zh');
            assert(/[.!?]["'”’]?$/.test(l.en.trim()), b.id + ' line ' + i + ' missing end punctuation: ' + l.en);
        });
    });
});

test('repeated refrains from the books are preserved', () => {
    const d07 = D.books.find(b => b.id === 'D07');
    assert(d07.lines[0].en === d07.lines[7].en, 'D07 opens and closes with the same line');
    const d12 = D.books.find(b => b.id === 'D12');
    const refrain = d12.lines.filter(l => l.en.includes('But winter is coming')).length;
    assert(refrain === 4, 'D12 keeps all 4 "But winter is coming" refrains: ' + refrain);
});

test('every word has en, pos, zh; notes are plain text', () => {
    const VALID_POS = new Set(['n.', 'v.', 'adj.', 'adv.', 'prep.', 'conj.', 'pron.', 'phr.', 'interj.', 'num.', 'det.']);
    allBooks().forEach(b => {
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
    allBooks().forEach(b => {
        b.words.forEach(w => {
            assert(typeof w.audio === 'string' && /^audio\/(words|raz)\/[0-9a-f]{16}\.mp3$/.test(w.audio),
                b.id + '/' + w.en + ' bad audio path: ' + w.audio);
            const file = path.join(root, w.audio || '');
            assert(fs.existsSync(file), b.id + '/' + w.en + ' missing audio file: ' + w.audio);
            assert(fs.existsSync(file) && fs.statSync(file).size > 500, b.id + '/' + w.en + ' empty audio file');
            all.push(w.audio);
        });
    });
    assert(all.length === 1782, 'audio fields on all 1782 word entries: ' + all.length);
    assert(new Set(all).size === 943, 'expected 943 unique audio files, got ' + new Set(all).size);
    const razor = all.filter(a => a.startsWith('audio/raz/')).length;
    assert(razor > 0 && razor < all.length, 'expected a mix of reused audio/words and new audio/raz clips');
    assert(new Set(all.filter(a => a.startsWith('audio/raz/'))).size === 532, 'expected 532 unique audio/raz clips');
});

test('every phrase has en, zh and a note', () => {
    allBooks().forEach(b => {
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
    const d03 = D.books.find(b => b.id === 'D03');
    const text = d03.lines.map(l => l.en).join(' ');
    assert(d03.title === 'Whale Watching', 'D03 title');
    assert((text.match(/No luck\./g) || []).length === 5, 'expected five "No luck." lines');
    assert(text.includes('I watch for whales in the waves. No luck.'), 'in the waves line');
    assert(text.includes('I watch for whales by the docks. No luck.'), 'by the docks line');
    assert(text.includes('I watched three whales follow the fish.'), 'watched line');
});

test('D41–D92 content is present (spot checks)', () => {
    const books = D.books;
    const d41 = books.find(b => b.id === 'D41');
    assert(d41 && d41.title === 'My New School' && d41.titleZh === '我的新学校', 'D41 title');
    assert(d41.lines.length === 9 && d41.lines[0].en === 'I go to a new school.', 'D41 first line');
    assert(d41.words[0].en === 'school' && !!d41.words[0].audio, 'D41 first word has audio');
    const d70 = books.find(b => b.id === 'D70');
    assert(d70 && d70.title === 'Senses' && d70.lines.length === 6, 'D70 Senses');
    const d92 = books[books.length - 1];
    assert(d92.id === 'D92' && d92.title === 'So Many Fish' && d92.titleZh === '好多鱼', 'D92 title');
    assert(d92.lines.length === 8 && d92.lines[7].en === 'There are so many fish in the sea!', 'D92 last line');
    assert(d92.words.length === 13 && d92.phrases.length === 4, 'D92 word/phrase count');
});

test('aa content is present (spot checks)', () => {
    const aa01 = AA.books[0];
    assert(aa01.id === 'aa01' && aa01.title === 'Farm Animals' && aa01.titleZh === '农场动物', 'aa01 title');
    assert(aa01.lines.length === 8 && aa01.lines[0].en === 'The cow.', 'aa01 first line');
    assert(aa01.words.length === 8 && aa01.words[0].en === 'cow', 'aa01 first word');
    assert(/^audio\/(words|raz)\//.test(aa01.words[0].audio), 'aa01 first word has audio');
    assert(aa01.phrases.length === 0, 'aa01 has no phrases');

    const aa38 = AA.books.find(b => b.id === 'aa38');
    assert(aa38 && aa38.title === 'Ten' && aa38.titleZh === '十' && aa38.lines.length === 4, 'aa38 Ten');
    assert(aa38.lines[0].en === 'Ten fingers.' && aa38.lines[3].en === 'Ten.', 'aa38 lines');

    const aa50 = AA.books.find(b => b.id === 'aa50');
    assert(aa50 && aa50.title === 'Too Many Sweets' && aa50.lines.length === 5, 'aa50 Too Many Sweets');
    assert(aa50.lines[4].en === 'Tummy ache!', 'aa50 last line');

    const aa103 = AA.books[AA.books.length - 1];
    assert(aa103.id === 'aa103' && aa103.title === 'Jobs' && aa103.titleZh === '各种职业', 'aa103 title');
    assert(aa103.lines.length === 7 && aa103.lines[0].en === 'Doctor.' && aa103.lines[6].en === 'Jobs.', 'aa103 lines');
    assert(aa103.words.length === 7 && aa103.phrases.length === 0, 'aa103 counts');

    const aa60 = AA.books.find(b => b.id === 'aa60');
    assert(aa60.emoji === '\u{1F992}', 'aa60 zoo emoji patched to giraffe');
    const aa55 = AA.books.find(b => b.id === 'aa55');
    assert(aa55.emoji === '\u{1F33B}', 'aa55 garden emoji patched to sunflower');
    assert(new Set(AA.books.map(b => b.emoji)).size === AA.books.length, 'aa emojis are unique');
});

test('aa level has no phrase section, D level keeps phrases', () => {
    assert(AA.books.every(b => Array.isArray(b.phrases) && b.phrases.length === 0), 'all aa books have empty phrases');
    assert(D.books.every(b => b.phrases.length >= 1 && b.phrases.length <= 4), 'all D books keep 1-4 curated phrases');
    assert(AA.books.reduce((s, b) => s + b.phrases.length, 0) === 0, 'aa phrase total is 0');
    assert(D.books.reduce((s, b) => s + b.phrases.length, 0) === 320, 'D phrase total 320');
    assert(!RAZ_LEVELS[0].intro.includes('句型'), 'aa intro does not mention phrase/sentence patterns');
});

// ---------- UI module (pure parts) ----------
test('RazReading exposes data helpers and default state', () => {
    assert(RazReading && typeof RazReading === 'object', 'RazReading global');
    assert(RazReading.levels().length === 2, 'levels()');
    assert(RazReading.state.showZh === false, 'translations hidden by default');
    assert(RazReading.state.levelId === null && RazReading.state.bookId === null, 'starts on level view');
    assert(typeof RazReading.show === 'function' && typeof RazReading.render === 'function', 'methods exist');
    assert(typeof RazReading.playWord === 'function' && typeof RazReading.stopAudio === 'function', 'audio methods exist');
});

test('RazReading.level()/book() resolve by state', () => {
    RazReading.state.levelId = 'aa';
    RazReading.state.bookId = 'aa01';
    assert(RazReading.level() && RazReading.level().id === 'aa', 'aa level resolved');
    assert(RazReading.book() && RazReading.book().id === 'aa01', 'aa01 resolved');
    RazReading.state.levelId = 'D';
    RazReading.state.bookId = 'D05';
    const lv = RazReading.level();
    const b = RazReading.book();
    assert(lv && lv.id === 'D', 'level resolved');
    assert(b && b.id === 'D05' && b.title === 'Where Animals Live', 'book resolved by id');
    RazReading.state.levelId = 'Z';
    assert(RazReading.level() === null, 'unknown level -> null');
    assert(RazReading.book() === null, 'unknown book -> null');
    RazReading.state.levelId = 'aa';
    RazReading.state.bookId = 'D05';
    assert(RazReading.book() === null, 'book id from another level -> null');
    RazReading.state.levelId = null;
    RazReading.state.bookId = null;
});

test('esc() escapes HTML special characters', () => {
    assert(RazReading.esc('<b>"x" & \'y\'</b>') === '&lt;b&gt;&quot;x&quot; &amp; &#39;y&#39;&lt;/b&gt;', RazReading.esc('<b>"x" & \'y\'</b>'));
    assert(RazReading.esc(null) === '', 'null -> empty');
    assert(RazReading.esc(undefined) === '', 'undefined -> empty');
});

test('renderLevels() lists both levels and both book counts', () => {
    const html = RazReading.renderLevels();
    assert((html.match(/class="raz-level-card"/g) || []).length === 2, 'two level cards');
    assert(html.includes('aa 级') && html.includes('D 级'), 'both level names');
    assert(html.includes('103 本绘本 · 615 句 · 约 1197 词'), 'aa level meta');
    assert(html.includes('92 本绘本 · 693 句 · 约 5072 词'), 'D level meta');
    assert(html.includes('目前收录 aa 级、D 级，共 195 本绘本'), 'footer note totals');
});

test('renderBooks() works for the aa level', () => {
    RazReading.state.levelId = 'aa';
    RazReading.state.bookId = null;
    const html = RazReading.renderBooks();
    assert((html.match(/data-raz="book"/g) || []).length === 103, '103 aa book cards');
    assert(html.includes('aa 级书单'), 'aa heading');
    assert(html.includes('Farm Animals') && html.includes('Jobs'), 'first & last aa titles');
    RazReading.state.levelId = null;
});

test('every book can be selected by id and has unique title', () => {
    RAZ_LEVELS.forEach(lv => {
        const titles = new Set(lv.books.map(b => b.title));
        assert(titles.size === lv.books.length, lv.id + ' titles unique');
        lv.books.forEach(b => {
            RazReading.state.levelId = lv.id;
            RazReading.state.bookId = b.id;
            assert(RazReading.book() === b, 'book() resolves ' + b.id);
        });
    });
    RazReading.state.levelId = null;
    RazReading.state.bookId = null;
});

test('renderBook(): aa has no phrase section, D still has one', () => {
    RazReading.state.levelId = 'aa';
    RazReading.state.bookId = 'aa01';
    let html = RazReading.renderBook();
    assert(html.includes('重点词汇'), 'aa book keeps the words section');
    assert(!html.includes('raz-phrase'), 'aa book has no phrase markup');
    assert(!html.includes('重点短语'), 'aa book has no phrase heading');
    RazReading.state.levelId = 'D';
    RazReading.state.bookId = 'D01';
    html = RazReading.renderBook();
    assert(html.includes('重点短语 · 句型'), 'D book keeps the phrase heading');
    assert(html.includes('raz-phrase'), 'D book keeps phrase markup');
    RazReading.state.levelId = null;
    RazReading.state.bookId = null;
});

console.log('\n===== summary =====');
if (failures) {
    console.error('failures:', failures);
    process.exit(1);
}
console.log('ALL RAZ LOGIC TESTS PASSED');
