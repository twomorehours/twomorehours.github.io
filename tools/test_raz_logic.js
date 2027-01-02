// RAZ reading data & UI logic unit tests (Node, no browser needed).
// Run: /opt/homebrew/bin/node tools/test_raz_logic.js
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.resolve(__dirname, '..');
const dataDir = path.join(root, 'js/games/raz-data');
const indexSrc = fs.readFileSync(path.join(dataDir, 'index.js'), 'utf8');
const uiSrc = fs.readFileSync(path.join(root, 'js/games/raz-reading.js'), 'utf8');

const sandbox = { console };
vm.createContext(sandbox);
vm.runInContext(indexSrc + '\n;this.RAZ_LEVELS = RAZ_LEVELS;', sandbox);
vm.runInContext(uiSrc + '\n;this.RazReading = RazReading;', sandbox);

const RAZ_LEVELS = sandbox.RAZ_LEVELS;
const RazReading = sandbox.RazReading;

// Verify metadata index works BEFORE any level file is loaded
const indexSizeBytes = fs.statSync(path.join(dataDir, 'index.js')).size;
if (indexSizeBytes >= 5 * 1024) {
    throw new Error('raz-data/index.js should stay tiny (<5KB), got ' + indexSizeBytes + ' bytes');
}
const preLoadHtml = RazReading.renderLevels();
RAZ_LEVELS.forEach(lv => {
    if (lv.loaded !== false || lv.books.length !== 0) {
        throw new Error('level should start unloaded: ' + lv.id);
    }
    const cleanRel = lv.file.split('?')[0];
    if (!fs.existsSync(path.join(root, cleanRel))) {
        throw new Error('missing level data file: ' + cleanRel);
    }
    if (!preLoadHtml.includes(`${lv.bookCount} 本`)) {
        throw new Error('pre-load renderLevels missing bookCount for ' + lv.id);
    }
    vm.runInContext(fs.readFileSync(path.join(root, cleanRel), 'utf8'), sandbox);
    if (lv.loaded !== true) {
        throw new Error('level failed to register: ' + lv.id);
    }
});
const byId = id => RAZ_LEVELS.find(lv => lv.id === id);
const AA = byId('aa');
const A = byId('A');
const B = byId('B');
const C = byId('C');
const D = byId('D');
const E = byId('E');
const F = byId('F');
const G = byId('G');
const H = byId('H');
const I = byId('I');
const J = byId('J');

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
test('RAZ_LEVELS has aa (100), A (99), B (99), C (102), D (90), E (82), F (81), G (82), H (71), I (71), J (76) in order', () => {
    assert(Array.isArray(RAZ_LEVELS), 'RAZ_LEVELS should be an array');
    assert(RAZ_LEVELS.length === 11, 'expected 11 levels, got ' + RAZ_LEVELS.length);
    const expect = [['aa', 'aa 级', 100], ['A', 'A 级', 99], ['B', 'B 级', 99], ['C', 'C 级', 102], ['D', 'D 级', 90], ['E', 'E 级', 82], ['F', 'F 级', 81], ['G', 'G 级', 82], ['H', 'H 级', 71], ['I', 'I 级', 71], ['J', 'J 级', 76]];
    expect.forEach(([id, name, count], i) => {
        assert(RAZ_LEVELS[i].id === id && RAZ_LEVELS[i].name === name, 'level ' + i + ' is ' + name);
        assert(RAZ_LEVELS[i].books.length === count, 'expected ' + count + ' ' + id + ' books, got ' + RAZ_LEVELS[i].books.length);
        assert(RAZ_LEVELS[i].intro, id + ' intro');
    });
    ['aa', 'A', 'B', 'C'].forEach((id, i) => assert(RAZ_LEVELS[i].intro === '每本都有原文、译文和重点词汇', id + ' intro'));
    ['D', 'E', 'F', 'G', 'H', 'I', 'J'].forEach(id => assert(byId(id).intro === '每本都有原文、译文、重点词汇和句型解析', id + ' intro'));
});

test('books are aa01..aa100, A01..A99, B01..B99, C01..C102, D01..D90, E01..E82, F01..F81, G01..G82, H01..H71, I01..I71 and J01..J76 in order', () => {
    [['aa', AA], ['A', A], ['B', B], ['C', C], ['D', D], ['E', E], ['F', F], ['G', G], ['H', H], ['I', I], ['J', J]].forEach(([id, lv]) => {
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

test('total counts: 953 books, 9096 lines, 10435 words, 2210 phrases, 128771 wordCount', () => {
    const books = allBooks();
    const lines = books.reduce((s, b) => s + b.lines.length, 0);
    const words = books.reduce((s, b) => s + b.words.length, 0);
    const phrases = books.reduce((s, b) => s + b.phrases.length, 0);
    const wc = books.reduce((s, b) => s + b.wordCount, 0);
    assert(books.length === 953, 'books: ' + books.length);
    assert(lines === 9096, 'lines: ' + lines);
    assert(words === 10435, 'words: ' + words);
    assert(phrases === 2210, 'phrases: ' + phrases);
    assert(wc === 128771, 'wordCount total: ' + wc);
});

test('per-level counts: aa 802/710/0/1823, A 797/948/0/3131, B 800/973/0/3978, C 817/1014/0/5609, D 810/1223/358/7064, E 789/984/328/8278, F 777/972/324/11329, G 802/990/328/14547, H 858/852/284/19116, I 878/876/284/23572, J 966/893/304/30324', () => {
    [['aa', AA, 802, 710, 0, 1823], ['A', A, 797, 948, 0, 3131], ['B', B, 800, 973, 0, 3978], ['C', C, 817, 1014, 0, 5609], ['D', D, 810, 1223, 358, 7064], ['E', E, 789, 984, 328, 8278], ['F', F, 777, 972, 324, 11329], ['G', G, 802, 990, 328, 14547], ['H', H, 858, 852, 284, 19116], ['I', I, 878, 876, 284, 23572], ['J', J, 966, 893, 304, 30324]].forEach(([id, lv, l, w, p, c]) => {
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
    [AA, A, B, C].forEach(lv => {
        lv.books.forEach(b => {
            assert(b.lines.length >= 4, b.id + ' lines: ' + b.lines.length);
            assert(b.words.length >= 4, b.id + ' words: ' + b.words.length);
            assert(b.phrases.length === 0, b.id + ' ' + lv.id + ' phrases should be empty: ' + b.phrases.length);
        });
    });
    A.books.forEach(b => {
        assert(b.words.length >= 6 && b.words.length <= 10, b.id + ' A words: ' + b.words.length);
    });
    B.books.forEach(b => {
        assert(b.words.length >= 6 && b.words.length <= 10, b.id + ' B words: ' + b.words.length);
    });
    C.books.forEach(b => {
        assert(b.words.length >= 6 && b.words.length <= 10, b.id + ' C words: ' + b.words.length);
    });
    AA.books.forEach(b => {
        assert(b.words.length >= 4 && b.words.length <= 8, b.id + ' aa words: ' + b.words.length);
    });
    D.books.forEach(b => {
        assert(b.lines.length >= 8, b.id + ' lines: ' + b.lines.length);
        assert(b.words.length >= 7 && b.words.length <= 14, b.id + ' words: ' + b.words.length);
        assert(b.phrases.length >= 2 && b.phrases.length <= 4, b.id + ' phrases: ' + b.phrases.length);
    });
    [E, F, G, H, I, J].forEach(lv => {
        lv.books.forEach(b => {
            assert(b.lines.length >= 4, b.id + ' lines: ' + b.lines.length);
            assert(b.words.length >= 6 && b.words.length <= 14, b.id + ' words: ' + b.words.length);
            assert(b.phrases.length >= 2 && b.phrases.length <= 4, b.id + ' phrases: ' + b.phrases.length);
        });
    });
});

test('every line has non-empty en/zh, sentence-like English (H/I/J keep printed lines without .!?)', () => {
    // H/I/J scanned books have some lines that do not end in .!? — map labels, list titles,
    // cross-page continuation lines, etc. They are kept as printed (no artificial punctuation).
    const NO_END_PUNCT = new Set(['H21', 'H22', 'I08', 'I63', 'J05', 'J11', 'J14', 'J25', 'J32', 'J33', 'J52', 'J63', 'J64', 'J65']);
    let exempt = 0;
    allBooks().forEach(b => {
        b.lines.forEach((l, i) => {
            assert(typeof l.en === 'string' && l.en.trim().length > 0, b.id + ' line ' + i + ' en');
            assert(typeof l.zh === 'string' && l.zh.trim().length > 0, b.id + ' line ' + i + ' zh');
            const endsOk = /[.!?]["'”’]?$/.test(l.en.trim());
            if (NO_END_PUNCT.has(b.id)) { if (!endsOk) exempt++; }
            else assert(endsOk, b.id + ' line ' + i + ' missing end punctuation: ' + l.en);
        });
    });
    assert(exempt === 21, 'expected 21 printed H/I/J lines without end punctuation, got ' + exempt);
});

test('repeated refrains from the books are preserved', () => {
    const d25 = D.books.find(b => b.id === 'D25');
    const refrain = d25.lines.filter(l => l.en.includes('But winter is coming')).length;
    assert(refrain === 4, 'D25 keeps all 4 "But winter is coming" refrains: ' + refrain);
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
    assert(all.length === 10435, 'audio fields on all 10435 word entries: ' + all.length);
    assert(new Set(all).size === 4141, 'expected 4141 unique audio files, got ' + new Set(all).size);
    const razor = all.filter(a => a.startsWith('audio/raz/')).length;
    assert(razor > 0 && razor < all.length, 'expected a mix of reused audio/words and new audio/raz clips');
    assert(new Set(all.filter(a => a.startsWith('audio/raz/'))).size === 3336, 'expected 3336 unique audio/raz clips');
    assert(new Set(all.filter(a => a.startsWith('audio/words/'))).size === 805, 'expected 805 unique reused audio/words clips');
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

test('every reading line has an existing whole-line pronunciation file (audio field)', () => {
    const all = [];
    allBooks().forEach(b => {
        b.lines.forEach((l, i) => {
            assert(typeof l.audio === 'string' && /^audio\/raz-lines\/[0-9a-f]{16}\.mp3$/.test(l.audio),
                b.id + ' line ' + i + ' bad audio path: ' + l.audio);
            const file = path.join(root, l.audio || '');
            assert(fs.existsSync(file), b.id + ' line ' + i + ' missing audio file: ' + l.audio);
            assert(fs.existsSync(file) && fs.statSync(file).size > 500, b.id + ' line ' + i + ' empty audio file');
            all.push(l.audio);
        });
    });
    assert(all.length === 9096, 'line audio fields on all 9096 entries: ' + all.length);
    assert(new Set(all).size === 8911, 'expected 8911 unique line audio files, got ' + new Set(all).size);
});

test('every book title has an existing pronunciation file (titleAudio field)', () => {
    const all = [];
    allBooks().forEach(b => {
        assert(typeof b.titleAudio === 'string' && /^audio\/raz-titles\/[0-9a-f]{16}\.mp3$/.test(b.titleAudio),
            b.id + ' bad titleAudio path: ' + b.titleAudio);
        const file = path.join(root, b.titleAudio || '');
        assert(fs.existsSync(file), b.id + ' missing title audio file: ' + b.titleAudio);
        assert(fs.statSync(file).size > 500, b.id + ' empty title audio file');
        all.push(b.titleAudio);
    });
    assert(all.length === 953, 'title audio fields on all 953 books: ' + all.length);
    assert(new Set(all).size === 943, 'expected 943 unique title audio files, got ' + new Set(all).size);
});

test('US audio: all 953 aa–J books carry audioUs / titleAudioUs', () => {
    const man = JSON.parse(fs.readFileSync(path.join(root, 'tools/audio/raz-us-manifest.json'), 'utf8'));
    const expectedIds = allBooks().map(b => b.id).sort();
    assert(Array.isArray(man.books) && man.books.length === 953 && JSON.stringify([...man.books].sort()) === JSON.stringify(expectedIds),
        'us manifest books = all 953 aa–J books');
    assert(man.audio && Object.keys(man.audio).length === 13988, 'us manifest has 13988 unique audio entries, got ' + Object.keys(man.audio).length);
    let fields = 0;
    const allUs = new Set();
    allBooks().forEach(b => {
        [b.titleAudioUs, ...b.lines.map(l => l.audioUs), ...b.words.map(w => w.audioUs)].forEach(v => { if (v) { fields++; allUs.add(v); } });
        assert(b.titleAudioUs && /^audio\/raz-us\/[0-9a-f]{16}\.mp3$/.test(b.titleAudioUs), b.id + ' titleAudioUs');
        assert(b.lines.every(l => l.audioUs && /^audio\/raz-us\/[0-9a-f]{16}\.mp3$/.test(l.audioUs)), b.id + ' all lines have US audio');
        assert(b.words.every(w => w.audioUs && /^audio\/raz-us\/[0-9a-f]{16}\.mp3$/.test(w.audioUs)), b.id + ' all words have US audio');
    });
    assert(fields === 20484, 'expected 20484 US audio fields (953 titles + 9096 lines + 10435 words): ' + fields);
    assert(allUs.size === 13988, 'expected 13988 unique US audio files: ' + allUs.size);
    assert([...allUs].every(p => fs.existsSync(path.join(root, p)) && fs.statSync(path.join(root, p)).size > 500),
        'all referenced US audio files exist and are non-empty');
    const d01 = D.books.find(b => b.id === 'D01');
    assert(d01.titleAudioUs !== d01.titleAudio, 'title US and UK clips differ');
    assert(man.audio[d01.lines[0].en] === d01.lines[0].audioUs, 'manifest maps D01 first line text to its US clip');
    [AA.books[0], A.books[0], B.books[0], C.books[0], E.books[0], F.books[0], G.books[0], H.books[0], I.books[0], J.books[0]].forEach(b => {
        assert(b.lines[0].audioUs && b.lines[0].audioUs !== b.lines[0].audio, b.id + ' first line has a distinct US clip');
    });
});

test('no replacement chars / placeholder markers in any text', () => {
    const dump = JSON.stringify(RAZ_LEVELS);
    assert(dump.indexOf('\ufffd') === -1, 'replacement character found');
    assert(!/TODO|TBD|待补|占位/.test(dump), 'placeholder marker found');
});

test('D80 Whale Watching keeps the full PDF text', () => {
    const d80 = D.books.find(b => b.id === 'D80');
    const text = d80.lines.map(l => l.en).join(' ');
    assert(d80.title === 'Whale Watching' && d80.titleZh === '寻找鲸鱼', 'D80 title');
    assert(d80.lines.length === 8, 'D80 line count: ' + d80.lines.length);
    assert((text.match(/No luck\./g) || []).length === 5, 'expected five "No luck." lines');
    assert(text.includes('I watch for whales in the waves. No luck.'), 'in the waves line');
    assert(text.includes('I watch for whales by the docks. No luck.'), 'by the docks line');
    assert(text.includes('I watch three whales follow the fish.'), 'watched line');
    assert(d80.lines[7].en === 'I watch three whales follow the fish. To spot whales, first spot their dinner!', 'last line');
});

test('D content is present (spot checks)', () => {
    const d01 = D.books[0];
    assert(d01.id === 'D01' && d01.title === 'A Day for Dad' && d01.titleZh === '爸爸的一天', 'D01 title');
    assert(d01.lines.length === 8 && d01.lines[0].en.includes('Father'), 'D01 first line');
    assert(d01.lines[7].en === 'Dad and I take naps on Father’s Day.', 'D01 last line');
    assert(d01.words.length === 11 && d01.words[0].en.includes('Father') && !!d01.words[0].audio, 'D01 words');
    assert(d01.phrases.length === 4, 'D01 phrases');

    const d67 = D.books.find(b => b.id === 'D67');
    assert(d67 && d67.title === 'Tadpole Teasing' && d67.emoji === '\u{1F41F}', 'D67 title/emoji');

    const d90 = D.books[D.books.length - 1];
    assert(d90.id === 'D90' && d90.title === 'Workers' && d90.titleZh === '工作者们', 'D90 title');
    assert(d90.lines.length === 8 && d90.lines[7].en === 'What kinds of workers do you know? What kinds of work do they do?', 'D90 lines');
    assert(d90.words.length === 14 && d90.phrases.length === 4, 'D90 word/phrase count');
});

test('H / I / J content is present (spot checks)', () => {
    const h01 = H.books[0];
    assert(h01.id === 'H01' && h01.title === 'A Desert Counting Book' && h01.titleZh === '沙漠数数书', 'H01 title');
    assert(h01.lines.length === 10 && h01.lines[0].en.startsWith('This is Bailey.') && h01.lines[9].en === 'These are the desert things that Bailey loves. How many things does Bailey love?', 'H01 lines');
    assert(h01.words.length === 12 && h01.phrases.length === 4, 'H01 counts');
    assert(h01.emoji === '\u{1F335}', 'H01 emoji');

    const h71 = H.books[H.books.length - 1];
    assert(h71.id === 'H71' && h71.title === 'Yellowstone A Place of Wild Wonders' && h71.lines.length === 12, 'H71 title');

    const i01 = I.books[0];
    assert(i01.id === 'I01' && i01.title === 'A Broken Leg for Bonk' && i01.lines.length === 14, 'I01 basics');
    assert(i01.words.length === 13 && i01.phrases.length === 4, 'I01 counts');
    const i71 = I.books[I.books.length - 1];
    assert(i71.id === 'I71' && i71.title === 'Winter Vacation' && i71.lines.length === 10, 'I71 title');

    const j01 = J.books[0];
    assert(j01.id === 'J01' && j01.title === 'A Rainbow of Food' && j01.lines.length === 13, 'J01 basics');
    assert(j01.words.length === 12 && j01.phrases.length === 4, 'J01 counts');
    const j76 = J.books[J.books.length - 1];
    assert(j76.id === 'J76' && j76.title === 'Wonders of Nature' && j76.lines.length === 12, 'J76 title');

    const h35 = H.books.find(b => b.id === 'H35');
    assert(h35.lines.length === 13, 'H35 pure-image page H35 p11 removed -> 13 lines');
    [H, I, J].forEach(lv => assert(new Set(lv.books.map(b => b.emoji)).size === lv.books.length, lv.id + ' emojis unique'));
});

test('aa content is present (spot checks)', () => {
    const aa01 = AA.books[0];
    assert(aa01.id === 'aa01' && aa01.title === 'Farm Animals' && aa01.titleZh === '农场动物', 'aa01 title');
    assert(aa01.lines.length === 8 && aa01.lines[0].en === 'The dog.' && aa01.lines[7].en === 'The animals.', 'aa01 lines');
    assert(aa01.words.length === 8 && aa01.words[0].en === 'dog', 'aa01 first word');
    assert(/^audio\/(words|raz)\//.test(aa01.words[0].audio), 'aa01 first word has audio');
    assert(aa01.phrases.length === 0, 'aa01 has no phrases');

    const aa38 = AA.books.find(b => b.id === 'aa38');
    assert(aa38 && aa38.title === 'Ten' && aa38.titleZh === '十' && aa38.lines.length === 8, 'aa38 Ten');
    assert(aa38.lines[0].en === 'Ten apples.' && aa38.lines[7].en === 'Ten lemons.', 'aa38 lines');

    const aa50 = AA.books.find(b => b.id === 'aa50');
    assert(aa50 && aa50.title === 'Too Many Sweets' && aa50.lines.length === 8, 'aa50 Too Many Sweets');
    assert(aa50.lines[7].en === 'My belly.', 'aa50 last line');

    const aa100 = AA.books[AA.books.length - 1];
    assert(aa100.id === 'aa100' && aa100.title === 'These Are Opposites' && aa100.titleZh === '这些是相反的事物', 'aa100 title');
    assert(aa100.lines.length === 8 && aa100.lines[0].en === 'This is big.' && aa100.lines[7].en === 'This is round.', 'aa100 lines');
    assert(aa100.words.length === 8 && aa100.phrases.length === 0, 'aa100 counts');

    const aa52 = AA.books.find(b => b.id === 'aa52');
    assert(aa52 && aa52.title === "Valentine's Day Gifts", 'aa52 straight-apostrophe title');

    const aa60 = AA.books.find(b => b.id === 'aa60');
    assert(aa60.emoji === '\u{1F992}', 'aa60 zoo emoji patched to giraffe');
    const aa55 = AA.books.find(b => b.id === 'aa55');
    assert(aa55.emoji === '\u{1F33B}', 'aa55 garden emoji patched to sunflower');
    assert(new Set(AA.books.map(b => b.emoji)).size === AA.books.length, 'aa emojis are unique');
});

test('A, B and C content is present (spot checks)', () => {
    const a01 = A.books[0];
    assert(a01.id === 'A01' && a01.title === 'Pond Animals' && a01.titleZh === '池塘动物', 'A01 title');
    assert(a01.lines.length === 8 && a01.lines[0].en === 'I see eight bugs.' && a01.lines[7].en === 'I see one pond.', 'A01 lines');
    assert(a01.words.length === 10 && a01.words[0].en === 'see', 'A01 words');
    assert(a01.phrases.length === 0, 'A01 has no phrases');
    assert(a01.emoji === '\u{1F9A2}', 'A01 emoji');

    const a99 = A.books[A.books.length - 1];
    assert(a99.id === 'A99' && a99.title === 'This Lizard' && a99.titleZh === '这只蜥蜴', 'A99 title');
    assert(a99.lines.length === 8 && a99.lines[0].en === 'This lizard is big.', 'A99 lines');
    assert(a99.words.length === 9 && a99.words[0].en === 'lizard', 'A99 words');

    const b01 = B.books[0];
    assert(b01.id === 'B01' && b01.title === 'Taking Care of Chase' && b01.titleZh === '照顾蔡斯', 'B01 title');
    assert(b01.lines.length === 8 && b01.lines[0].en === 'I feed my new dog.' && b01.lines[7].en === 'My new dog loves me!', 'B01 lines');
    assert(b01.words.length === 9 && b01.words[0].en === 'feed' && !!b01.words[0].audio, 'B01 words');

    const b99 = B.books[B.books.length - 1];
    assert(b99.id === 'B99' && b99.title === 'This Turtle' && b99.titleZh === '这只乌龟', 'B99 title');
    assert(b99.lines.length === 8 && b99.lines[0].en === 'This turtle is big.' && b99.lines[7].en === 'This turtle is funny looking.', 'B99 lines');
    assert(b99.words.length === 10 && b99.phrases.length === 0, 'B99 counts');

    const c01 = C.books[0];
    assert(c01.id === 'C01' && c01.title === 'What Is at the Zoo?' && c01.titleZh === '动物园里有什么？', 'C01 title');
    assert(c01.lines.length === 8 && c01.lines[0].en === 'Are there bears at the zoo? Yes, there are.' && c01.lines[7].en === 'Are there dinosaurs at the zoo? No, there are not.', 'C01 lines');
    assert(c01.words.length === 10 && c01.words[0].en === 'zoo', 'C01 words');
    assert(c01.phrases.length === 0, 'C01 has no phrases');

    const c102 = C.books[C.books.length - 1];
    assert(c102.id === 'C102' && c102.title === 'My Tree House' && c102.titleZh === '我的树屋', 'C102 title');
    assert(c102.lines.length === 8 && c102.lines[7].en === 'My tree house has a silly slide.', 'C102 lines');
    assert(c102.words.length === 10, 'C102 words');

    assert(new Set(A.books.map(b => b.emoji)).size === A.books.length, 'A emojis are unique');
    assert(new Set(B.books.map(b => b.emoji)).size === B.books.length, 'B emojis are unique');
    assert(new Set(C.books.map(b => b.emoji)).size === C.books.length, 'C emojis are unique');
    assert(new Set(D.books.map(b => b.emoji)).size === D.books.length, 'D emojis are unique');
    const a60 = A.books.find(b => b.id === 'A60');
    assert(a60.emoji === '\u{1F3CB}\u{FE0F}', 'A60 gym emoji');
    const b86 = B.books.find(b => b.id === 'B86');
    assert(b86.emoji === '\u{1F43B}', 'B86 bear emoji');
});

test('D / E / F / G / H / I / J have curated phrase sections; aa / A / B / C levels have none', () => {
    [AA, A, B, C].forEach(lv => {
        assert(lv.books.every(b => Array.isArray(b.phrases) && b.phrases.length === 0), 'all ' + lv.id + ' books have empty phrases');
        assert(lv.books.reduce((s, b) => s + b.phrases.length, 0) === 0, lv.id + ' phrase total is 0');
        assert(!lv.intro.includes('句型'), lv.id + ' intro does not mention phrase/sentence patterns');
    });
    [['D', D, 358], ['E', E, 328], ['F', F, 324], ['G', G, 328], ['H', H, 284], ['I', I, 284], ['J', J, 304]].forEach(([id, lv, total]) => {
        assert(lv.books.every(b => b.phrases.length >= 2 && b.phrases.length <= 4), 'all ' + id + ' books keep 2-4 curated phrases');
        assert(lv.books.reduce((s, b) => s + b.phrases.length, 0) === total, id + ' phrase total ' + total);
    });
});

// ---------- UI module (pure parts) ----------
test('RazReading exposes data helpers and default state', () => {
    assert(RazReading && typeof RazReading === 'object', 'RazReading global');
    assert(RazReading.levels().length === 11, 'levels()');
    assert(RazReading.state.showZh === false, 'translations hidden by default');
    assert(RazReading.state.levelId === null && RazReading.state.bookId === null, 'starts on level view');
    assert(typeof RazReading.show === 'function' && typeof RazReading.render === 'function', 'methods exist');
    assert(typeof RazReading.playWord === 'function' && typeof RazReading.stopAudio === 'function', 'audio methods exist');
    assert(typeof RazReading.playLine === 'function' && typeof RazReading.markLinePlaying === 'function', 'line-audio methods exist');
    assert(RazReading.state.playingLine === -1, 'no line playing by default');
    assert(typeof RazReading.playTitle === 'function' && typeof RazReading.markTitlePlaying === 'function', 'title-audio methods exist');
    assert(RazReading.state.playingTitle === null, 'no title playing by default');
    assert(RazReading.state.readingAll === false && RazReading.state.readAllBookId === null, 'read-all is idle by default');
    ['startReadAll', 'toggleReadAll', 'leaveReadAll', 'syncReadAllUi', 'readAllPlayTitle', 'readAllPlayLine',
        'readAllSpeakLine', 'readAllAfterLine', 'readAllOnAudioEnded', 'readAllScrollTo', 'ensureLineAudioEl']
        .forEach(fn => assert(typeof RazReading[fn] === 'function', 'read-all helper ' + fn));
    assert(RazReading.HOLD_MS === 500, 'long-press threshold is 500ms');
    assert(typeof RazReading.onPointerDown === 'function' && typeof RazReading.onPointerUp === 'function' &&
        typeof RazReading.fireHold === 'function' && typeof RazReading.cancelHold === 'function' &&
        typeof RazReading.clearUkTag === 'function', 'US/UK long-press helpers exist');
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
    assert(b && b.id === 'D05' && b.title === 'Animal Horns', 'book resolved by id');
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

test('renderLevels() lists all eleven levels and their book counts', () => {
    const html = RazReading.renderLevels();
    const plain = html.replace(/<[^>]+>/g, '');
    assert((html.match(/class="raz-level-card"/g) || []).length === 11, 'eleven level cards');
    ['aa 级', 'A 级', 'B 级', 'C 级', 'D 级', 'E 级', 'F 级', 'G 级', 'H 级', 'I 级', 'J 级'].forEach(n => assert(html.includes(n), 'level name ' + n));
    assert(plain.includes('100 本 · 802 行 · 1823 词'), 'aa level meta');
    assert(plain.includes('99 本 · 797 行 · 3131 词'), 'A level meta');
    assert(plain.includes('99 本 · 800 行 · 3978 词'), 'B level meta');
    assert(plain.includes('102 本 · 817 行 · 5609 词'), 'C level meta');
    assert(plain.includes('90 本 · 810 行 · 7064 词'), 'D level meta');
    assert(plain.includes('82 本 · 789 行 · 8278 词'), 'E level meta');
    assert(plain.includes('81 本 · 777 行 · 11329 词'), 'F level meta');
    assert(plain.includes('82 本 · 802 行 · 14547 词'), 'G level meta');
    assert(plain.includes('71 本 · 858 行 · 19116 词'), 'H level meta');
    assert(plain.includes('71 本 · 878 行 · 23572 词'), 'I level meta');
    assert(plain.includes('76 本 · 966 行 · 30324 词'), 'J level meta');
    assert(html.includes('目前收录 aa 级、A 级、B 级、C 级、D 级、E 级、F 级、G 级、H 级、I 级、J 级，共 953 本绘本'), 'footer note totals');
    assert((html.match(/class="raz-level-tag"/g) || []).length === 7, 'D–J cards show the phrase tag (7 cards)');
    assert(html.includes('raz-level-tip') && html.includes('D–J 级：另有重点短语 · 句型'), 'one legend line explains the phrase levels');
    assert(!html.includes('raz-level-desc'), 'verbose per-card intro is no longer rendered');
});

test('renderBooks() works for the aa / A / B / C levels', () => {
    [['aa', 100, 'Farm Animals', 'These Are Opposites'], ['A', 99, 'Pond Animals', 'This Lizard'], ['B', 99, 'Taking Care of Chase', 'This Turtle'], ['C', 102, 'What Is at the Zoo?', 'My Tree House'], ['E', 82, 'A Day of Firsts', 'Winter Sports'], ['F', 81, 'A Clown Face', 'Who Needs Rain'], ['G', 82, 'A President&#39;s Day', 'Wiggly Worms'], ['H', 71, 'A Desert Counting Book', 'Yellowstone A Place of Wild Wonders'], ['I', 71, 'A Broken Leg for Bonk', 'Winter Vacation'], ['J', 76, 'A Rainbow of Food', 'Wonders of Nature']].forEach(([id, count, first, last]) => {
        RazReading.state.levelId = id;
        RazReading.state.bookId = null;
        const html = RazReading.renderBooks();
        assert((html.match(/data-raz="book"/g) || []).length === count, count + ' ' + id + ' book cards');
        assert(html.includes(id + ' 级书单'), id + ' heading');
        assert(html.includes(first) && html.includes(last), 'first & last ' + id + ' titles');
        assert(html.includes(count + ' 本'), id + ' list count');
    });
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

test('renderBook(): aa / A / B / C have no phrase section; D / E / F / G / H / I / J have one', () => {
    [['aa', 'aa01'], ['A', 'A01'], ['B', 'B01'], ['C', 'C01']].forEach(([id, bookId]) => {
        RazReading.state.levelId = id;
        RazReading.state.bookId = bookId;
        const html2 = RazReading.renderBook();
        assert(html2.includes('重点词汇'), id + ' book keeps the words section');
        assert(!html2.includes('raz-phrase'), id + ' book has no phrase markup');
        assert(!html2.includes('重点短语'), id + ' book has no phrase heading');
    });
    [['D', 'D01'], ['E', 'E01'], ['F', 'F01'], ['G', 'G01'], ['H', 'H01'], ['I', 'I01'], ['J', 'J01']].forEach(([id, bookId]) => {
        RazReading.state.levelId = id;
        RazReading.state.bookId = bookId;
        html = RazReading.renderBook();
        assert(html.includes('重点短语 · 句型'), id + ' book keeps the phrase heading');
        assert(html.includes('raz-phrase'), id + ' book keeps phrase markup');
    });
    RazReading.state.levelId = null;
    RazReading.state.bookId = null;
});

test('fuzzyMatch(): case-insensitive substring, subsequence and Chinese', () => {
    assert(RazReading.fuzzyMatch('turtle', 'This Turtle'), 'case-insensitive substring');
    assert(RazReading.fuzzyMatch('TURT', 'This Turtle'), 'upper-case query');
    assert(RazReading.fuzzyMatch('treehouse', 'My Tree House'), 'space-ignoring substring');
    assert(RazReading.fuzzyMatch('ttl', 'Turtle'), 'subsequence ttl -> Turtle');
    assert(RazReading.fuzzyMatch('树屋', '我的树屋'), 'Chinese substring');
    assert(!RazReading.fuzzyMatch('zzzz', 'This Turtle'), 'no match');
    assert(RazReading.fuzzyMatch('', 'anything'), 'empty query matches all');
});

test('bookMatches(): matches title / titleZh / id', () => {
    const c01 = C.books[0];
    assert(RazReading.bookMatches(c01, 'zoo'), 'matches title');
    assert(RazReading.bookMatches(c01, '动物园'), 'matches titleZh');
    assert(RazReading.bookMatches(c01, 'C01'), 'matches id');
    assert(!RazReading.bookMatches(c01, 'qqqq'), 'nonsense does not match');
    assert(C.books.filter(b => RazReading.bookMatches(b, '树')).length === 2, 'C 树 -> 2 books');
    assert(B.books.filter(b => RazReading.bookMatches(b, 'turtle')).length === 1, 'B turtle -> 1 book');
});

test('renderBooks(): search box + random pick button are present', () => {
    RazReading.state.levelId = 'C';
    RazReading.state.bookId = null;
    RazReading.state.query = '';
    RazReading.state.pickedId = null;
    const html3 = RazReading.renderBooks();
    assert(html3.includes('id="razSearchInput"'), 'search input');
    assert(html3.includes('data-raz="random"'), 'random button');
    assert(html3.includes('随机选一本'), 'random button text');
    assert(html3.includes('id="razSearchEmpty"'), 'search empty state');
    assert(html3.includes('data-raz="clear-search"'), 'clear search button');
    RazReading.state.query = 'zoo';
    const html4 = RazReading.renderBooks();
    assert(html4.includes('value="zoo"'), 'query is kept in input value');
    RazReading.state.query = '';
    RazReading.state.levelId = null;
});

test('renderBooks()/renderBook(): every title has a pronunciation button', () => {
    RazReading.state.levelId = 'C';
    RazReading.state.bookId = null;
    const html = RazReading.renderBooks();
    assert((html.match(/data-raz="play-title"/g) || []).length === 102, 'one title play button per C book card');
    assert(html.includes('data-book="C01" data-title="What Is at the Zoo?"'), 'C01 title play metadata');
    assert(!/class="raz-book-card[^"]*"[^>]*type="button"/.test(html), 'book card is no longer a native button');
    assert(html.includes('role="button" tabindex="0" data-raz="book"'), 'book card keeps button semantics');
    RazReading.state.bookId = 'C01';
    const bhtml = RazReading.renderBook();
    assert((bhtml.match(/data-raz="play-title"/g) || []).length === 1, 'reader has exactly one title play button');
    assert(bhtml.includes('data-book="C01" data-title="What Is at the Zoo?"'), 'reader title play targets C01');
    assert(bhtml.includes('class="raz-book-title">What Is at the Zoo?</h1>'), 'h1 title text intact');
    RazReading.state.levelId = null;
    RazReading.state.bookId = null;
});

test('renderBooks()/renderBook(): every book has exactly one 读全本 button', () => {
    RAZ_LEVELS.forEach(lv => {
        RazReading.state.levelId = lv.id;
        RazReading.state.bookId = null;
        RazReading.state.query = '';
        RazReading.state.pickedId = null;
        const html = RazReading.renderBooks();
        const n = (html.match(/data-raz="read-all"/g) || []).length;
        assert(n === lv.books.length, lv.id + ' list: one 读全本 button per book, got ' + n);
        lv.books.forEach(b => {
            assert(html.includes(`data-raz="read-all" data-book="${b.id}" data-title="${RazReading.esc(b.title)}"`),
                lv.id + ' ' + b.id + ' has its 读全本 button');
        });
        assert(html.includes('aria-label="读全本：'), lv.id + ' read-all buttons have an aria-label');
        assert(!/class="[^"]*raz-us-btn[^"]*"[^>]*data-raz="read-all"/.test(html), lv.id + ' read-all buttons are not US/UK hold buttons');
        assert(!/data-raz="read-all"[^>]*class="[^"]*raz-us-btn/.test(html), lv.id + ' read-all buttons have no raz-us-btn class');
        lv.books.forEach(b => {
            RazReading.state.bookId = b.id;
            const bhtml = RazReading.renderBook();
            const bn = (bhtml.match(/data-raz="read-all"/g) || []).length;
            assert(bn === 1, lv.id + ' ' + b.id + ' reader has exactly one 读全本 button, got ' + bn);
            assert(bhtml.includes(`data-raz="read-all" data-book="${b.id}" data-title="${RazReading.esc(b.title)}"`),
                lv.id + ' ' + b.id + ' reader 读全本 targets the book');
        });
    });
    RazReading.state.levelId = null;
    RazReading.state.bookId = null;
});

test('index.js metadata matches loaded per-level counts and stays tiny', () => {
    assert(indexSizeBytes < 5 * 1024, 'index.js bytes: ' + indexSizeBytes);
    RAZ_LEVELS.forEach(lv => {
        assert(lv.loaded === true, lv.id + ' loaded');
        assert(lv.bookCount === lv.books.length, lv.id + ' bookCount mismatch');
        assert(lv.lineCount === lv.books.reduce((s, b) => s + b.lines.length, 0), lv.id + ' lineCount mismatch');
        assert(lv.wordCount === lv.books.reduce((s, b) => s + b.wordCount, 0), lv.id + ' wordCount mismatch');
        assert(lv.hasPhrases === lv.books.some(b => b.phrases.length > 0), lv.id + ' hasPhrases mismatch');
    });
});

test('prefetchAudioUrls(): whole-book audio list, US first then UK, deduped', () => {
    RazReading.state.levelId = 'D';
    RazReading.state.bookId = 'D01';
    const b = RazReading.book();
    const urls = RazReading.prefetchAudioUrls(b);
    const us = [b.titleAudioUs, ...b.lines.map(l => l.audioUs), ...b.words.map(w => w.audioUs)].filter(Boolean);
    const uk = [b.titleAudio, ...b.lines.map(l => l.audio), ...b.words.map(w => w.audio)].filter(Boolean);
    const want = [...new Set([...us, ...uk])];
    assert(JSON.stringify(urls) === JSON.stringify(want), 'US clips first, then UK clips, deduped');
    assert(urls.every(u => /^audio\//.test(u)), 'book audio keeps relative URLs');
    assert(typeof RazReading.prefetchBookAudio === 'function' && typeof RazReading.cancelPrefetch === 'function', 'prefetch helpers exist');
    assert(typeof RazReading.prefetchedAudioSrc === 'function', 'prefetch lookup exists');
    assert(typeof RazReading.syncPrefetchUi === 'function', 'prefetch progress UI sync exists');
    assert(RazReading.prefetchedAudioSrc('audio/raz-us/0123456789abcdef.mp3') === 'audio/raz-us/0123456789abcdef.mp3', 'no prefetched blob -> falls back to original src');
    RazReading.state.levelId = null;
    RazReading.state.bookId = null;
});

console.log('\n===== summary =====');
if (failures) {
    console.error('failures:', failures);
    process.exit(1);
}
console.log('ALL RAZ LOGIC TESTS PASSED');
