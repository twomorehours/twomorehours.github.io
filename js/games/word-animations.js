// 动画词典：常用位置介词 + 常用动作
const WORD_ANIMATION_DATA = {
    prep: [
        { id: 'in', en: 'in', zh: '在……里面' },
        { id: 'on', en: 'on', zh: '在……上面' },
        { id: 'under', en: 'under', zh: '在……下面' },
        { id: 'behind', en: 'behind', zh: '在……后面' },
        { id: 'in-front-of', en: 'in front of', zh: '在……前面' },
        { id: 'next-to', en: 'next to', zh: '在……旁边' },
        { id: 'between', en: 'between', zh: '在……之间' },
        { id: 'over', en: 'over', zh: '在……上方' },
        { id: 'near', en: 'near', zh: '在……附近' }
    ],
    verb: [
        { id: 'push', en: 'push', zh: '推' },
        { id: 'pull', en: 'pull', zh: '拉' },
        { id: 'jump', en: 'jump', zh: '跳' },
        { id: 'run', en: 'run', zh: '跑' },
        { id: 'walk', en: 'walk', zh: '走' },
        { id: 'open', en: 'open', zh: '打开' },
        { id: 'close', en: 'close', zh: '关上' },
        { id: 'eat', en: 'eat', zh: '吃' },
        { id: 'drink', en: 'drink', zh: '喝' },
        { id: 'throw', en: 'throw', zh: '扔' },
        { id: 'catch', en: 'catch', zh: '接住' },
        { id: 'sit', en: 'sit', zh: '坐' },
        { id: 'stand', en: 'stand', zh: '站' },
        { id: 'sleep', en: 'sleep', zh: '睡觉' },
        { id: 'swim', en: 'swim', zh: '游泳' }
    ]
};

const WordAnimations = {
    data: WORD_ANIMATION_DATA,
    state: { cat: 'prep', currentId: null },
    audioEl: null,
    _tabsBound: false,
    _gridBound: false,

    show() {
        this.hideWordScreens();
        const screen = document.getElementById('wordAnimScreen');
        if (screen) screen.style.display = 'flex';
        this.bindTabs();
        this.selectCategory('prep', { silent: true });
        this.bindSpeak();
    },

    hideWordScreens() {
        ['wordGameStartScreen', 'wordListViewScreen', 'wordGameScreen', 'wordGameResultScreen'].forEach(id => {
            const el = document.getElementById(id);
            if (el) el.style.display = 'none';
        });
    },

    bindTabs() {
        if (this._tabsBound) return;
        this._tabsBound = true;
        document.querySelectorAll('.anim-tab').forEach(tab => {
            tab.addEventListener('click', () => {
                this.selectCategory(tab.dataset.cat || 'prep');
            });
        });
    },

    bindSpeak() {
        const btn = document.getElementById('animSpeakBtn');
        if (btn && !btn.dataset.bound) {
            btn.dataset.bound = '1';
            btn.addEventListener('click', () => this.playSound());
        }
    },

    items(cat) {
        return this.data[cat || this.state.cat] || [];
    },

    currentItem() {
        return this.items().find(item => item.id === this.state.currentId) || null;
    },

    selectCategory(cat, opts = {}) {
        const list = this.data[cat] ? cat : 'prep';
        this.state.cat = list;
        const stage = document.getElementById('animStage');
        if (stage) stage.dataset.cat = list;
        document.querySelectorAll('.anim-tab').forEach(tab => {
            tab.classList.toggle('active', tab.dataset.cat === list);
        });
        this.renderGrid();
        const first = this.items()[0];
        if (first) this.selectWord(first.id, { playSound: !opts.silent });
    },

    renderGrid() {
        const grid = document.getElementById('animWordGrid');
        if (!grid) return;
        grid.innerHTML = this.items().map(item => `
            <button class="anim-word-card${item.id === this.state.currentId ? ' active' : ''}" data-id="${this.escapeAttr(item.id)}">
                <span class="anim-card-en">${this.escapeHtml(item.en)}</span>
                <span class="anim-card-zh">${this.escapeHtml(item.zh)}</span>
            </button>
        `).join('');
        if (!this._gridBound) {
            this._gridBound = true;
            grid.addEventListener('click', e => {
                const card = e.target && e.target.closest ? e.target.closest('.anim-word-card') : null;
                if (!card) return;
                this.selectWord(card.dataset.id);
            });
        }
    },

    updateActiveCard() {
        const grid = document.getElementById('animWordGrid');
        if (!grid) return;
        grid.querySelectorAll('.anim-word-card').forEach(card => {
            card.classList.toggle('active', card.dataset.id === this.state.currentId);
        });
    },

    selectWord(id, opts = {}) {
        const item = this.items().find(entry => entry.id === id);
        if (!item) return;
        this.state.currentId = item.id;
        const wordEl = document.getElementById('animWord');
        const zhEl = document.getElementById('animZh');
        const stage = document.getElementById('animStage');
        if (wordEl) wordEl.textContent = item.en;
        if (zhEl) zhEl.textContent = item.zh;
        if (stage) stage.dataset.anim = item.id;
        this.updateActiveCard();
        this.playAnimation();
        if (opts.playSound !== false) this.playSound();
    },

    playAnimation() {
        const stage = document.getElementById('animStage');
        if (!stage) return;
        stage.classList.remove('playing');
        // 强制重排，确保动画可以重复播放
        void stage.offsetWidth;
        stage.classList.add('playing');
    },

    replay() {
        if (!this.currentItem()) return;
        this.playAnimation();
        this.playSound();
    },

    playSound() {
        const item = this.currentItem();
        if (!item) return;
        const src = `audio/anims/${item.id}.mp3`;
        try {
            if (!this.audioEl) this.audioEl = new Audio();
            const el = this.audioEl;
            el.onerror = () => this.fallbackSpeak(item.en);
            el.pause();
            el.currentTime = 0;
            el.src = src;
            const p = el.play();
            if (p && typeof p.catch === 'function') {
                p.catch(() => this.fallbackSpeak(item.en));
            }
        } catch (e) {
            this.fallbackSpeak(item.en);
        }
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
        const stage = document.getElementById('animStage');
        if (stage) stage.classList.remove('playing');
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

function openWordAnimations() {
    WordAnimations.show();
}

function replayWordAnimation() {
    WordAnimations.replay();
}