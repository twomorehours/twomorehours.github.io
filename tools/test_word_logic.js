// Word game logic unit tests (Node, no browser needed).
// Run: /opt/homebrew/bin/node tools/test_word_logic.js
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.resolve(__dirname, '..');
const dataSrc = fs.readFileSync(path.join(root, 'js/games/word-data.js'), 'utf8');
const gameSrc = fs.readFileSync(path.join(root, 'js/games/word-game.js'), 'utf8');

const sandbox = { console };
vm.createContext(sandbox);
vm.runInContext(dataSrc + '\n;this.WORD_BOOKS = WORD_BOOKS;', sandbox);
const relationSrc = fs.readFileSync(path.join(root, 'js/games/word-relations.js'), 'utf8');

vm.runInContext(gameSrc + '\n;this.WordGame = WordGame;', sandbox);
vm.runInContext(relationSrc + '\n;this.WordRelations = WordRelations;', sandbox);
const WordGame = sandbox.WordGame;
const WORD_BOOKS = sandbox.WORD_BOOKS;
const WordRelations = sandbox.WordRelations;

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
test('word data loads and has 10 books', () => {
    assert(Array.isArray(WORD_BOOKS), 'WORD_BOOKS should be array');
    assert(WORD_BOOKS.length === 10, 'expected 10 books, got ' + WORD_BOOKS.length);
    const ids = WORD_BOOKS.map(b => b.id).join(',');
    assert(ids === '3a,3b,4a,4b,5a,5b,6a,6b,7a,7b', 'book ids order: ' + ids);
});

test('every book has grade/semester/title and non-empty units', () => {
    WORD_BOOKS.forEach(b => {
        assert(typeof b.grade === 'number', b.id + ' grade');
        assert(b.semester === '上' || b.semester === '下', b.id + ' semester');
        assert(b.title && b.title.length >= 4, b.id + ' title');
        assert(Array.isArray(b.units) && b.units.length > 0, b.id + ' units');
        b.units.forEach(u => {
            assert(u.id && u.label, b.id + ' unit id/label');
            assert(Array.isArray(u.words) && u.words.length > 0, b.id + '/' + u.label + ' words');
            u.words.forEach(w => {
                assert(Array.isArray(w) && (w.length === 2 || w.length === 3), 'word pair');
                assert(typeof w[0] === 'string' && w[0].trim().length > 0, 'en non-empty');
                assert(typeof w[1] === 'string' && w[1].trim().length > 0, 'zh non-empty');
                if (w.length === 3) assert(typeof w[2] === 'string', 'audio path string');
                assert(!/[\u0000-\u001f]/.test(w[0] + w[1]), 'no control chars: ' + JSON.stringify(w));
            });
        });
    });
});

test('total entry count is plausible (> 1000)', () => {
    let n = 0;
    WORD_BOOKS.forEach(b => b.units.forEach(u => { n += u.words.length; }));
    console.log('    total entries:', n);
    assert(n > 1000, 'expected >1000 entries, got ' + n);
});

test('every entry has a pre-generated audio clip on disk', () => {
    const missingAudio = [];
    const missingFile = [];
    const clips = new Set();
    WordGame.ensureIndex();
    WordGame.getAllEntries().forEach(w => {
        if (!w.audio) {
            missingAudio.push(w.en);
            return;
        }
        clips.add(w.audio);
        const p = path.join(root, w.audio);
        if (!fs.existsSync(p) || fs.statSync(p).size < 500) missingFile.push(w.audio);
    });
    assert(missingAudio.length === 0, 'entries without audio: ' + missingAudio.slice(0, 5).join(', '));
    assert(missingFile.length === 0, 'missing/too small audio files: ' + missingFile.slice(0, 5).join(', '));
    console.log('    audio clips:', clips.size);
});

// ---------- spelling mask algorithm ----------
test('big @30% -> b_g', () => {
    const mask = WordGame.buildSpellMask('big', 0.3).mask;
    assert(mask === 'b_g', 'got ' + mask);
});

test('big @60% -> b__', () => {
    const mask = WordGame.buildSpellMask('big', 0.6).mask;
    assert(mask === 'b__', 'got ' + mask);
});

test('ratio=1 hides the whole word (algorithm fallback)', () => {
    ['big', 'beautiful', 'sheep', 'I'].forEach(w => {
        const mask = WordGame.buildSpellMask(w, 1).mask;
        assert(mask === '_'.repeat(w.length), w + ' -> ' + mask);
    });
});

test('mask length always equals word length and keeps first letter visible', () => {
    let checked = 0;
    WordGame.ensureIndex();
    WordGame.getAllEntries().forEach(entry => {
        if (!entry.spellable) return;
        [0.3, 0.6].forEach(ratio => {
            const info = WordGame.buildSpellMask(entry.en, ratio);
            assert(info.mask.length === entry.en.length,
                entry.en + ' mask length ' + info.mask.length + ' != ' + entry.en.length + ' (' + info.mask + ')');
            const letters = info.mask.replace(/_/g, '');
            assert(letters.length > 0, entry.en + ' fully blank at ratio ' + ratio);
            assert(letters[0].toLowerCase() === entry.en[0].toLowerCase(),
                entry.en + ' first letter hidden at ' + ratio + ': ' + info.mask);
            assert(info.mask.indexOf('_') !== -1, entry.en + ' leaks full word at ratio ' + ratio + ': ' + info.mask);
            const hidden = info.mask.split('').filter(c => c === '_').length;
            assert(hidden === info.hiddenLetters, entry.en + ' hidden count mismatch');
            checked++;
        });
    });
    console.log('    checked masks:', checked);
});

test('mask never splits a multi-letter grapheme', () => {
    let checked = 0;
    WordGame.ensureIndex();
    WordGame.getAllEntries().forEach(entry => {
        if (!entry.spellable) return;
        const segments = WordGame.segmentWord(entry.en);
        [0.3, 0.6].forEach(ratio => {
            const mask = WordGame.buildSpellMask(entry.en, ratio).mask;
            if (entry.en.length === 1) return;
            if (segments.length === 1) {
                // 整个单词是一个拼读块时，为防泄露答案只保留首字母
                assert(mask === entry.en[0] + '_'.repeat(entry.en.length - 1),
                    entry.en + ' single-grapheme fallback: ' + mask);
                return;
            }
            let pos = 0;
            segments.forEach(seg => {
                const chunk = mask.slice(pos, pos + seg.text.length);
                const allVisible = chunk.toLowerCase() === seg.text.toLowerCase();
                const allHidden = /^_+$/.test(chunk);
                assert(allVisible || allHidden,
                    entry.en + ' split grapheme "' + seg.text + '" in mask ' + mask);
                pos += seg.text.length;
            });
            checked++;
        });
    });
    console.log('    checked segment masks:', checked);
});

test('single phonics block words are never leaked', () => {
    ['ear', 'air', 'our', 'art', 'arm', 'eat', 'out', 'or'].forEach(w => {
        [0.3, 0.6].forEach(r => {
            const info = WordGame.buildSpellMask(w, r);
            assert(info.mask !== w, w + ' leaked at ' + r + ': ' + info.mask);
            assert(info.mask.indexOf('_') !== -1, w + ' has no blank at ' + r + ': ' + info.mask);
            assert(info.mask.length === w.length, w + ' mask length ' + info.mask);
        });
    });
});

test('30% hides roughly 1/3 of letters for long words', () => {
    ['happy', 'beautiful', 'birthday', 'sheep', 'orange', 'picnic'].forEach(w => {
        const info = WordGame.buildSpellMask(w, 0.3);
        assert(info.hiddenLetters >= 1, w + ' hides nothing');
        assert(info.hiddenLetters <= Math.round(w.length * 0.3) + 1, w + ' hides too many: ' + info.mask);
    });
});

test('60% hides more than 30% for multi-grapheme words', () => {
    ['beautiful', 'birthday', 'elephant', 'dictionary'].forEach(w => {
        const a = WordGame.buildSpellMask(w, 0.3).hiddenLetters;
        const b = WordGame.buildSpellMask(w, 0.6).hiddenLetters;
        assert(b > a, w + ' 60% should hide more: ' + a + ' vs ' + b);
    });
});

// ---------- questions / options ----------
test('choice questions have 4 unique options including the answer', () => {
    WordGame.ensureIndex();
    const book = WordGame.getBook(3, '上');
    const pool = WordGame.getScopeWords(book, 'all');
    for (let i = 0; i < 50; i++) {
        const qs = WordGame.buildQuestions(pool, WordGame.MODE_CHOICE, 'mid');
        assert(qs.length === 10, 'expected 10 questions, got ' + qs.length);
        qs.forEach(q => {
            assert(q.options.length === 4, 'expected 4 options, got ' + q.options.length + ' for ' + q.entry.en);
            assert(new Set(q.options).size === 4, 'duplicate options for ' + q.entry.en + ': ' + q.options.join('|'));
            assert(q.options.indexOf(q.entry.zh) !== -1, 'correct answer missing for ' + q.entry.en);
        });
    }
});

test('choice questions do not repeat the same word in a round', () => {
    WordGame.ensureIndex();
    const book = WordGame.getBook(5, '下');
    const pool = WordGame.getScopeWords(book, 'all');
    for (let i = 0; i < 20; i++) {
        const qs = WordGame.buildQuestions(pool, WordGame.MODE_CHOICE, 'mid');
        const ens = qs.map(q => q.entry.en.toLowerCase());
        assert(new Set(ens).size === ens.length, 'duplicate words in round: ' + ens.join(','));
    }
});

test('no duplicate prompts inside a round (same spelling word twice)', () => {
    WordGame.ensureIndex();
    [['4a', 'all'], ['4b', 'all']].forEach(([bid]) => {
        const book = WordGame.books.find(b => b.id === bid);
        const pool = WordGame.getScopeWords(book, 'all');
        for (let i = 0; i < 200; i++) {
            const qs = WordGame.buildQuestions(pool, WordGame.MODE_CHOICE, 'mid');
            const ens = qs.map(q => q.entry.en.toLowerCase());
            assert(new Set(ens).size === ens.length, bid + ' duplicate prompts: ' + ens.join(','));
        }
    });
});

test('completion questions: spellable words with a valid mask', () => {
    WordGame.ensureIndex();
    const book = WordGame.getBook(6, '下');
    const pool = WordGame.getScopeWords(book, 'all');
    [['low', 0.3], ['mid', 0.6]].forEach(([diff, ratio]) => {
        for (let i = 0; i < 30; i++) {
            const qs = WordGame.buildQuestions(pool, WordGame.MODE_COMPLETION, diff);
            assert(qs.length === 10, diff + ': expected 10 questions');
            qs.forEach(q => {
                assert(/^[A-Za-z]+$/.test(q.entry.en), 'non-spellable word in completion: ' + q.entry.en);
                assert(q.maskInfo && q.maskInfo.mask.length === q.entry.en.length,
                    'bad mask for ' + q.entry.en);
                assert(q.maskInfo.mask.indexOf('_') !== -1, 'completion mask has no blank: ' + q.maskInfo.mask);
                assert(q.maskInfo.ratio === ratio, 'wrong ratio for ' + diff);
                assert(q.options === undefined, 'completion question must not have options');
            });
        }
    });
});

test('dictation questions: spellable words without mask hints', () => {
    WordGame.ensureIndex();
    const book = WordGame.getBook(4, '上');
    const pool = WordGame.getScopeWords(book, 'all');
    for (let i = 0; i < 30; i++) {
        const qs = WordGame.buildQuestions(pool, WordGame.MODE_DICTATION, 'mid');
        assert(qs.length === 10, 'expected 10 questions');
        qs.forEach(q => {
            assert(/^[A-Za-z]+$/.test(q.entry.en), 'non-spellable word in dictation: ' + q.entry.en);
            assert(q.letterCount === q.entry.en.length, 'letterCount mismatch for ' + q.entry.en);
            assert(q.maskInfo === undefined, 'dictation question must not carry a mask');
        });
    }
});

test('all three modes exclude phrases from spelling modes', () => {
    WordGame.ensureIndex();
    const book = WordGame.getBook(3, '上');
    const pool = WordGame.getScopeWords(book, 'all');
    [WordGame.MODE_COMPLETION, WordGame.MODE_DICTATION].forEach(mode => {
        const qs = WordGame.buildQuestions(pool, mode, 'mid');
        qs.forEach(q => assert(!q.entry.phrase, 'phrase in spelling mode: ' + q.entry.en));
    });
});

test('spellable pool of every unit is non-empty', () => {
    WordGame.ensureIndex();
    WordGame.books.forEach(b => b.units.forEach(u => {
        const pool = u.words.filter(w => w.spellable);
        assert(pool.length > 0, b.id + ' / ' + u.label + ' has no spellable words');
    }));
});

test('synonym / antonym data refers only to vocabulary words', () => {
    const missing = WordRelations.missingWords();
    assert(missing.length === 0, 'missing relation words: ' + missing.join(', '));
    const stats = WordRelations.stats();
    assert(stats.synonyms === 19, 'expected 19 synonym groups, got ' + stats.synonyms);
    assert(stats.antonyms === 31, 'expected 31 antonym pairs, got ' + stats.antonyms);
    assert(stats.words === 92, 'expected 92 related words, got ' + stats.words);
    // 家庭/性别角色是相关词而不是反义词，不应出现在反义词数据里
    const antonymText = WordRelations.data.antonyms.map(g => g.words.join('|')).join(';');
    ['boy|girl', 'brother|sister', 'dad|mum', 'father|mother'].forEach(pair => {
        assert(antonymText.indexOf(pair) === -1, pair + ' should not be treated as antonyms');
    });
    ['synonyms', 'antonyms'].forEach(kind => {
        WordRelations.data[kind].forEach(group => {
            assert(Array.isArray(group.words) && group.words.length >= 2, 'relation needs >=2 words: ' + JSON.stringify(group));
        });
    });
});

test('grade/semester book lookup', () => {
    [3, 4, 5, 6, 7].forEach(g => ['上', '下'].forEach(s => {
        const b = WordGame.getBook(g, s);
        assert(b && b.grade === g && b.semester === s, 'missing book ' + g + s);
    }));
});

test('normalizeAnswer is case/space tolerant', () => {
    assert(WordGame.normalizeAnswer('  Big ') === 'big');
    assert(WordGame.normalizeAnswer('HAPPY') === 'happy');
    assert(WordGame.normalizeAnswer('Let’s') === "let's");
});

console.log('');
if (failures) {
    console.error(failures + ' test(s) failed');
    process.exit(1);
} else {
    console.log('All word-game logic tests passed.');
}
