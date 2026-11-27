// 背单词游戏模块（沪教版小学英语 三至六年级）
const WordGame = {
    // ==================== 常量 ====================
    QUESTIONS_PER_ROUND: 10,
    MODE_CHOICE: 'choice',
    MODE_SPELL: 'spell',
    DIFFICULTY_RATIOS: { low: 0.3, mid: 0.6, high: 1 },
    DIFFICULTY_LABELS: {
        low: { name: '30% 挖空', desc: '挖掉少量字母，重点练字母组合' },
        mid: { name: '60% 挖空', desc: '挖掉大部分字母，挑战完整拼写' },
        high: { name: '100% 挖空', desc: '全部空白，凭中文默写单词' }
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
                words: (u.words || []).map(([en, zh]) => {
                    const spellable = /^[A-Za-z]{2,}$/.test(en);
                    return {
                        en,
                        zh,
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
     * 生成挖空提示。
     * ratio: 0.3 / 0.6 / 1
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

    buildQuestions(pool, mode, difficulty) {
        const ratio = this.DIFFICULTY_RATIOS[difficulty] || 0.6;
        let eligible = mode === this.MODE_SPELL ? pool.filter(w => w.spellable) : pool.slice();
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
            return { entry, maskInfo: this.buildSpellMask(entry.en, ratio) };
        });
    },

    // ==================== 界面切换 ====================
    hideScreens() {
        ['wordGameStartScreen', 'wordGameScreen', 'wordGameResultScreen'].forEach(id => {
            const el = document.getElementById(id);
            if (el) el.style.display = 'none';
        });
    },

    showStartScreen() {
        this.ensureIndex();
        if (this.state && this.state.timerId) {
            clearInterval(this.state.timerId);
            this.state.timerId = null;
        }
        this.state = null;
        this.hideScreens();
        const el = document.getElementById('wordGameStartScreen');
        if (el) el.style.display = 'flex';
        if (!this.setup) {
            const book = this.getBook(3, '上');
            this.setup = { grade: 3, semester: '上', scopeId: 'all', mode: this.MODE_CHOICE, difficulty: 'mid' };
        }
        this.restoreSettings();
        this.renderSetup();
        this.bindKeyboard();
    },

    restoreSettings() {
        try {
            const raw = localStorage.getItem('wordGameSettings');
            if (!raw) return;
            const saved = JSON.parse(raw);
            if (saved && this.getGrades().includes(saved.grade)) {
                this.setup = Object.assign(this.setup, {
                    grade: saved.grade,
                    semester: saved.semester === '下' ? '下' : '上',
                    scopeId: saved.scopeId || 'all',
                    mode: saved.mode === this.MODE_SPELL ? this.MODE_SPELL : this.MODE_CHOICE,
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

    renderSetup() {
        const book = this.currentBook();
        if (!book) return;
        // 确保当前范围存在
        if (this.setup.scopeId !== 'all' && !book.units.some(u => u.id === this.setup.scopeId)) {
            this.setup.scopeId = 'all';
        }
        const setup = this.setup;

        // 年级
        const gradeBox = document.getElementById('wordGradeOptions');
        if (gradeBox) {
            const cnNums = { 1: '一', 2: '二', 3: '三', 4: '四', 5: '五', 6: '六' };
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

        // 玩法
        const modeBox = document.getElementById('wordModeOptions');
        if (modeBox) {
            modeBox.innerHTML = `
                <button class="word-mode-card ${setup.mode === this.MODE_CHOICE ? 'active' : ''}" data-mode="choice">
                    <span class="word-mode-icon">🅰️</span>
                    <span class="word-mode-name">看英文选中文</span>
                    <span class="word-mode-desc">四选一，短语也可以出题</span>
                </button>
                <button class="word-mode-card ${setup.mode === this.MODE_SPELL ? 'active' : ''}" data-mode="spell">
                    <span class="word-mode-icon">✍️</span>
                    <span class="word-mode-name">看中文拼单词</span>
                    <span class="word-mode-desc">按提示挖空，把单词写完整</span>
                </button>`;
            modeBox.querySelectorAll('[data-mode]').forEach(btn => {
                btn.addEventListener('click', () => {
                    this.setup.mode = btn.dataset.mode;
                    this.renderSetup();
                });
            });
        }

        // 难度（仅拼写模式显示）
        const diffBlock = document.getElementById('wordDifficultyBlock');
        if (diffBlock) diffBlock.style.display = setup.mode === this.MODE_SPELL ? 'flex' : 'none';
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
        const scopeLabel = this.scopeLabel(book, setup.scopeId);
        const summary = document.getElementById('wordSetupSummary');
        const startBtn = document.getElementById('wordStartGameBtn');
        let ok = true;
        let text = '';
        if (!pool.length) {
            ok = false;
            text = '这个范围没有词条，请换一个范围。';
        } else if (setup.mode === this.MODE_SPELL && !spellable.length) {
            ok = false;
            text = `${book.title} · ${scopeLabel} 里只有短语，拼写模式没有可出的单词，请换一个范围。`;
        } else if (setup.mode === this.MODE_SPELL) {
            text = `${book.title} · ${scopeLabel} · 可拼写单词 ${spellable.length} 个（短语和带符号的词只出现在“看英文选中文”） · 随机 ${Math.min(this.QUESTIONS_PER_ROUND, spellable.length)} 题`;
        } else {
            text = `${book.title} · ${scopeLabel} · 共 ${pool.length} 个词条 · 随机 ${Math.min(this.QUESTIONS_PER_ROUND, pool.length)} 题`;
        }
        if (summary) summary.textContent = text;
        if (startBtn) startBtn.disabled = !ok;
    },

    // ==================== 开始 / 答题 ====================
    startGame() {
        if (this.state && this.state.timerId) {
            clearInterval(this.state.timerId);
        }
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
            bookEl.textContent = `${book.title} · ${this.scopeLabel(book, this.setup.scopeId)}`;
        }
        this.updateTimerText();
        this.state.timerId = setInterval(() => {
            if (!this.state) return;
            this.state.timerSeconds += 1;
            this.updateTimerText();
        }, 1000);
        this.renderQuestion();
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

    renderQuestion() {
        const st = this.state;
        if (!st) return;
        const q = st.questions[st.index];
        st.answered = false;

        const idxEl = document.getElementById('wordQIndex');
        if (idxEl) idxEl.textContent = st.index + 1;
        const scoreEl = document.getElementById('wordScore');
        if (scoreEl) scoreEl.textContent = st.correct;

        const typeEl = document.getElementById('wordQuestionType');
        const promptEl = document.getElementById('wordPrompt');
        const speakBtn = document.getElementById('wordSpeakBtn');
        const optionsBox = document.getElementById('wordOptions');
        const spellArea = document.getElementById('wordSpellArea');
        const feedback = document.getElementById('wordFeedback');
        const actions = document.getElementById('wordAnswerActions');
        const card = document.getElementById('wordQuestionCard');
        if (card) card.classList.remove('is-correct', 'is-wrong');
        if (feedback) { feedback.textContent = ''; feedback.className = 'word-feedback'; }
        if (actions) actions.style.display = 'none';

        if (this.setup.mode === this.MODE_CHOICE) {
            if (typeEl) typeEl.textContent = '看英文，选中文释义';
            if (promptEl) {
                promptEl.textContent = q.entry.en;
                promptEl.className = 'word-prompt' + (q.entry.en.length > 24 ? ' long' : '') + (q.entry.en.length > 40 ? ' xlong' : '');
            }
            if (speakBtn) {
                speakBtn.style.display = 'inline-flex';
                speakBtn.onclick = () => this.speak(q.entry.en);
            }
            if (spellArea) spellArea.style.display = 'none';
            const spellInputReset = document.getElementById('wordSpellInput');
            if (spellInputReset) spellInputReset.value = '';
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
        } else {
            if (typeEl) typeEl.textContent = '看中文，把英文单词拼完整';
            if (promptEl) {
                promptEl.textContent = q.entry.zh;
                promptEl.className = 'word-prompt zh' + (q.entry.zh.length > 18 ? ' long' : '');
            }
            if (speakBtn) {
                speakBtn.style.display = 'inline-flex';
                speakBtn.title = '听一听这个单词的读音';
                speakBtn.onclick = () => this.speak(q.entry.en);
            }
            if (optionsBox) {
                optionsBox.style.display = 'none';
                optionsBox.innerHTML = '';
            }
            if (spellArea) spellArea.style.display = 'block';
            const hintEl = document.getElementById('wordBlankHint');
            if (hintEl) hintEl.textContent = q.maskInfo.mask;
            const metaEl = document.getElementById('wordBlankMeta');
            if (metaEl) {
                metaEl.textContent = `共 ${q.maskInfo.totalLetters} 个字母 · 已挖空 ${q.maskInfo.hiddenLetters} 个 · ${this.DIFFICULTY_LABELS[this.setup.difficulty].name}`;
            }
            const input = document.getElementById('wordSpellInput');
            if (input) {
                input.value = '';
                input.disabled = false;
                setTimeout(() => input.focus(), 60);
            }
            const submitBtn = document.getElementById('wordSpellSubmitBtn');
            if (submitBtn) submitBtn.disabled = false;
        }
    },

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
            this.setFeedback(true, `✅ 答对了！<strong>${this.escapeHtml(q.entry.en)}</strong> = ${this.escapeHtml(q.entry.zh)}`);
            this.speak(q.entry.en);
        } else {
            this.setFeedback(false, `❌ 正确答案：<strong>${this.escapeHtml(q.entry.zh)}</strong><br><small>${this.escapeHtml(q.entry.en)}</small>`);
        }
        this.showNextButton();
    },

    submitSpelling() {
        if (!this.state || this.state.answered) return;
        const st = this.state;
        if (this.setup.mode !== this.MODE_SPELL) return;
        const input = document.getElementById('wordSpellInput');
        if (!input) return;
        const raw = input.value.trim();
        if (!raw) {
            input.focus();
            return;
        }
        const q = st.questions[st.index];
        const isCorrect = this.normalizeAnswer(raw) === this.normalizeAnswer(q.entry.en);
        st.answered = true;
        input.disabled = true;
        const submitBtn = document.getElementById('wordSpellSubmitBtn');
        if (submitBtn) submitBtn.disabled = true;

        const card = document.getElementById('wordQuestionCard');
        if (card) card.classList.add(isCorrect ? 'is-correct' : 'is-wrong');
        this.recordResult(isCorrect, raw);
        this.playTone(isCorrect);
        if (isCorrect) {
            this.setFeedback(true, `✅ 拼对了！<strong>${this.escapeHtml(q.entry.en)}</strong> = ${this.escapeHtml(q.entry.zh)}`);
            this.speak(q.entry.en);
        } else {
            this.setFeedback(false, `❌ 正确拼写：<strong>${this.escapeHtml(q.entry.en)}</strong><br><small>你写的是：${this.escapeHtml(raw)}</small>`);
            this.speak(q.entry.en);
        }
        this.showNextButton();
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

    setFeedback(ok, html) {
        const el = document.getElementById('wordFeedback');
        if (!el) return;
        el.innerHTML = html;
        el.className = 'word-feedback ' + (ok ? 'ok' : 'bad');
        const card = document.getElementById('wordQuestionCard');
        if (card) card.classList.add(ok ? 'is-correct' : 'is-wrong');
    },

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
        if (st.timerId) clearInterval(st.timerId);
        st.timerId = null;
        const total = st.results.length;
        const correct = st.correct;
        const rate = total ? Math.round((correct / total) * 100) : 0;

        this.hideScreens();
        const el = document.getElementById('wordGameResultScreen');
        if (el) el.style.display = 'flex';
        const setText = (id, text) => {
            const el = document.getElementById(id);
            if (el) el.textContent = text;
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
        if (details) {
            details.innerHTML = `<h3>答题回顾（共 ${st.results.length} 题）</h3>`;
            st.results.forEach((r, i) => {
                const item = document.createElement('div');
                item.className = 'word-review-item ' + (r.isCorrect ? 'ok' : 'bad');
                const ours = r.mode === this.MODE_SPELL
                    ? `<span class="word-review-mask">${this.escapeHtml(r.mask)}</span>`
                    : '';
                const userPart = r.mode === this.MODE_SPELL
                    ? `<span class="word-review-user">你写：${this.escapeHtml(r.userAnswer || '（空）')}</span>`
                    : `<span class="word-review-user">你选：${this.escapeHtml(r.userAnswer)}</span>`;
                item.innerHTML = `
                    <div class="word-review-main">
                        <span class="word-review-no">${i + 1}</span>
                        <span class="word-review-word">${this.escapeHtml(r.en)}</span>
                        ${r.mode === this.MODE_SPELL ? ours : ''}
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

    speak(text) {
        try {
            if (!window.speechSynthesis || !text) return;
            window.speechSynthesis.cancel();
            const utterance = new SpeechSynthesisUtterance(text);
            utterance.lang = 'en-US';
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
                } else if (this.setup.mode === this.MODE_SPELL) {
                    e.preventDefault();
                    this.submitSpelling();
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

function submitWordSpelling() {
    WordGame.submitSpelling();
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

// Node 单元测试支持
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { WordGame };
}