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
const byId = id => RAZ_LEVELS.find(lv => lv.id === id);
const AA = byId('aa');
const A = byId('A');
const B = byId('B');
const C = byId('C');
const D = byId('D');
const E = byId('E');
const F = byId('F');
const G = byId('G');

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
test('RAZ_LEVELS has aa (100), A (99), B (99), C (102), D (90), E (82), F (81), G (82) in order', () => {
    assert(Array.isArray(RAZ_LEVELS), 'RAZ_LEVELS should be an array');
    assert(RAZ_LEVELS.length === 8, 'expected 8 levels, got ' + RAZ_LEVELS.length);
    const expect = [['aa', 'aa 级', 100], ['A', 'A 级', 99], ['B', 'B 级', 99], ['C', 'C 级', 102], ['D', 'D 级', 90], ['E', 'E 级', 82], ['F', 'F 级', 81], ['G', 'G 级', 82]];
    expect.forEach(([id, name, count], i) => {
        assert(RAZ_LEVELS[i].id === id && RAZ_LEVELS[i].name === name, 'level ' + i + ' is ' + name);
        assert(RAZ_LEVELS[i].books.length === count, 'expected ' + count + ' ' + id + ' books, got ' + RAZ_LEVELS[i].books.length);
        assert(RAZ_LEVELS[i].intro, id + ' intro');
    });
    ['aa', 'A', 'B', 'C'].forEach((id, i) => assert(RAZ_LEVELS[i].intro === '每本都有原文、译文和重点词汇', id + ' intro'));
    ['D', 'E', 'F', 'G'].forEach(id => assert(byId(id).intro === '每本都有原文、译文、重点词汇和句型解析', id + ' intro'));
});

test('books are aa01..aa100, A01..A99, B01..B99, C01..C102, D01..D90, E01..E82, F01..F81 and G01..G82 in order', () => {
    [['aa', AA], ['A', A], ['B', B], ['C', C], ['D', D], ['E', E], ['F', F], ['G', G]].forEach(([id, lv]) => {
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

test('total counts: 735 books, 6394 lines, 7814 words, 1338 phrases, 55759 wordCount', () => {
    const books = allBooks();
    const lines = books.reduce((s, b) => s + b.lines.length, 0);
    const words = books.reduce((s, b) => s + b.words.length, 0);
    const phrases = books.reduce((s, b) => s + b.phrases.length, 0);
    const wc = books.reduce((s, b) => s + b.wordCount, 0);
    assert(books.length === 735, 'books: ' + books.length);
    assert(lines === 6394, 'lines: ' + lines);
    assert(words === 7814, 'words: ' + words);
    assert(phrases === 1338, 'phrases: ' + phrases);
    assert(wc === 55759, 'wordCount total: ' + wc);
});

test('per-level counts: aa 802/710/0/1823, A 797/948/0/3131, B 800/973/0/3978, C 817/1014/0/5609, D 810/1223/358/7064, E 789/984/328/8278, F 777/972/324/11329, G 802/990/328/14547', () => {
    [['aa', AA, 802, 710, 0, 1823], ['A', A, 797, 948, 0, 3131], ['B', B, 800, 973, 0, 3978], ['C', C, 817, 1014, 0, 5609], ['D', D, 810, 1223, 358, 7064], ['E', E, 789, 984, 328, 8278], ['F', F, 777, 972, 324, 11329], ['G', G, 802, 990, 328, 14547]].forEach(([id, lv, l, w, p, c]) => {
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
    [E, F, G].forEach(lv => {
        lv.books.forEach(b => {
            assert(b.lines.length >= 4, b.id + ' lines: ' + b.lines.length);
            assert(b.words.length >= 6 && b.words.length <= 14, b.id + ' words: ' + b.words.length);
            assert(b.phrases.length >= 2 && b.phrases.length <= 4, b.id + ' phrases: ' + b.phrases.length);
        });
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
    assert(all.length === 7814, 'audio fields on all 7814 word entries: ' + all.length);
    assert(new Set(all).size === 3131, 'expected 3131 unique audio files, got ' + new Set(all).size);
    const razor = all.filter(a => a.startsWith('audio/raz/')).length;
    assert(razor > 0 && razor < all.length, 'expected a mix of reused audio/words and new audio/raz clips');
    assert(new Set(all.filter(a => a.startsWith('audio/raz/'))).size === 2409, 'expected 2409 unique audio/raz clips');
    assert(new Set(all.filter(a => a.startsWith('audio/words/'))).size === 722, 'expected 722 unique reused audio/words clips');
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
    assert(all.length === 6394, 'line audio fields on all 6394 entries: ' + all.length);
    assert(new Set(all).size === 6227, 'expected 6227 unique line audio files, got ' + new Set(all).size);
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
    assert(all.length === 735, 'title audio fields on all 735 books: ' + all.length);
    assert(new Set(all).size === 734, 'expected 734 unique title audio files, got ' + new Set(all).size);
});

test('US audio: all 735 aa–G books carry audioUs / titleAudioUs', () => {
    const man = JSON.parse(fs.readFileSync(path.join(root, 'tools/audio/raz-us-manifest.json'), 'utf8'));
    const expectedIds = allBooks().map(b => b.id).sort();
    assert(Array.isArray(man.books) && man.books.length === 735 && JSON.stringify([...man.books].sort()) === JSON.stringify(expectedIds),
        'us manifest books = all 735 aa–G books');
    assert(man.audio && Object.keys(man.audio).length === 10091, 'us manifest has 10091 unique audio entries, got ' + Object.keys(man.audio).length);
    let fields = 0;
    const allUs = new Set();
    allBooks().forEach(b => {
        [b.titleAudioUs, ...b.lines.map(l => l.audioUs), ...b.words.map(w => w.audioUs)].forEach(v => { if (v) { fields++; allUs.add(v); } });
        assert(b.titleAudioUs && /^audio\/raz-us\/[0-9a-f]{16}\.mp3$/.test(b.titleAudioUs), b.id + ' titleAudioUs');
        assert(b.lines.every(l => l.audioUs && /^audio\/raz-us\/[0-9a-f]{16}\.mp3$/.test(l.audioUs)), b.id + ' all lines have US audio');
        assert(b.words.every(w => w.audioUs && /^audio\/raz-us\/[0-9a-f]{16}\.mp3$/.test(w.audioUs)), b.id + ' all words have US audio');
    });
    assert(fields === 14943, 'expected 14943 US audio fields (735 titles + 6394 lines + 7814 words): ' + fields);
    assert(allUs.size === 10091, 'expected 10091 unique US audio files: ' + allUs.size);
    assert([...allUs].every(p => fs.existsSync(path.join(root, p)) && fs.statSync(path.join(root, p)).size > 500),
        'all referenced US audio files exist and are non-empty');
    const d01 = D.books.find(b => b.id === 'D01');
    assert(d01.titleAudioUs !== d01.titleAudio, 'title US and UK clips differ');
    assert(man.audio[d01.lines[0].en] === d01.lines[0].audioUs, 'manifest maps D01 first line text to its US clip');
    [AA.books[0], A.books[0], B.books[0], C.books[0], E.books[0], F.books[0], G.books[0]].forEach(b => {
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

test('D / E / F / G have curated phrase sections; aa / A / B / C levels have none', () => {
    [AA, A, B, C].forEach(lv => {
        assert(lv.books.every(b => Array.isArray(b.phrases) && b.phrases.length === 0), 'all ' + lv.id + ' books have empty phrases');
        assert(lv.books.reduce((s, b) => s + b.phrases.length, 0) === 0, lv.id + ' phrase total is 0');
        assert(!lv.intro.includes('句型'), lv.id + ' intro does not mention phrase/sentence patterns');
    });
    [['D', D, 358], ['E', E, 328], ['F', F, 324], ['G', G, 328]].forEach(([id, lv, total]) => {
        assert(lv.books.every(b => b.phrases.length >= 2 && b.phrases.length <= 4), 'all ' + id + ' books keep 2-4 curated phrases');
        assert(lv.books.reduce((s, b) => s + b.phrases.length, 0) === total, id + ' phrase total ' + total);
    });
});

// ---------- UI module (pure parts) ----------
test('RazReading exposes data helpers and default state', () => {
    assert(RazReading && typeof RazReading === 'object', 'RazReading global');
    assert(RazReading.levels().length === 8, 'levels()');
    assert(RazReading.state.showZh === false, 'translations hidden by default');
    assert(RazReading.state.levelId === null && RazReading.state.bookId === null, 'starts on level view');
    assert(typeof RazReading.show === 'function' && typeof RazReading.render === 'function', 'methods exist');
    assert(typeof RazReading.playWord === 'function' && typeof RazReading.stopAudio === 'function', 'audio methods exist');
    assert(typeof RazReading.playLine === 'function' && typeof RazReading.markLinePlaying === 'function', 'line-audio methods exist');
    assert(RazReading.state.playingLine === -1, 'no line playing by default');
    assert(typeof RazReading.playTitle === 'function' && typeof RazReading.markTitlePlaying === 'function', 'title-audio methods exist');
    assert(RazReading.state.playingTitle === null, 'no title playing by default');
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

test('renderLevels() lists all eight levels and their book counts', () => {
    const html = RazReading.renderLevels();
    assert((html.match(/class="raz-level-card"/g) || []).length === 8, 'eight level cards');
    ['aa 级', 'A 级', 'B 级', 'C 级', 'D 级', 'E 级', 'F 级', 'G 级'].forEach(n => assert(html.includes(n), 'level name ' + n));
    assert(html.includes('100 本绘本 · 802 行 · 约 1823 词'), 'aa level meta');
    assert(html.includes('99 本绘本 · 797 行 · 约 3131 词'), 'A level meta');
    assert(html.includes('99 本绘本 · 800 行 · 约 3978 词'), 'B level meta');
    assert(html.includes('102 本绘本 · 817 行 · 约 5609 词'), 'C level meta');
    assert(html.includes('90 本绘本 · 810 行 · 约 7064 词'), 'D level meta');
    assert(html.includes('82 本绘本 · 789 行 · 约 8278 词'), 'E level meta');
    assert(html.includes('81 本绘本 · 777 行 · 约 11329 词'), 'F level meta');
    assert(html.includes('82 本绘本 · 802 行 · 约 14547 词'), 'G level meta');
    assert(html.includes('目前收录 aa 级、A 级、B 级、C 级、D 级、E 级、F 级、G 级，共 735 本绘本'), 'footer note totals');
});

test('renderBooks() works for the aa / A / B / C levels', () => {
    [['aa', 100, 'Farm Animals', 'These Are Opposites'], ['A', 99, 'Pond Animals', 'This Lizard'], ['B', 99, 'Taking Care of Chase', 'This Turtle'], ['C', 102, 'What Is at the Zoo?', 'My Tree House'], ['E', 82, 'A Day of Firsts', 'Winter Sports'], ['F', 81, 'A Clown Face', 'Who Needs Rain'], ['G', 82, 'A President&#39;s Day', 'Wiggly Worms']].forEach(([id, count, first, last]) => {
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

test('renderBook(): aa / A / B / C have no phrase section; D / E / F / G have one', () => {
    [['aa', 'aa01'], ['A', 'A01'], ['B', 'B01'], ['C', 'C01']].forEach(([id, bookId]) => {
        RazReading.state.levelId = id;
        RazReading.state.bookId = bookId;
        const html2 = RazReading.renderBook();
        assert(html2.includes('重点词汇'), id + ' book keeps the words section');
        assert(!html2.includes('raz-phrase'), id + ' book has no phrase markup');
        assert(!html2.includes('重点短语'), id + ' book has no phrase heading');
    });
    [['D', 'D01'], ['E', 'E01'], ['F', 'F01'], ['G', 'G01']].forEach(([id, bookId]) => {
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

console.log('\n===== summary =====');
if (failures) {
    console.error('failures:', failures);
    process.exit(1);
}
console.log('ALL RAZ LOGIC TESTS PASSED');
