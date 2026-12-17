// 背单词游戏模块（沪教版英语 三至六年级 + 七上/七下）
const WordGame = {
    // ==================== 常量 ====================
    QUESTIONS_PER_ROUND: 10,
    MODE_CHOICE: 'choice',
    MODE_COMPLETION: 'completion',
    MODE_DICTATION: 'dictation',
    // 答对后自动进入下一题的停顿（毫秒）；答错则停在原题等用户看讲解
    AUTO_ADVANCE_MS: 1000,
    // 单词补全填满所有空后，稍等片刻自动判题
    AUTO_SUBMIT_MS: 180,
    DIFFICULTY_RATIOS: { low: 0.3, mid: 0.6 },
    DIFFICULTY_LABELS: {
        low: { name: '30% 挖空', desc: '挖掉少量字母，重点练字母组合' },
        mid: { name: '60% 挖空', desc: '挖掉大部分字母，挑战完整拼写' }
    },

    // 自然拼读中不可拆开的常见字母组合（按长度从长到短匹配）
    GRAPHEMES: {
        4: ['ough', 'augh', 'eigh'],
        3: ['igh', 'dge', 'tch', 'scr', 'spr', 'str', 'spl', 'squ', 'shr', 'thr', 'sch', 'air', 'ear', 'eer', 'oor', 'our', 'ure'],
        2: ['sh', 'ch', 'th', 'ph', 'wh', 'ck', 'ng', 'qu', 'kn', 'wr', 'mb', 'gh',
            'ss', 'll', 'ff', 'zz', 'tt', 'pp', 'dd', 'gg', 'bb', 'nn', 'rr', 'mm', 'cc',
            'ai', 'ay', 'ea', 'ee', 'ei', 'ey', 'ie', 'oa', 'oe', 'oi', 'oo', 'ou',
            'ow', 'oy', 'ue', 'ui', 'au', 'aw', 'ew', 'eu', 'ar', 'er', 'ir', 'or', 'ur']
    },
    VOWEL_TEAMS: new Set([
        'igh', 'ough', 'augh', 'eigh', 'air', 'ear', 'eer', 'oor', 'our', 'ure',
        'ai', 'ay', 'ea', 'ee', 'ei', 'ey', 'ie', 'oa', 'oe', 'oi', 'oo', 'ou',
        'ow', 'oy', 'ue', 'ui', 'au', 'aw', 'ew', 'eu', 'ar', 'er', 'ir', 'or', 'ur'
    ]),

    // ==================== 状态 ====================
    books: null,
    setup: null,
    state: null,
    keyboardBound: false,
    listState: null,
    _listSearchBound: false,
    _listEntries: [],
    _advanceTimer: null,
    _autoSubmitTimer: null,
    _autoPlayTimer: null,
    _slotInputs: [],

    // ==================== 数据准备 ====================
    ensureIndex() {
        if (this.books) return;
        if (typeof WORD_BOOKS === 'undefined') {
            this.books = [];
            return;
        }
        this.books = WORD_BOOKS.map(raw => ({
            id: raw.id,
            grade: raw.grade,
            semester: raw.semester,
            title: raw.title,
            units: (raw.units || []).map(u => ({
                id: u.id,
                label: u.label,
                appendix: !!u.appendix,
                title: u.title || u.label,
                words: (u.words || []).map(([en, zh, audio]) => {
                    const spellable = /^[A-Za-z]{2,}$/.test(en);
                    return {
                        en,
                        zh,
                        audio: audio || '',
                        bookId: raw.id,
                        unitId: u.id,
                        unitLabel: u.label,
                        phrase: !spellable,
                        spellable
                    };
                })
            }))
        })).filter(b => b.units.length);
    },

    getBook(grade, semester) {
        this.ensureIndex();
        return this.books.find(b => b.grade === grade && b.semester === semester) || this.books[0];
    },

    getGrades() {
        this.ensureIndex();
        return [...new Set(this.books.map(b => b.grade))].sort((a, b) => a - b);
    },

    getSemesters() {
        return ['上', '下'];
    },

    getScopeWords(book, scopeId) {
        if (!book) return [];
        const units = scopeId === 'all' ? book.units : book.units.filter(u => u.id === scopeId);
        const out = [];
        units.forEach(u => u.words.forEach(w => out.push(w)));
        return out;
    },

    getAllEntries() {
        this.ensureIndex();
        if (!this._allEntries) {
            this._allEntries = [];
            this.books.forEach(b => b.units.forEach(u => u.words.forEach(w => this._allEntries.push(w))));
        }
        return this._allEntries;
    },

    shuffle(arr) {
        const a = arr.slice();
        for (let i = a.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [a[i], a[j]] = [a[j], a[i]];
        }
        return a;
    },

    // ==================== 自然拼读挖空算法 ====================
    // 把单词切成“视觉/拼读块”：sh、ch、ee、igh、ar 等不会被拆开
    segmentWord(word) {
        const lower = word.toLowerCase();
        const segments = [];
        let i = 0;
        while (i < lower.length) {
            let matched = '';
            for (let len = 4; len >= 2; len--) {
                if (i + len > lower.length) continue;
                const chunk = lower.slice(i, i + len);
                const pool = this.GRAPHEMES[len] || [];
                if (pool.indexOf(chunk) !== -1) {
                    matched = chunk;
                    break;
                }
            }
            if (!matched) matched = lower[i];
            segments.push({
                text: word.slice(i, i + matched.length),
                lower: matched,
                isVowel: this.isVowelSegment(matched, segments.length, lower, i)
            });
            i += matched.length;
        }
        return segments;
    },

    isVowelSegment(seg, index, word, start) {
        if (this.VOWEL_TEAMS.has(seg)) return true;
        if (seg.length === 1) {
            if ('aeiou'.indexOf(seg) !== -1) return true;
            if (seg === 'y') return index > 0; // happy / my 里的 y 发元音
            return false;
        }
        return false;
    },

    /**
     * 生成挖空提示（单词补全模式用）。
     * ratio: 0.3 / 0.6
     * 返回 { mask, hiddenLetters, totalLetters, segments, ratio }
     */
    buildSpellMask(word, ratio) {
        const segments = this.segmentWord(word);
        const total = word.length;
        if (total <= 1) {
            return { mask: '_', hiddenLetters: total, totalLetters: total, segments, ratio };
        }
        if (ratio >= 1) {
            return { mask: '_'.repeat(total), hiddenLetters: total, totalLetters: total, segments, ratio };
        }
        const target = Math.max(1, Math.round(total * ratio));
        const n = segments.length;
        let bestScore = Infinity;
        const scored = [];
        // 位图枚举：第 1 块（首字母块）必须可见，保证有开头提示
        for (let m = 1; m < (1 << n) - 1; m++) {
            if (m & 1) continue;
            let hidden = 0;
            let hiddenVowel = 0;
            let hidesLast = false;
            for (let i = 0; i < n; i++) {
                if (m & (1 << i)) {
                    hidden += segments[i].text.length;
                    if (segments[i].isVowel) hiddenVowel += 1;
                    if (i === n - 1) hidesLast = true;
                }
            }
            if (hidden <= 0 || hidden >= total) continue;
            let score = Math.abs(hidden - target) * 2;
            if (ratio <= 0.35) {
                if (hiddenVowel > 0) score -= 0.7;   // 低难度优先挖元音/元音组合（如 b_g）
                if (hidesLast) score += 0.5;         // 尽量保留结尾字母
            } else {
                if (hiddenVowel === 0) score += 0.3; // 中难度也尽量挖到元音
            }
            scored.push({ m, hidden, score });
            if (score < bestScore) bestScore = score;
        }
        let pool = scored.filter(s => s.score <= bestScore + 0.75);
        if (!pool.length) {
            // 兜底：整个单词就是一个拼读块（如 ear）时无法整块挖空，
            // 保留首字母、其余字母全部挖空，避免直接显示答案。
            let mask = word.charAt(0) + '_'.repeat(total - 1);
            return { mask, hiddenLetters: total - 1, totalLetters: total, segments, ratio };
        }
        const chosen = pool[Math.floor(Math.random() * pool.length)];
        let mask = '';
        for (let i = 0; i < n; i++) {
            mask += (chosen.m & (1 << i)) ? '_'.repeat(segments[i].text.length) : segments[i].text;
        }
        return { mask, hiddenLetters: chosen.hidden, totalLetters: total, segments, ratio };
    },

    // ==================== 出题 ====================
    buildOptions(correct, pool) {
        const options = [];
        const usedZh = new Set([correct.zh]);
        const usedEn = new Set([correct.en.toLowerCase()]);
        const bookEntries = (() => {
            const book = this.books.find(b => b.id === correct.bookId);
            if (!book) return [];
            const out = [];
            book.units.forEach(u => u.words.forEach(w => out.push(w)));
            return out;
        })();

        const tryAddFrom = (list, preferSameType) => {
            const candidates = this.shuffle(list);
            for (const w of candidates) {
                if (options.length >= 3) break;
                if (w.zh === correct.zh || usedZh.has(w.zh)) continue;
                if (usedEn.has(w.en.toLowerCase())) continue;
                if (preferSameType && w.phrase !== correct.phrase) continue;
                options.push(w.zh);
                usedZh.add(w.zh);
                usedEn.add(w.en.toLowerCase());
            }
        };

        tryAddFrom(pool, true);
        tryAddFrom(pool, false);
        tryAddFrom(bookEntries, true);
        tryAddFrom(bookEntries, false);
        tryAddFrom(this.getAllEntries(), false);

        return this.shuffle([correct.zh, ...options.slice(0, 3)]);
    },

    isSpellMode(mode) {
        return mode === this.MODE_COMPLETION || mode === this.MODE_DICTATION;
    },

    buildQuestions(pool, mode, difficulty) {
        const ratio = this.DIFFICULTY_RATIOS[difficulty] || 0.6;
        let eligible = this.isSpellMode(mode) ? pool.filter(w => w.spellable) : pool.slice();
        eligible = this.shuffle(eligible);
        const count = Math.min(this.QUESTIONS_PER_ROUND, eligible.length);
        const picked = [];
        const seenEn = new Set();
        for (const w of eligible) {
            const key = w.en.toLowerCase();
            if (seenEn.has(key)) continue;
            seenEn.add(key);
            picked.push(w);
            if (picked.length >= count) break;
        }
        return picked.map(entry => {
            if (mode === this.MODE_CHOICE) {
                return { entry, options: this.buildOptions(entry, pool) };
            }
            if (mode === this.MODE_COMPLETION) {
                return { entry, maskInfo: this.buildSpellMask(entry.en, ratio) };
            }
            return { entry, letterCount: entry.en.length };
        });
    },

    // ==================== 界面切换 ====================
    hideScreens() {
        ['wordGameStartScreen', 'wordGameScreen', 'wordGameResultScreen', 'wordListViewScreen', 'wordRelationsScreen', 'wordAnimScreen'].forEach(id => {
            const el = document.getElementById(id);
            if (el) el.style.display = 'none';
        });
    },

    showStartScreen() {
        this.ensureIndex();
        if (typeof WordAnimations !== 'undefined') WordAnimations.stop();
        if (typeof WordRelations !== 'undefined') WordRelations.stop();
        this.stopGameTimers();
        if (this.state && this.state.timerId) {
            clearInterval(this.state.timerId);
            this.state.timerId = null;
        }
        this.state = null;
        this.hideScreens();
        const el = document.getElementById('wordGameStartScreen');
        if (el) el.style.display = 'flex';
        if (!this.setup) {
            this.setup = { grade: 3, semester: '上', scopeId: 'all', mode: this.MODE_CHOICE, difficulty: 'mid' };
        }
        this.restoreSettings();
        this.renderSetup();
        this.bindKeyboard();
    },

    // ==================== 单词表浏览 ====================
    showWordListView() {
        this.ensureIndex();
        this.stopGameTimers();
        if (this.state && this.state.timerId) {
            clearInterval(this.state.timerId);
            this.state.timerId = null;
        }
        this.state = null;
        this.hideScreens();
        const el = document.getElementById('wordListViewScreen');
        if (el) el.style.display = 'flex';
        if (!this.listState) {
            const base = this.setup || { grade: 3, semester: '上' };
            this.listState = { grade: base.grade, semester: base.semester, scopeId: 'all' };
        }
        this.bindWordListViewEvents();
        this.renderWordList();
    },

    bindWordListViewEvents() {
        if (this._listSearchBound) return;
        this._listSearchBound = true;
        const input = document.getElementById('wordListSearchInput');
        if (input) {
            input.addEventListener('input', () => this.renderWordListBody());
        }
        const body = document.getElementById('wordListBody');
        if (body) {
            body.addEventListener('click', e => {
                const btn = e.target && e.target.closest ? e.target.closest('.word-list-play') : null;
                if (!btn) return;
                const entry = this._listEntries[Number(btn.dataset.idx)];
                if (entry) this.playEntry(entry, btn.dataset.slow === '1');
            });
        }
    },

    renderWordList() {
        const state = this.listState;
        if (!state) return;
        const book = this.getBook(state.grade, state.semester);
        if (!book) return;
        if (state.scopeId !== 'all' && !book.units.some(u => u.id === state.scopeId)) {
            state.scopeId = 'all';
        }

        const cnNums = { 1: '一', 2: '二', 3: '三', 4: '四', 5: '五', 6: '六', 7: '七' };
        const gradeBox = document.getElementById('wordListGradeOptions');
        if (gradeBox) {
            gradeBox.innerHTML = this.getGrades().map(g =>
                `<button class="word-chip ${g === state.grade ? 'active' : ''}" data-grade="${g}">${cnNums[g] || g}年级</button>`
            ).join('');
            gradeBox.querySelectorAll('[data-grade]').forEach(btn => {
                btn.addEventListener('click', () => {
                    this.listState.grade = parseInt(btn.dataset.grade, 10);
                    this.listState.scopeId = 'all';
                    const input = document.getElementById('wordListSearchInput');
                    if (input) input.value = '';
                    this.renderWordList();
                });
            });
        }

        const semBox = document.getElementById('wordListSemesterOptions');
        if (semBox) {
            semBox.innerHTML = this.getSemesters().map(s => {
                const b = this.getBook(state.grade, s);
                return `<button class="word-chip ${s === state.semester ? 'active' : ''}" data-sem="${s}" ${b ? '' : 'disabled'}>${s}册</button>`;
            }).join('');
            semBox.querySelectorAll('[data-sem]').forEach(btn => {
                btn.addEventListener('click', () => {
                    this.listState.semester = btn.dataset.sem;
                    this.listState.scopeId = 'all';
                    const input = document.getElementById('wordListSearchInput');
                    if (input) input.value = '';
                    this.renderWordList();
                });
            });
        }

        const scopeBox = document.getElementById('wordListUnitOptions');
        if (scopeBox) {
            const allCount = book.units.reduce((n, u) => n + u.words.length, 0);
            let html = `<button class="word-chip ${state.scopeId === 'all' ? 'active' : ''}" data-scope="all">全部 <small>${allCount}</small></button>`;
            book.units.forEach(u => {
                const label = u.appendix ? `附录·${u.label}` : u.label;
                html += `<button class="word-chip ${state.scopeId === u.id ? 'active' : ''}" data-scope="${u.id}">${label} <small>${u.words.length}</small></button>`;
            });
            scopeBox.innerHTML = html;
            scopeBox.querySelectorAll('[data-scope]').forEach(btn => {
                btn.addEventListener('click', () => {
                    this.listState.scopeId = btn.dataset.scope;
                    this.renderWordList();
                });
            });
        }

        this.renderWordListBody();
    },

    renderWordListBody() {
        const state = this.listState;
        if (!state) return;
        const book = this.getBook(state.grade, state.semester);
        if (!book) return;
        const input = document.getElementById('wordListSearchInput');
        const keyword = (input && input.value ? input.value : '').trim().toLowerCase();
        const units = state.scopeId === 'all'
            ? book.units
            : book.units.filter(u => u.id === state.scopeId);
        const sections = [];
        const flat = [];
        units.forEach(u => {
            const words = u.words.filter(w =>
                !keyword || w.en.toLowerCase().indexOf(keyword) !== -1 || w.zh.indexOf(keyword) !== -1
            );
            if (!words.length) return;
            const section = { unit: u, words, start: flat.length };
            words.forEach(w => flat.push(w));
            sections.push(section);
        });
        this._listEntries = flat;

        const scopeText = this.scopeLabel(book, state.scopeId);
        const meta = document.getElementById('wordListMeta');
        if (meta) {
            const total = units.reduce((n, u) => n + u.words.length, 0);
            let text = `${book.title} · ${scopeText} · 共 ${total} 条`;
            if (keyword) text += ` · 搜索到 ${flat.length} 条`;
            meta.textContent = text;
        }

        const body = document.getElementById('wordListBody');
        if (!body) return;
        if (!flat.length) {
            body.innerHTML = '<div class="word-list-empty">没有找到匹配的单词，换个关键词试试～</div>';
            return;
        }
        let html = '';
        sections.forEach(section => {
            const title = section.unit.appendix ? `附录·${section.unit.label}` : section.unit.label;
            html += `<div class="word-list-unit">
                <div class="word-list-unit-title"><span>${this.escapeHtml(title)}</span><small>${section.words.length} 词</small></div>`;
            section.words.forEach((w, i) => {
                const idx = section.start + i;
                html += `<div class="word-list-row">
                    <div class="word-list-text">
                        <span class="word-list-en">${this.escapeHtml(w.en)}</span>
                        <span class="word-list-zh">${this.escapeHtml(w.zh)}</span>
                    </div>
                    <div class="word-list-actions">
                        <button class="word-list-play" data-idx="${idx}" data-slow="0" title="朗读" aria-label="朗读 ${this.escapeAttr(w.en)}">🔊</button>
                        <button class="word-list-play word-list-slow" data-idx="${idx}" data-slow="1" title="慢速朗读" aria-label="慢速朗读 ${this.escapeAttr(w.en)}">🐢</button>
                    </div>
                </div>`;
            });
            html += '</div>';
        });
        body.innerHTML = html;
    },

    restoreSettings() {
        try {
            const raw = localStorage.getItem('wordGameSettings');
            if (!raw) return;
            const saved = JSON.parse(raw);
            if (saved && this.getGrades().includes(saved.grade)) {
                const modes = [this.MODE_CHOICE, this.MODE_COMPLETION, this.MODE_DICTATION];
                this.setup = Object.assign(this.setup, {
                    grade: saved.grade,
                    semester: saved.semester === '下' ? '下' : '上',
                    scopeId: saved.scopeId || 'all',
                    mode: modes.includes(saved.mode) ? saved.mode : this.MODE_CHOICE,
                    difficulty: this.DIFFICULTY_RATIOS[saved.difficulty] ? saved.difficulty : 'mid'
                });
            }
        } catch (e) { /* ignore */ }
    },

    saveSettings() {
        try {
            localStorage.setItem('wordGameSettings', JSON.stringify(this.setup));
        } catch (e) { /* ignore */ }
    },

    currentBook() {
        return this.getBook(this.setup.grade, this.setup.semester);
    },

    scopeLabel(book, scopeId) {
        if (!book) return '';
        if (scopeId === 'all') return '全部单元';
        const unit = book.units.find(u => u.id === scopeId);
        if (!unit) return '';
        return unit.appendix ? `附录·${unit.label}` : unit.label;
    },

    currentPool() {
        return this.getScopeWords(this.currentBook(), this.setup.scopeId);
    },

    modeLabel(mode) {
        if (mode === this.MODE_COMPLETION) return '单词补全';
        if (mode === this.MODE_DICTATION) return '默写模式';
        return '看英文选中文';
    },

    renderSetup() {
        const book = this.currentBook();
        if (!book) return;
        if (this.setup.scopeId !== 'all' && !book.units.some(u => u.id === this.setup.scopeId)) {
            this.setup.scopeId = 'all';
        }
        const setup = this.setup;

        // 年级
        const gradeBox = document.getElementById('wordGradeOptions');
        if (gradeBox) {
            const cnNums = { 1: '一', 2: '二', 3: '三', 4: '四', 5: '五', 6: '六', 7: '七' };
            gradeBox.innerHTML = this.getGrades().map(g =>
                `<button class="word-chip ${g === setup.grade ? 'active' : ''}" data-grade="${g}">${cnNums[g] || g}年级</button>`
            ).join('');
            gradeBox.querySelectorAll('[data-grade]').forEach(btn => {
                btn.addEventListener('click', () => {
                    this.setup.grade = parseInt(btn.dataset.grade, 10);
                    this.setup.scopeId = 'all';
                    this.renderSetup();
                });
            });
        }

        // 上下册
        const semBox = document.getElementById('wordSemesterOptions');
        if (semBox) {
            semBox.innerHTML = this.getSemesters().map(s => {
                const b = this.getBook(setup.grade, s);
                return `<button class="word-chip ${s === setup.semester ? 'active' : ''}" data-sem="${s}" ${b ? '' : 'disabled'}>${s}册</button>`;
            }).join('');
            semBox.querySelectorAll('[data-sem]').forEach(btn => {
                btn.addEventListener('click', () => {
                    this.setup.semester = btn.dataset.sem;
                    this.setup.scopeId = 'all';
                    this.renderSetup();
                });
            });
        }

        // 范围
        const scopeBox = document.getElementById('wordUnitOptions');
        if (scopeBox) {
            const allCount = this.getScopeWords(book, 'all').length;
            let html = `<button class="word-chip ${setup.scopeId === 'all' ? 'active' : ''}" data-scope="all">全部 <small>${allCount}</small></button>`;
            book.units.forEach(u => {
                const count = u.words.length;
                const label = u.appendix ? `附录·${u.label}` : u.label;
                html += `<button class="word-chip ${setup.scopeId === u.id ? 'active' : ''}" data-scope="${u.id}">${label} <small>${count}</small></button>`;
            });
            scopeBox.innerHTML = html;
            scopeBox.querySelectorAll('[data-scope]').forEach(btn => {
                btn.addEventListener('click', () => {
                    this.setup.scopeId = btn.dataset.scope;
                    this.renderSetup();
                });
            });
        }

        // 玩法（三种模式）
        const modeBox = document.getElementById('wordModeOptions');
        if (modeBox) {
            modeBox.innerHTML = `
                <button class="word-mode-card ${setup.mode === this.MODE_CHOICE ? 'active' : ''}" data-mode="choice">
                    <span class="word-mode-icon">🅰️</span>
                    <span class="word-mode-name">看英文选中文</span>
                    <span class="word-mode-desc">四选一，短语也能出题</span>
                </button>
                <button class="word-mode-card ${setup.mode === this.MODE_COMPLETION ? 'active' : ''}" data-mode="completion">
                    <span class="word-mode-icon">✍️</span>
                    <span class="word-mode-name">单词补全</span>
                    <span class="word-mode-desc">在空格里填字母，30%/60% 两档</span>
                </button>
                <button class="word-mode-card ${setup.mode === this.MODE_DICTATION ? 'active' : ''}" data-mode="dictation">
                    <span class="word-mode-icon">📝</span>
                    <span class="word-mode-name">默写模式</span>
                    <span class="word-mode-desc">看中文默写整个单词，无空格提示</span>
                </button>`;
            modeBox.querySelectorAll('[data-mode]').forEach(btn => {
                btn.addEventListener('click', () => {
                    this.setup.mode = btn.dataset.mode;
                    this.renderSetup();
                });
            });
        }

        // 难度（仅单词补全模式显示）
        const diffBlock = document.getElementById('wordDifficultyBlock');
        if (diffBlock) diffBlock.style.display = setup.mode === this.MODE_COMPLETION ? 'flex' : 'none';
        const diffBox = document.getElementById('wordDifficultyOptions');
        if (diffBox) {
            const meta = this.DIFFICULTY_LABELS;
            diffBox.innerHTML = Object.keys(meta).map(k =>
                `<button class="word-chip word-chip-diff ${setup.difficulty === k ? 'active' : ''}" data-diff="${k}">
                    <strong>${meta[k].name}</strong><small>${meta[k].desc}</small>
                 </button>`
            ).join('');
            diffBox.querySelectorAll('[data-diff]').forEach(btn => {
                btn.addEventListener('click', () => {
                    this.setup.difficulty = btn.dataset.diff;
                    this.renderSetup();
                });
            });
        }

        // 概要 + 开始按钮
        const pool = this.currentPool();
        const spellable = pool.filter(w => w.spellable);
        const scopeText = this.scopeLabel(book, setup.scopeId);
        const summary = document.getElementById('wordSetupSummary');
        const startBtn = document.getElementById('wordStartGameBtn');
        let ok = true;
        let text = '';
        if (!pool.length) {
            ok = false;
            text = '这个范围没有词条，请换一个范围。';
        } else if (this.isSpellMode(setup.mode) && !spellable.length) {
            ok = false;
            text = `${book.title} · ${scopeText} 里没有可拼写的单词，请换一个范围。`;
        } else if (setup.mode === this.MODE_COMPLETION) {
            text = `${book.title} · ${scopeText} · 单词补全 · 可拼写单词 ${spellable.length} 个 · 随机 ${Math.min(this.QUESTIONS_PER_ROUND, spellable.length)} 题`;
        } else if (setup.mode === this.MODE_DICTATION) {
            text = `${book.title} · ${scopeText} · 默写模式 · 可默写单词 ${spellable.length} 个 · 随机 ${Math.min(this.QUESTIONS_PER_ROUND, spellable.length)} 题`;
        } else {
            text = `${book.title} · ${scopeText} · 共 ${pool.length} 个词条 · 随机 ${Math.min(this.QUESTIONS_PER_ROUND, pool.length)} 题`;
        }
        if (summary) summary.textContent = text;
        if (startBtn) startBtn.disabled = !ok;
    },

    // ==================== 计时/自动跳题 ====================
    stopGameTimers() {
        if (this._advanceTimer) {
            clearTimeout(this._advanceTimer);
            this._advanceTimer = null;
        }
        if (this._autoSubmitTimer) {
            clearTimeout(this._autoSubmitTimer);
            this._autoSubmitTimer = null;
        }
        this.cancelAutoPlay();
    },

    // 每题出现后自动朗读该单词（正常速度）
    scheduleAutoPlay(q) {
        this.cancelAutoPlay();
        if (!q || !q.entry || !this.state) return;
        const index = this.state.index;
        this._autoPlayTimer = setTimeout(() => {
            this._autoPlayTimer = null;
            if (!this.state || this.state.index !== index || this.state.answered) return;
            const cur = this.state.questions[this.state.index];
            if (!cur || cur !== q) return;
            this.playEntry(q.entry, false);
        }, 220);
    },

    cancelAutoPlay() {
        if (this._autoPlayTimer) {
            clearTimeout(this._autoPlayTimer);
            this._autoPlayTimer = null;
        }
    },

    scheduleAutoAdvance() {
        if (this._advanceTimer) clearTimeout(this._advanceTimer);
        this._advanceTimer = setTimeout(() => {
            this._advanceTimer = null;
            if (!this.state || !this.state.answered) return;
            this.nextQuestion();
        }, this.AUTO_ADVANCE_MS);
    },

    updateTimerText() {
        const el = document.getElementById('wordTimer');
        if (el && this.state) el.textContent = this.formatTime(this.state.timerSeconds);
    },

    formatTime(seconds) {
        const m = Math.floor(seconds / 60);
        const s = seconds % 60;
        return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
    },

    // ==================== 开始 / 答题 ====================
    startGame() {
        this.stopGameTimers();
        if (this.state && this.state.timerId) clearInterval(this.state.timerId);
        const pool = this.currentPool();
        if (!pool.length) return;
        const questions = this.buildQuestions(pool, this.setup.mode, this.setup.difficulty);
        if (!questions.length) return;

        this.saveSettings();
        this.state = {
            questions,
            index: 0,
            correct: 0,
            results: [],
            answered: false,
            timerSeconds: 0,
            timerId: null,
            roundStart: Date.now()
        };

        this.hideScreens();
        const gameEl = document.getElementById('wordGameScreen');
        if (gameEl) gameEl.style.display = 'block';
        const totalEl = document.getElementById('wordQTotal');
        if (totalEl) totalEl.textContent = questions.length;
        const bookEl = document.getElementById('wordGameScope');
        if (bookEl) {
            const book = this.currentBook();
            bookEl.textContent = `${book.title} · ${this.scopeLabel(book, this.setup.scopeId)} · ${this.modeLabel(this.setup.mode)}`;
        }
        this.updateTimerText();
        this.state.timerId = setInterval(() => {
            if (!this.state) return;
            this.state.timerSeconds += 1;
            this.updateTimerText();
        }, 1000);
        this.preloadQuestionAudio(questions);
        this.renderQuestion();
    },

    // 预加载本局 10 道题的发音，点击时几乎无延迟
    preloadQuestionAudio(questions) {
        this._preloadedAudio = [];
        const seen = new Set();
        questions.forEach(q => {
            const audio = q.entry && q.entry.audio;
            if (!audio || seen.has(audio)) return;
            seen.add(audio);
            try {
                const el = new Audio();
                el.preload = 'auto';
                el.src = audio;
                this._preloadedAudio.push(el);
            } catch (e) { /* ignore */ }
        });
    },

    renderQuestion() {
        const st = this.state;
        if (!st) return;
        this.stopGameTimers();
        const q = st.questions[st.index];
        st.answered = false;
        this.scheduleAutoPlay(q);

        const idxEl = document.getElementById('wordQIndex');
        if (idxEl) idxEl.textContent = st.index + 1;
        const scoreEl = document.getElementById('wordScore');
        if (scoreEl) scoreEl.textContent = st.correct;

        const typeEl = document.getElementById('wordQuestionType');
        const promptEl = document.getElementById('wordPrompt');
        const speakBtn = document.getElementById('wordSpeakBtn');
        const slowBtn = document.getElementById('wordSpeakSlowBtn');
        const optionsBox = document.getElementById('wordOptions');
        const spellArea = document.getElementById('wordSpellArea');
        const completionArea = document.getElementById('wordCompletionArea');
        const dictationArea = document.getElementById('wordDictationArea');
        const feedback = document.getElementById('wordFeedback');
        const actions = document.getElementById('wordAnswerActions');
        const card = document.getElementById('wordQuestionCard');
        if (card) card.classList.remove('is-correct', 'is-wrong');
        if (feedback) { feedback.textContent = ''; feedback.className = 'word-feedback'; }
        if (actions) actions.style.display = 'none';
        if (spellArea) spellArea.style.display = 'none';
        if (completionArea) completionArea.style.display = 'none';
        if (dictationArea) dictationArea.style.display = 'none';

        if (q.entry) {
            if (speakBtn) {
                speakBtn.style.display = 'inline-flex';
                speakBtn.onclick = () => {
                    this.cancelAutoPlay();
                    this.playEntry(q.entry, false);
                };
            }
            if (slowBtn) {
                slowBtn.style.display = 'inline-flex';
                slowBtn.onclick = () => {
                    this.cancelAutoPlay();
                    this.playEntry(q.entry, true);
                };
            }
        }

        if (this.setup.mode === this.MODE_CHOICE) {
            if (typeEl) typeEl.textContent = '看英文，选中文释义';
            if (promptEl) {
                promptEl.textContent = q.entry.en;
                promptEl.className = 'word-prompt' + (q.entry.en.length > 24 ? ' long' : '') + (q.entry.en.length > 40 ? ' xlong' : '');
            }
            if (optionsBox) {
                optionsBox.style.display = 'grid';
                optionsBox.innerHTML = q.options.map((zh, i) =>
                    `<button class="word-option" data-zh="${this.escapeAttr(zh)}">
                        <span class="word-option-index">${i + 1}</span>
                        <span class="word-option-text">${this.escapeHtml(zh)}</span>
                     </button>`
                ).join('');
                const needSingleCol = q.options.some(zh => zh.length > 9);
                optionsBox.classList.toggle('single-col', needSingleCol);
                optionsBox.querySelectorAll('.word-option').forEach(btn => {
                    btn.addEventListener('click', () => this.answerChoice(btn.dataset.zh));
                });
            }
            return;
        }

        // 拼写类模式：题目显示中文释义
        if (promptEl) {
            promptEl.textContent = q.entry.zh;
            promptEl.className = 'word-prompt zh' + (q.entry.zh.length > 18 ? ' long' : '');
        }
        if (optionsBox) {
            optionsBox.style.display = 'none';
            optionsBox.innerHTML = '';
        }
        if (spellArea) spellArea.style.display = 'block';

        if (this.setup.mode === this.MODE_COMPLETION) {
            if (typeEl) typeEl.textContent = '看中文，在空格里填入字母';
            if (completionArea) completionArea.style.display = 'block';
            this.renderCompletionSlots(q);
        } else {
            if (typeEl) typeEl.textContent = '看中文，默写整个单词';
            const oldRow = document.getElementById('wordLetterRow');
            if (oldRow) oldRow.innerHTML = '';
            this._slotInputs = [];
            if (dictationArea) dictationArea.style.display = 'block';
            const metaEl = document.getElementById('wordDictationMeta');
            if (metaEl) metaEl.textContent = `共 ${q.letterCount} 个字母 · 默写模式`;
            const input = document.getElementById('wordDictationInput');
            if (input) {
                input.value = '';
                input.disabled = false;
                setTimeout(() => input.focus(), 60);
            }
            const submitBtn = document.getElementById('wordDictationSubmitBtn');
            if (submitBtn) submitBtn.disabled = false;
        }
    },

    // ==================== 单词补全：在空格里直接填字母 ====================
    renderCompletionSlots(q) {
        const row = document.getElementById('wordLetterRow');
        if (!row) return;
        const word = q.entry.en;
        const mask = q.maskInfo.mask;
        row.innerHTML = '';
        this._slotInputs = [];
        let visibleRun = '';
        const flushVisible = () => {
            if (!visibleRun) return;
            const span = document.createElement('span');
            span.className = 'word-letter-visible';
            span.textContent = visibleRun;
            row.appendChild(span);
            visibleRun = '';
        };
        for (let i = 0; i < word.length; i++) {
            if (mask[i] === '_') {
                flushVisible();
                const input = document.createElement('input');
                input.type = 'text';
                input.className = 'word-letter-input';
                input.inputMode = 'text';
                input.autocomplete = 'off';
                input.autocapitalize = 'off';
                input.spellcheck = false;
                input.setAttribute('aria-label', `第 ${i + 1} 个字母`);
                input.dataset.index = String(i);
                input.addEventListener('input', e => this.onLetterInput(e));
                input.addEventListener('keydown', e => this.onLetterKeydown(e));
                input.addEventListener('focus', () => input.select());
                row.appendChild(input);
                this._slotInputs.push(input);
            } else {
                visibleRun += word[i];
            }
        }
        flushVisible();
        const metaEl = document.getElementById('wordBlankMeta');
        if (metaEl) {
            metaEl.textContent = `共 ${q.maskInfo.totalLetters} 个字母 · 已挖空 ${q.maskInfo.hiddenLetters} 个 · ${this.DIFFICULTY_LABELS[this.setup.difficulty].name}`;
        }
        if (this._slotInputs.length) {
            setTimeout(() => this._slotInputs[0].focus(), 60);
        }
    },

    onLetterInput(e) {
        if (!this.state || this.state.answered) return;
        const input = e.target;
        const inputs = this._slotInputs;
        const raw = input.value.replace(/[^A-Za-z]/g, '');
        if (raw.length > 1) {
            // 粘贴多个字母：依次填到后面的空里
            const start = inputs.indexOf(input);
            for (let i = 0; i < raw.length && start + i < inputs.length; i++) {
                inputs[start + i].value = raw[i];
            }
            input.value = raw[0];
        } else {
            input.value = raw;
        }
        if (input.value.length === 1) {
            const next = inputs[inputs.indexOf(input) + 1];
            if (next && !next.value) next.focus();
        }
        this.scheduleCompletionSubmit();
    },

    onLetterKeydown(e) {
        const input = e.target;
        const inputs = this._slotInputs;
        const idx = inputs.indexOf(input);
        if (e.key === 'Backspace' && !input.value) {
            const prev = inputs[idx - 1];
            if (prev) {
                e.preventDefault();
                prev.focus();
                prev.value = '';
            }
            return;
        }
        if (e.key === 'ArrowLeft' && idx > 0) {
            e.preventDefault();
            inputs[idx - 1].focus();
            return;
        }
        if (e.key === 'ArrowRight' && idx < inputs.length - 1) {
            e.preventDefault();
            inputs[idx + 1].focus();
            return;
        }
        if (e.key === 'Enter') {
            e.preventDefault();
            e.stopPropagation();
            this.submitCompletion();
            return;
        }
        if (e.key === ' ') {
            e.preventDefault();
        }
    },

    scheduleCompletionSubmit() {
        if (!this.state || this.state.answered) return;
        if (this._slotInputs.some(inp => !inp.value)) return;
        if (this._autoSubmitTimer) clearTimeout(this._autoSubmitTimer);
        this._autoSubmitTimer = setTimeout(() => {
            this._autoSubmitTimer = null;
            if (!this.state || this.state.answered) return;
            if (this._slotInputs.some(inp => !inp.value)) return;
            this.submitCompletion();
        }, this.AUTO_SUBMIT_MS);
    },

    completionAnswer() {
        const q = this.state.questions[this.state.index];
        const word = q.entry.en;
        let out = '';
        let slot = 0;
        for (let i = 0; i < word.length; i++) {
            if (q.maskInfo.mask[i] === '_') {
                out += (this._slotInputs[slot] && this._slotInputs[slot].value) || ' ';
                slot += 1;
            } else {
                out += word[i];
            }
        }
        return out;
    },

    submitCompletion() {
        if (!this.state || this.state.answered) return;
        const st = this.state;
        if (this.setup.mode !== this.MODE_COMPLETION) return;
        const q = st.questions[st.index];
        const empty = this._slotInputs.find(inp => !inp.value);
        if (empty) {
            empty.focus();
            this.setFeedback(false, '还有空没填完，把字母补上吧～', false);
            return;
        }
        const answer = this.completionAnswer();
        const isCorrect = this.normalizeAnswer(answer) === this.normalizeAnswer(q.entry.en);
        st.answered = true;
        this.setFeedbackProbeStop();
        this._slotInputs.forEach((inp, i) => {
            inp.disabled = true;
            const wordIdx = Number(inp.dataset.index);
            const expected = q.entry.en[wordIdx];
            const good = inp.value.toLowerCase() === expected.toLowerCase();
            inp.classList.add(good ? 'is-correct' : 'is-wrong');
        });
        this.recordResult(isCorrect, answer);
        this.playTone(isCorrect);
        if (isCorrect) {
            this.setFeedback(true, `✅ 拼对了！<strong>${this.escapeHtml(q.entry.en)}</strong> = ${this.escapeHtml(q.entry.zh)}<span class="word-auto-hint">即将进入下一题…</span>`);
            this.playEntry(q.entry);
            this.scheduleAutoAdvance();
        } else {
            this.setFeedback(false, `❌ 正确拼写：<strong>${this.escapeHtml(q.entry.en)}</strong><br><small>你填的是：${this.escapeHtml(answer)}</small>`);
            this.playEntry(q.entry);
            this.showNextButton();
        }
    },

    setFeedbackProbeStop() {
        if (this._autoSubmitTimer) {
            clearTimeout(this._autoSubmitTimer);
            this._autoSubmitTimer = null;
        }
        this.cancelAutoPlay();
    },

    // 每题出现后自动朗读该单词（正常速度）
    scheduleAutoPlay(q) {
        this.cancelAutoPlay();
        if (!q || !q.entry || !this.state) return;
        const index = this.state.index;
        this._autoPlayTimer = setTimeout(() => {
            this._autoPlayTimer = null;
            if (!this.state || this.state.index !== index || this.state.answered) return;
            const cur = this.state.questions[this.state.index];
            if (!cur || cur !== q) return;
            this.playEntry(q.entry, false);
        }, 220);
    },

    cancelAutoPlay() {
        if (this._autoPlayTimer) {
            clearTimeout(this._autoPlayTimer);
            this._autoPlayTimer = null;
        }
    },

    // ==================== 默写模式 ====================
    submitDictation() {
        if (!this.state || this.state.answered) return;
        if (this.setup.mode !== this.MODE_DICTATION) return;
        const input = document.getElementById('wordDictationInput');
        if (!input) return;
        const raw = input.value.trim();
        if (!raw) {
            input.focus();
            return;
        }
        const st = this.state;
        const q = st.questions[st.index];
        const isCorrect = this.normalizeAnswer(raw) === this.normalizeAnswer(q.entry.en);
        st.answered = true;
        input.disabled = true;
        const submitBtn = document.getElementById('wordDictationSubmitBtn');
        if (submitBtn) submitBtn.disabled = true;
        this.recordResult(isCorrect, raw);
        this.playTone(isCorrect);
        if (isCorrect) {
            this.setFeedback(true, `✅ 默写正确！<strong>${this.escapeHtml(q.entry.en)}</strong> = ${this.escapeHtml(q.entry.zh)}<span class="word-auto-hint">即将进入下一题…</span>`);
            this.playEntry(q.entry);
            this.scheduleAutoAdvance();
        } else {
            this.setFeedback(false, `❌ 正确拼写：<strong>${this.escapeHtml(q.entry.en)}</strong><br><small>你写的是：${this.escapeHtml(raw)}</small>`);
            this.playEntry(q.entry);
            this.showNextButton();
        }
    },

    // ==================== 看英文选中文 ====================
    answerChoice(zh) {
        if (!this.state || this.state.answered) return;
        const st = this.state;
        const q = st.questions[st.index];
        const isCorrect = zh === q.entry.zh;
        st.answered = true;

        const optionsBox = document.getElementById('wordOptions');
        if (optionsBox) {
            optionsBox.querySelectorAll('.word-option').forEach(btn => {
                const btnZh = btn.dataset.zh;
                btn.disabled = true;
                if (btnZh === q.entry.zh) btn.classList.add('is-correct');
                else if (btnZh === zh) btn.classList.add('is-wrong');
                else btn.classList.add('is-dim');
            });
        }
        this.recordResult(isCorrect, zh);
        this.playTone(isCorrect);
        if (isCorrect) {
            this.setFeedback(true, `✅ 答对了！<strong>${this.escapeHtml(q.entry.en)}</strong> = ${this.escapeHtml(q.entry.zh)}<span class="word-auto-hint">即将进入下一题…</span>`);
            this.playEntry(q.entry);
            this.scheduleAutoAdvance();
        } else {
            this.setFeedback(false, `❌ 正确答案：<strong>${this.escapeHtml(q.entry.zh)}</strong><br><small>${this.escapeHtml(q.entry.en)}</small>`);
            this.showNextButton();
        }
    },

    normalizeAnswer(s) {
        return String(s).trim().toLowerCase().replace(/[’‘]/g, "'").replace(/\s+/g, ' ');
    },

    recordResult(isCorrect, userAnswer) {
        const st = this.state;
        const q = st.questions[st.index];
        st.results.push({
            mode: this.setup.mode,
            en: q.entry.en,
            zh: q.entry.zh,
            mask: q.maskInfo ? q.maskInfo.mask : '',
            userAnswer,
            isCorrect
        });
        if (isCorrect) st.correct += 1;
        const scoreEl = document.getElementById('wordScore');
        if (scoreEl) scoreEl.textContent = st.correct;
    },

    setFeedback(ok, html, markCard = true) {
        const el = document.getElementById('wordFeedback');
        if (!el) return;
        el.innerHTML = html;
        el.className = 'word-feedback ' + (ok ? 'ok' : 'bad');
        if (markCard) {
            const card = document.getElementById('wordQuestionCard');
            if (card) card.classList.add(ok ? 'is-correct' : 'is-wrong');
        }
    },

    // 只有答错时才显示「下一题」按钮；答对自动跳题
    showNextButton() {
        const actions = document.getElementById('wordAnswerActions');
        const btn = document.getElementById('wordNextBtn');
        if (!actions || !btn) return;
        const last = this.state.index >= this.state.questions.length - 1;
        btn.textContent = last ? '查看结果 🏁' : '下一题 →';
        actions.style.display = 'flex';
        btn.focus();
    },

    nextQuestion() {
        const st = this.state;
        if (!st || !st.answered) return;
        this.stopGameTimers();
        if (st.index >= st.questions.length - 1) {
            this.finishGame();
            return;
        }
        st.index += 1;
        this.renderQuestion();
    },

    finishGame() {
        const st = this.state;
        if (!st) return;
        this.stopGameTimers();
        if (st.timerId) clearInterval(st.timerId);
        st.timerId = null;
        const total = st.results.length;
        const correct = st.correct;
        const rate = total ? Math.round((correct / total) * 100) : 0;

        this.hideScreens();
        const el = document.getElementById('wordGameResultScreen');
        if (el) el.style.display = 'flex';
        const setText = (id, text) => {
            const target = document.getElementById(id);
            if (target) target.textContent = text;
        };
        setText('wordResultTime', this.formatTime(st.timerSeconds));
        setText('wordResultCorrect', correct);
        setText('wordResultTotal', total);
        setText('wordResultRate', rate + '%');
        const title = document.getElementById('wordResultTitle');
        const completed = st.results.length === st.questions.length;
        if (title) {
            if (!completed) {
                title.textContent = '⏹ 本次提前结束';
            } else {
                title.textContent = rate === 100 ? '🎉 全对，太棒了！' : (rate >= 60 ? '👏 挑战完成！' : '💪 再接再厉！');
            }
        }
        const details = document.getElementById('wordResultDetails');
        // 情绪价值：只有标准的 10 题全部答对才放礼花枪，标题同时弹跳登场
        const perfect = completed && total === this.QUESTIONS_PER_ROUND && correct === total;
        if (el) el.classList.toggle('is-perfect', perfect);
        if (perfect && typeof Confetti !== 'undefined') {
            setTimeout(() => Confetti.celebrate(document.querySelector('.game-container')), 260);
        }
        if (details) {
            details.innerHTML = `<h3>答题回顾（共 ${st.results.length} 题）</h3>`;
            st.results.forEach((r, i) => {
                const item = document.createElement('div');
                item.className = 'word-review-item ' + (r.isCorrect ? 'ok' : 'bad');
                const maskHtml = r.mode === this.MODE_COMPLETION && r.mask
                    ? `<span class="word-review-mask">${this.escapeHtml(r.mask)}</span>`
                    : '';
                const modeHtml = r.mode === this.MODE_DICTATION
                    ? '<span class="word-review-mode">默写</span>'
                    : '';
                const userPart = r.mode === this.MODE_CHOICE
                    ? `<span class="word-review-user">你选：${this.escapeHtml(r.userAnswer)}</span>`
                    : `<span class="word-review-user">你写：${this.escapeHtml(r.userAnswer || '（空）')}</span>`;
                item.innerHTML = `
                    <div class="word-review-main">
                        <span class="word-review-no">${i + 1}</span>
                        <span class="word-review-word">${this.escapeHtml(r.en)}</span>
                        ${maskHtml}${modeHtml}
                        <span class="word-review-zh">${this.escapeHtml(r.zh)}</span>
                    </div>
                    <div class="word-review-side">
                        ${r.isCorrect ? '<span class="word-review-flag ok">✓</span>' : `${userPart}<span class="word-review-flag bad">✗</span>`}
                    </div>`;
                details.appendChild(item);
            });
        }
        this.state = null;
    },

    quitGame() {
        if (!this.state) {
            this.showStartScreen();
            return;
        }
        if (this.state.results.length === 0) {
            this.stopGameTimers();
            if (this.state.timerId) clearInterval(this.state.timerId);
            this.state = null;
            this.showStartScreen();
            return;
        }
        this.finishGame();
    },

    restart() {
        if (!this.setup) {
            this.showStartScreen();
            return;
        }
        this.startGame();
    },

    cleanup() {
        this.stopGameTimers();
        this.stopAudio();
        this._preloadedAudio = [];
        if (this.state && this.state.timerId) {
            clearInterval(this.state.timerId);
            this.state = null;
        }
        if (window.speechSynthesis) {
            try { window.speechSynthesis.cancel(); } catch (e) { /* ignore */ }
        }
    },

    // ==================== 工具 ====================
    escapeHtml(s) {
        return String(s).replace(/[&<>"']/g, c => ({
            '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
        }[c]));
    },

    escapeAttr(s) {
        return this.escapeHtml(s);
    },

    // 播放预生成的神经语音；缺失/失败时回退到浏览器语音合成
    playEntry(entry, slow = false) {
        if (!entry) return;
        const audioSrc = entry.audio;
        if (audioSrc) {
            try {
                if (!this._audioEl) {
                    this._audioEl = new Audio();
                }
                const el = this._audioEl;
                el.onerror = () => this.speak(entry.en);
                el.pause();
                el.currentTime = 0;
                el.src = audioSrc;
                el.playbackRate = slow ? 0.75 : 1;
                const p = el.play();
                if (p && typeof p.catch === 'function') {
                    p.catch(() => this.speak(entry.en));
                }
                return;
            } catch (e) {
                /* fall through to speech synthesis */
            }
        }
        this.speak(entry.en);
    },

    stopAudio() {
        if (this._audioEl) {
            try {
                this._audioEl.pause();
                this._audioEl.currentTime = 0;
            } catch (e) { /* ignore */ }
        }
    },

    speak(text) {
        try {
            if (!window.speechSynthesis || !text) return;
            window.speechSynthesis.cancel();
            const utterance = new SpeechSynthesisUtterance(text);
            utterance.lang = 'en-GB';
            utterance.rate = 0.85;
            window.speechSynthesis.speak(utterance);
        } catch (e) { /* ignore */ }
    },

    playTone(ok) {
        try {
            const Ctx = window.AudioContext || window.webkitAudioContext;
            if (!Ctx) return;
            this._audioCtx = this._audioCtx || new Ctx();
            const ctx = this._audioCtx;
            const now = ctx.currentTime;
            const notes = ok ? [523.25, 783.99] : [392.0, 261.63];
            notes.forEach((freq, i) => {
                const osc = ctx.createOscillator();
                const gain = ctx.createGain();
                osc.type = 'sine';
                osc.frequency.value = freq;
                gain.gain.setValueAtTime(0.0001, now + i * 0.11);
                gain.gain.exponentialRampToValueAtTime(0.12, now + i * 0.11 + 0.02);
                gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.11 + 0.16);
                osc.connect(gain).connect(ctx.destination);
                osc.start(now + i * 0.11);
                osc.stop(now + i * 0.11 + 0.18);
            });
        } catch (e) { /* ignore */ }
    },

    bindKeyboard() {
        if (this.keyboardBound) return;
        this.keyboardBound = true;
        document.addEventListener('keydown', e => {
            const gameEl = document.getElementById('wordGameScreen');
            if (!gameEl || gameEl.style.display === 'none' || !this.state) return;
            if (e.key === 'Enter') {
                if (this.state.answered) {
                    e.preventDefault();
                    this.nextQuestion();
                    return;
                }
                if (this.setup.mode === this.MODE_DICTATION) {
                    e.preventDefault();
                    this.submitDictation();
                    return;
                }
                if (this.setup.mode === this.MODE_COMPLETION && !(e.target && e.target.classList.contains('word-letter-input'))) {
                    e.preventDefault();
                    this.submitCompletion();
                    return;
                }
            } else if (this.setup.mode === this.MODE_CHOICE && /^[1-4]$/.test(e.key) && !this.state.answered) {
                const options = document.querySelectorAll('#wordOptions .word-option');
                const idx = parseInt(e.key, 10) - 1;
                if (options[idx]) options[idx].click();
            }
        });
    }
};

// ==================== 暴露给 HTML 内联事件 ====================
function startWordGame() {
    WordGame.startGame();
}

function submitWordDictation() {
    WordGame.submitDictation();
}

function nextWordQuestion() {
    WordGame.nextQuestion();
}

function quitWordGame() {
    WordGame.quitGame();
}

function restartWordGame() {
    WordGame.restart();
}

function backToWordSetup() {
    WordGame.showStartScreen();
}

function openWordList() {
    WordGame.showWordListView();
}

// Node 单元测试支持
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { WordGame };
}
