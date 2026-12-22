// RAZ 绘本阅读：选级别 → 选绘本 → 原文 + 译文 + 重点词汇（D 级另有短语/句型解析）
// 数据来自 js/games/raz-data.js 里的 RAZ_LEVELS
const RazReading = {
    state: {
        levelId: null,
        bookId: null,
        showZh: false,
        bound: false
    },

    levels() {
        return (typeof RAZ_LEVELS !== 'undefined' && Array.isArray(RAZ_LEVELS)) ? RAZ_LEVELS : [];
    },

    level() {
        return this.levels().find(lv => lv.id === this.state.levelId) || null;
    },

    book() {
        const lv = this.level();
        if (!lv) return null;
        return lv.books.find(b => b.id === this.state.bookId) || null;
    },

    esc(s) {
        return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({
            '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
        }[c]));
    },

    // 进入 RAZ 阅读：总是从「选级别」开始
    show() {
        this.stopAudio();
        this.hideOtherScreens();
        this.state.levelId = null;
        this.state.bookId = null;
        this.state.showZh = false;
        const screen = document.getElementById('razScreen');
        if (screen) screen.style.display = 'flex';
        this.bind();
        this.render();
    },

    hide() {
        const screen = document.getElementById('razScreen');
        if (screen) screen.style.display = 'none';
    },

    hideOtherScreens() {
        ['gamesCollectionScreen', 'wordGameStartScreen', 'wordListViewScreen', 'wordRelationsScreen',
            'wordAnimScreen', 'wordGameScreen', 'wordGameResultScreen'].forEach(id => {
            const el = document.getElementById(id);
            if (el) el.style.display = 'none';
        });
    },

    bind() {
        if (this.state.bound) return;
        const app = document.getElementById('razApp');
        if (!app) return;
        this.state.bound = true;
        app.addEventListener('click', (e) => this.onClick(e));
    },

    onClick(e) {
        const el = e.target.closest('[data-raz]');
        if (!el || el.disabled) return;
        const action = el.getAttribute('data-raz');
        if (action === 'level') {
            this.state.levelId = el.getAttribute('data-level');
            this.state.bookId = null;
            this.render();
        } else if (action === 'book') {
            this.state.bookId = el.getAttribute('data-book');
            this.render();
        } else if (action === 'levels') {
            this.state.levelId = null;
            this.state.bookId = null;
            this.render();
        } else if (action === 'books') {
            this.state.bookId = null;
            this.render();
        } else if (action === 'prev') {
            this.stepBook(-1);
        } else if (action === 'next') {
            this.stepBook(1);
        } else if (action === 'toggle-zh') {
            this.toggleZh();
        } else if (action === 'play-word') {
            this.playWord(Number(el.getAttribute('data-wi')));
        }
    },

    scrollTop() {
        const c = document.querySelector('.game-container');
        if (c) c.scrollTop = 0;
        if (window.scrollTo) window.scrollTo(0, 0);
    },

    stepBook(delta) {
        const lv = this.level();
        const b = this.book();
        if (!lv || !b) return;
        const i = lv.books.indexOf(b) + delta;
        if (i < 0 || i >= lv.books.length) return;
        this.state.bookId = lv.books[i].id;
        this.render();
    },

    toggleZh() {
        this.state.showZh = !this.state.showZh;
        document.querySelectorAll('#razApp .raz-lines').forEach(el => {
            el.classList.toggle('hide-zh', !this.state.showZh);
        });
        document.querySelectorAll('#razApp [data-raz="toggle-zh"]').forEach(btn => {
            btn.textContent = this.state.showZh ? '隐藏译文' : '显示译文';
            btn.setAttribute('aria-pressed', this.state.showZh ? 'true' : 'false');
        });
    },

    render() {
        this.stopAudio();
        const app = document.getElementById('razApp');
        if (!app) return;
        if (this.state.levelId && this.state.bookId && this.book()) {
            app.innerHTML = this.renderBook();
        } else if (this.level()) {
            this.state.bookId = null;
            app.innerHTML = this.renderBooks();
        } else {
            this.state.levelId = null;
            this.state.bookId = null;
            app.innerHTML = this.renderLevels();
        }
        this.scrollTop();
    },

    renderLevels() {
        const levels = this.levels();
        if (!levels.length) {
            return '<div class="raz-empty">绘本数据没有加载出来，请刷新页面再试一次。</div>';
        }
        const cards = levels.map(lv => {
            const n = lv.books.length;
            const words = lv.books.reduce((s, b) => s + (b.wordCount || 0), 0);
            const lines = lv.books.reduce((s, b) => s + (b.lines || []).length, 0);
            return `<button class="raz-level-card" type="button" data-raz="level" data-level="${this.esc(lv.id)}">
                <span class="raz-level-letter">${this.esc(lv.id)}</span>
                <span class="raz-level-main">
                    <span class="raz-level-name">${this.esc(lv.name)}</span>
                    <span class="raz-level-desc">${this.esc(lv.intro || '')}</span>
                    <span class="raz-level-meta">${n} 本绘本 · ${lines} 句 · 约 ${words} 词</span>
                </span>
                <span class="raz-level-arrow">开始阅读 →</span>
            </button>`;
        }).join('');
        const total = levels.reduce((s, lv) => s + lv.books.length, 0);
        return `<div class="raz-hero">
            <div class="raz-hero-icon">📖</div>
            <h1>RAZ 绘本阅读</h1>
            <p class="raz-hero-sub">选一本绘本：读原文、看译文，积累重点词汇。</p>
        </div>
        <div class="raz-level-list">${cards}</div>
        <div class="raz-note">目前收录 ${levels.map(lv => this.esc(lv.name)).join('、')}，共 ${total} 本绘本，后续可以按同样的格式继续扩充。</div>`;
    },

    renderBooks() {
        const lv = this.level();
        const books = lv.books;
        const cards = books.map(b => `<button class="raz-book-card" type="button" data-raz="book" data-book="${this.esc(b.id)}">
            <span class="raz-book-cover">
                <span class="raz-book-emoji">${this.esc(b.emoji || '📘')}</span>
                <span class="raz-book-num">${this.esc(b.id)}</span>
            </span>
            <span class="raz-book-title">${this.esc(b.title)}</span>
            <span class="raz-book-zh">${this.esc(b.titleZh || '')}</span>
            <span class="raz-book-meta">
                <span class="raz-chip">${b.wordCount} 词</span>
                ${b.lexile ? `<span class="raz-chip">蓝思 ${this.esc(b.lexile)}</span>` : ''}
            </span>
        </button>`).join('');
        const total = books.reduce((s, b) => s + (b.wordCount || 0), 0);
        return `<div class="raz-topbar">
            <button class="raz-back-btn" type="button" data-raz="levels">← 级别</button>
            <span class="raz-crumb">${this.esc(lv.name)} · ${books.length} 本</span>
        </div>
        <div class="raz-list-head">
            <h1>📚 ${this.esc(lv.name)}书单</h1>
            <p class="raz-list-sub">${books.length} 本 · 约 ${total} 词 · 选一本开始读</p>
        </div>
        <div class="raz-book-grid">${cards}</div>`;
    },

    renderBook() {
        const lv = this.level();
        const books = lv.books;
        const b = this.book();
        const idx = books.indexOf(b);
        const e = (s) => this.esc(s);

        const lines = b.lines.map(l => `<div class="raz-line">
            <p class="raz-line-en">${e(l.en)}</p>
            <p class="raz-line-zh">${e(l.zh)}</p>
        </div>`).join('');

        const words = b.words.map((w, wi) => `<div class="raz-word">
            <div class="raz-word-head">
                <span class="raz-word-en">${e(w.en)}</span>
                <span class="raz-word-pos">${e(w.pos)}</span>
                <button class="raz-word-play" type="button" data-raz="play-word" data-wi="${wi}" aria-label="听 ${e(w.en)} 的读音" title="听读音">🔊</button>
            </div>
            <div class="raz-word-zh">${e(w.zh)}</div>
            ${w.note ? `<div class="raz-word-note">${e(w.note)}</div>` : ''}
        </div>`).join('');

        const phrases = (b.phrases || []).map(p => `<div class="raz-phrase">
            <div class="raz-phrase-en">${e(p.en)}</div>
            <div class="raz-phrase-zh">${e(p.zh)}</div>
            ${p.note ? `<div class="raz-phrase-note">${e(p.note)}</div>` : ''}
        </div>`).join('');
        const phraseSection = b.phrases && b.phrases.length ? `<section class="raz-section">
            <div class="raz-section-head">
                <h2>💬 重点短语 · 句型</h2>
                <span class="raz-section-count">${b.phrases.length} 条</span>
            </div>
            <div class="raz-phrase-list">${phrases}</div>
        </section>` : '';

        return `<div class="raz-topbar">
            <button class="raz-back-btn" type="button" data-raz="books">← ${e(lv.name)}书单</button>
            <span class="raz-crumb">${e(b.id)} / ${books.length}</span>
        </div>
        <header class="raz-book-head">
            <div class="raz-book-cover raz-book-cover-big">
                <span class="raz-book-emoji">${e(b.emoji || '📘')}</span>
                <span class="raz-book-num">${e(b.id)}</span>
            </div>
            <div class="raz-book-head-main">
                <div class="raz-book-kicker">RAZ ${e(lv.name)} · 第 ${idx + 1} 本</div>
                <h1 class="raz-book-title">${e(b.title)}</h1>
                <div class="raz-book-zh">${e(b.titleZh || '')}</div>
                <div class="raz-book-meta">
                    <span class="raz-chip">${b.wordCount} 词</span>
                    ${b.lexile ? `<span class="raz-chip">蓝思 ${e(b.lexile)}</span>` : ''}
                    <span class="raz-chip">${b.lines.length} 句</span>
                </div>
            </div>
        </header>
        <section class="raz-section">
            <div class="raz-section-head">
                <h2>📖 原文 · 译文</h2>
                <button class="raz-toggle" type="button" data-raz="toggle-zh" aria-pressed="${this.state.showZh}">${this.state.showZh ? '隐藏译文' : '显示译文'}</button>
            </div>
            <div class="raz-lines${this.state.showZh ? '' : ' hide-zh'}">${lines}</div>
        </section>
        <section class="raz-section">
            <div class="raz-section-head">
                <h2>🔤 重点词汇</h2>
                <span class="raz-section-count">${b.words.length} 个 · 点 🔊 听读音</span>
            </div>
            <div class="raz-word-grid">${words}</div>
        </section>
        ${phraseSection}
        <div class="raz-pager">
            <button class="raz-pager-btn" type="button" data-raz="prev" ${idx === 0 ? 'disabled' : ''}>← 上一本</button>
            <span class="raz-pager-count">${e(b.id)} / ${books.length}</span>
            <button class="raz-pager-btn" type="button" data-raz="next" ${idx === books.length - 1 ? 'disabled' : ''}>下一本 →</button>
        </div>`;
    },

    // 返回游戏合集时清掉停留的绘本状态
    stop() {
        this.stopAudio();
        this.state.levelId = null;
        this.state.bookId = null;
        this.state.showZh = false;
    },

    // 播放重点词汇预生成读音；缺失或播放失败时回退到浏览器语音合成
    playWord(index) {
        const b = this.book();
        if (!b) return;
        const w = b.words[index];
        if (!w) return;
        this.stopAudio();
        if (w.audio) {
            try {
                if (!this._audioEl) this._audioEl = new Audio();
                const el = this._audioEl;
                el.onerror = () => this.speak(w.en);
                el.pause();
                el.currentTime = 0;
                el.src = w.audio;
                el.playbackRate = 1;
                const p = el.play();
                if (p && typeof p.catch === 'function') p.catch(() => this.speak(w.en));
                return;
            } catch (e) {
                /* fall through to speech synthesis */
            }
        }
        this.speak(w.en);
    },

    stopAudio() {
        if (this._audioEl) {
            try {
                this._audioEl.pause();
                this._audioEl.currentTime = 0;
            } catch (e) { /* ignore */ }
        }
        if (window.speechSynthesis) {
            try { window.speechSynthesis.cancel(); } catch (e) { /* ignore */ }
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
    }
};

function openRazReading() {
    RazReading.show();
}
