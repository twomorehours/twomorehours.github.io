// 同义词 / 反义词总表（基于教材单词表，按关系聚合、不分册）
const WORD_RELATION_DATA = {
    // 同义词（近义词）组
    synonyms: [
        { words: ['dad', 'father'], note: 'dad 更口语' },
        { words: ['mum', 'mother'], note: 'mum 更口语' },
        { words: ['kid', 'child'], note: 'child 的复数是 children' },
        { words: ['present', 'gift'] },
        { words: ['ill', 'sick'] },
        { words: ['sad', 'unhappy'] },
        { words: ['small', 'tiny', 'little'], note: 'little 多指年龄小，small / tiny 多指体积小' },
        { words: ['great', 'wonderful', 'fantastic', 'amazing'] },
        { words: ['fun', 'funny'], note: 'fun 也可作名词“乐趣”' },
        { words: ['clean', 'tidy'], note: 'tidy 更强调“整齐”' },
        { words: ['famous', 'well-known'] },
        { words: ['daily', 'everyday'] },
        { words: ['strong', 'fit'], note: 'fit 更强调“健壮”' },
        { words: ['difficult', 'hard'], note: 'hard 也可表示“努力地 / 硬的”' },
        { words: ['easy', 'simple'], note: 'simple 更强调“简单、不复杂”' },
        { words: ['like', 'love'], note: 'love 程度更深' },
        { words: ['beautiful', 'nice', 'cute'], note: '都表示“好看 / 美好”，nice 语气更宽泛' },
        { words: ['Hello.', 'Hi.'] },
        { words: ['All right.', 'OK'], note: '都表示“好的 / 可以”' }
    ],
    // 反义词对
    antonyms: [
        { words: ['big', 'small'] },
        { words: ['happy', 'sad'] },
        { words: ['happy', 'unhappy'] },
        { words: ['hot', 'cold'] },
        { words: ['warm', 'cool'] },
        { words: ['fast', 'slow'] },
        { words: ['tall', 'short'] },
        { words: ['long', 'short'] },
        { words: ['heavy', 'light'] },
        { words: ['easy', 'difficult'] },
        { words: ['easy', 'hard'] },
        { words: ['clean', 'dirty'] },
        { words: ['tidy', 'dirty'] },
        { words: ['early', 'late'] },
        { words: ['first', 'last'] },
        { words: ['left', 'right'] },
        { words: ['day', 'night'] },
        { words: ['boy', 'girl'] },
        { words: ['brother', 'sister'] },
        { words: ['dad', 'mum'] },
        { words: ['father', 'mother'] },
        { words: ['buy', 'sell'] },
        { words: ['push', 'pull'] },
        { words: ['sit', 'stand'] },
        { words: ['laugh', 'cry'] },
        { words: ['begin', 'end'] },
        { words: ['in', 'out'] },
        { words: ['on', 'under'] },
        { words: ['in front of', 'behind'] },
        { words: ['yes', 'no'] },
        { words: ['free', 'busy'] },
        { words: ['more', 'less'] },
        { words: ['living', 'non-living'] },
        { words: ['bright', 'dark'] },
        { words: ['put ... on', 'take off'], note: 'put ... on 穿上 / 戴上，take off 脱下' }
    ]
};

// 个别词在单词表里有多个释义，这里固定取与同义/反义关系匹配的释义
const WORD_RELATION_GLOSS = {
    hard: '难的',
    light: '轻的',
    tidy: '整洁的',
    fit: '健壮的',
    first: '第一；首先',
    begin: '开始',
    end: '结尾；结束',
    right: '右边',
    behind: '在……后面',
    child: '孩子（复数 children）',
    late: '迟到；晚的'
};

const WordRelations = {
    data: WORD_RELATION_DATA,
    state: { type: 'all', query: '' },
    index: null,
    _wordMap: {},
    _tabsBound: false,
    _listBound: false,
    audioEl: null,

    buildIndex() {
        if (this.index) return;
        this.index = {};
        if (typeof WORD_BOOKS === 'undefined') return;
        WORD_BOOKS.forEach(book => {
            book.units.forEach(unit => {
                unit.words.forEach(w => {
                    const en = w[0];
                    if (!this.index[en]) {
                        this.index[en] = { en, zh: w[1], audio: w[2] || '', book: book.title };
                    }
                });
            });
        });
    },

    resolve(en) {
        this.buildIndex();
        const base = this.index[en];
        if (!base) return null;
        return {
            en: base.en,
            zh: WORD_RELATION_GLOSS[en] || base.zh,
            audio: base.audio
        };
    },

    groups(type) {
        const keys = type === 'all' ? ['synonyms', 'antonyms'] : [type];
        const out = [];
        keys.forEach(key => {
            (this.data[key] || []).forEach((group, i) => {
                const items = group.words.map(en => this.resolve(en)).filter(Boolean);
                if (items.length >= 2) {
                    out.push({ type: key, items, note: group.note || '', index: i });
                }
            });
        });
        return out;
    },

    stats() {
        const synonyms = this.groups('synonyms');
        const antonyms = this.groups('antonyms');
        const words = new Set();
        [...synonyms, ...antonyms].forEach(g => g.items.forEach(it => words.add(it.en)));
        return { synonyms: synonyms.length, antonyms: antonyms.length, words: words.size };
    },

    missingWords() {
        this.buildIndex();
        const missing = [];
        ['synonyms', 'antonyms'].forEach(key => {
            (this.data[key] || []).forEach(group => {
                group.words.forEach(en => {
                    if (!this.resolve(en)) missing.push(en);
                });
            });
        });
        return [...new Set(missing)];
    },

    show() {
        this.hideWordScreens();
        const screen = document.getElementById('wordRelationsScreen');
        if (screen) screen.style.display = 'flex';
        this.bindTabs();
        this.bindSearch();
        this.bindList();
        this.render();
    },

    hideWordScreens() {
        ['wordGameStartScreen', 'wordListViewScreen', 'wordAnimScreen', 'wordGameScreen', 'wordGameResultScreen'].forEach(id => {
            const el = document.getElementById(id);
            if (el) el.style.display = 'none';
        });
    },

    bindTabs() {
        if (this._tabsBound) return;
        this._tabsBound = true;
        document.querySelectorAll('.rel-tab').forEach(tab => {
            tab.addEventListener('click', () => {
                this.state.type = tab.dataset.type || 'all';
                this.render();
            });
        });
    },

    bindSearch() {
        const input = document.getElementById('relSearch');
        const clear = document.getElementById('relSearchClear');
        if (!input || input.dataset.bound) return;
        input.dataset.bound = '1';
        input.addEventListener('input', () => {
            this.state.query = input.value.trim();
            const box = document.getElementById('relSearchBox');
            if (box) box.classList.toggle('has-query', !!this.state.query);
            this.renderList();
        });
        input.addEventListener('keydown', e => {
            if (e.key === 'Escape') this.clearSearch();
        });
        if (clear) {
            clear.addEventListener('click', () => {
                this.clearSearch();
                input.focus();
            });
        }
    },

    clearSearch() {
        const input = document.getElementById('relSearch');
        const box = document.getElementById('relSearchBox');
        this.state.query = '';
        if (input) input.value = '';
        if (box) box.classList.remove('has-query');
        this.renderList();
    },

    bindList() {
        if (this._listBound) return;
        this._listBound = true;
        const list = document.getElementById('relList');
        if (!list) return;
        list.addEventListener('click', e => {
            const btn = e.target && e.target.closest ? e.target.closest('.rel-word') : null;
            if (!btn) return;
            const item = this._wordMap[btn.dataset.en];
            if (item) this.playWord(item);
        });
    },

    render() {
        const stats = this.stats();
        const synCount = document.getElementById('relSynCount');
        const antCount = document.getElementById('relAntCount');
        if (synCount) synCount.textContent = stats.synonyms;
        if (antCount) antCount.textContent = stats.antonyms;
        document.querySelectorAll('.rel-tab').forEach(tab => {
            tab.classList.toggle('active', tab.dataset.type === this.state.type);
        });
        this.renderList();
    },

    renderList() {
        const list = document.getElementById('relList');
        if (!list) return;
        const q = this.state.query.toLowerCase().trim();
        const all = this.groups(this.state.type);
        const groups = all.filter(g => {
            if (!q) return true;
            return g.items.some(it => it.en.toLowerCase().includes(q) || it.zh.includes(q));
        });
        this._wordMap = {};
        groups.forEach(g => g.items.forEach(it => { this._wordMap[it.en] = it; }));

        const summary = document.getElementById('relSummary');
        if (summary) {
            if (q) {
                summary.textContent = `搜索「${this.state.query}」：找到 ${groups.length} 组关系`;
            } else {
                summary.textContent = `共 ${all.length} 组关系，涉及 ${this.stats().words} 个教材词汇 · 按关系聚合、不分册`;
            }
        }

        if (!groups.length) {
            list.innerHTML = '<div class="rel-empty">没有找到匹配的同义 / 反义关系，换个关键词试试～</div>';
            return;
        }

        list.innerHTML = groups.map(g => {
            const isSyn = g.type === 'synonyms';
            const kind = isSyn ? '同义词' : '反义词';
            const kindClass = isSyn ? 'syn' : 'ant';
            const sep = isSyn ? '≈' : '↔';
            const words = g.items.map(it => `
                <button class="rel-word" data-en="${this.escapeAttr(it.en)}" title="点击听发音">
                    <span class="rel-en">${this.escapeHtml(it.en)}</span>
                    <span class="rel-zh">${this.escapeHtml(it.zh)}</span>
                    <span class="rel-audio">🔊</span>
                </button>`
            ).join(`<span class="rel-sep ${isSyn ? 'is-syn' : 'is-ant'}">${sep}</span>`);
            return `<div class="rel-card rel-${isSyn ? 'syn' : 'ant'}">
                <div class="rel-card-head">
                    <span class="rel-kind ${kindClass}">${kind}</span>
                    ${g.note ? `<span class="rel-note">${this.escapeHtml(g.note)}</span>` : ''}
                </div>
                <div class="rel-words">${words}</div>
            </div>`;
        }).join('');
    },

    playWord(item) {
        if (!item) return;
        if (item.audio) {
            try {
                if (!this.audioEl) this.audioEl = new Audio();
                const el = this.audioEl;
                el.onerror = () => this.fallbackSpeak(item.en);
                el.pause();
                el.currentTime = 0;
                el.src = item.audio;
                const p = el.play();
                if (p && typeof p.catch === 'function') p.catch(() => this.fallbackSpeak(item.en));
                return;
            } catch (e) { /* fall through */ }
        }
        this.fallbackSpeak(item.en);
    },

    fallbackSpeak(text) {
        try {
            if (!window.speechSynthesis || !text) return;
            window.speechSynthesis.cancel();
            const utterance = new SpeechSynthesisUtterance(text);
            utterance.lang = 'en-GB';
            utterance.rate = 0.85;
            window.speechSynthesis.speak(utterance);
        } catch (e) { /* ignore */ }
    },

    stop() {
        if (this.audioEl) {
            try {
                this.audioEl.pause();
                this.audioEl.currentTime = 0;
            } catch (e) { /* ignore */ }
        }
        if (window.speechSynthesis) {
            try { window.speechSynthesis.cancel(); } catch (e) { /* ignore */ }
        }
    },

    escapeHtml(s) {
        return String(s).replace(/[&<>"']/g, c => ({
            '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
        }[c]));
    },

    escapeAttr(s) {
        return this.escapeHtml(s);
    }
};

function openWordRelations() {
    WordRelations.show();
}