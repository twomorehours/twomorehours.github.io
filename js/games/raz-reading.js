// RAZ 绘本阅读：选级别 → 选绘本 → 原文 + 译文 + 重点词汇（D 级另有短语/句型解析）
// 级别索引来自 js/games/raz-data/index.js，各级别书单按需加载
const RazReading = {
    HOLD_MS: 500,

    state: {
        levelId: null,
        loadingLevelId: null,
        levelError: '',
        bookId: null,
        showZh: false,
        bound: false,
        query: '',
        pickedId: null,
        rolling: false,
        playingLine: -1,
        playingTitle: null,
        readingAll: false,
        readAllBookId: null
    },

    _levelPromises: Object.create(null),

    isLevelLoaded(lv) {
        if (!lv) return false;
        if (lv.loaded === true) return true;
        if (lv.loaded === false) return false;
        return Array.isArray(lv.books) && lv.books.length > 0;
    },

    loadLevel(levelId) {
        const lv = this.levels().find(x => x.id === levelId);
        if (!lv) return Promise.reject(new Error('未知级别：' + levelId));
        if (this.isLevelLoaded(lv)) return Promise.resolve(lv);
        if (!lv.file) return Promise.reject(new Error('缺少级别数据文件：' + levelId));
        if (this._levelPromises[levelId]) return this._levelPromises[levelId];
        const loader = (typeof GamesCollection !== 'undefined' && typeof GamesCollection.loadScript === 'function')
            ? GamesCollection.loadScript(lv.file)
            : new Promise((resolve, reject) => {
                const s = document.createElement('script');
                s.src = lv.file;
                s.async = false;
                s.onload = () => resolve();
                s.onerror = () => {
                    if (s.parentNode) s.parentNode.removeChild(s);
                    reject(new Error('加载级别数据失败：' + lv.file));
                };
                document.head.appendChild(s);
            });
        const promise = loader.then(() => {
            if (!this.isLevelLoaded(lv)) {
                throw new Error('级别数据未注册：' + levelId);
            }
            return lv;
        }).catch(err => {
            delete this._levelPromises[levelId];
            throw err;
        });
        this._levelPromises[levelId] = promise;
        return promise;
    },

    async selectLevel(levelId) {
        const lv = this.levels().find(x => x.id === levelId);
        if (!lv) return;
        this.cancelRandom();
        this.state.levelError = '';
        if (this.isLevelLoaded(lv)) {
            this.state.loadingLevelId = null;
            this.state.levelId = levelId;
            this.state.bookId = null;
            this.state.query = '';
            this.state.pickedId = null;
            this.render();
            return;
        }
        this.state.loadingLevelId = levelId;
        this.syncLevelLoadingUi();
        try {
            await this.loadLevel(levelId);
            if (this.state.loadingLevelId !== levelId) return;
            this.state.loadingLevelId = null;
            this.state.levelId = levelId;
            this.state.bookId = null;
            this.state.query = '';
            this.state.pickedId = null;
            this.render();
        } catch (err) {
            console.error(err);
            if (this.state.loadingLevelId !== levelId) return;
            this.state.loadingLevelId = null;
            this.state.levelError = `${lv.name}加载失败，请检查网络后重试`;
            this.syncLevelLoadingUi();
        }
    },

    syncLevelLoadingUi() {
        document.querySelectorAll('#razApp [data-raz="level"]').forEach(btn => {
            const on = btn.getAttribute('data-level') === this.state.loadingLevelId;
            btn.classList.toggle('is-loading', on);
            btn.setAttribute('aria-busy', on ? 'true' : 'false');
        });
        const err = document.getElementById('razLevelError');
        if (err) {
            err.textContent = this.state.levelError || '';
            err.hidden = !this.state.levelError;
        }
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
        this.cancelHold();
        this.clearUkTag();
        this.stopAudio();
        this.cancelRandom();
        this.hideOtherScreens();
        this.state.levelId = null;
        this.state.loadingLevelId = null;
        this.state.levelError = '';
        this.state.bookId = null;
        this.state.showZh = false;
        this.state.query = '';
        this.state.pickedId = null;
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
        app.addEventListener('input', (e) => this.onInput(e));
        // 抽签浮层打开时，不让滚轮 / 触摸拖动把底下的书单滚来滚去
        app.addEventListener('wheel', (e) => {
            if (this.rollOpen()) e.preventDefault();
        }, { passive: false });
        app.addEventListener('touchmove', (e) => {
            if (this.rollOpen()) e.preventDefault();
        }, { passive: false });
        // 美音 / 英音：单击播美音，按住 0.5 秒播英音（只有挂了美音的书才会进入这里）
        app.addEventListener('pointerdown', (e) => this.onPointerDown(e));
        app.addEventListener('pointerup', (e) => this.onPointerUp(e));
        app.addEventListener('pointercancel', (e) => this.onPointerCancel(e));
        app.addEventListener('pointerout', (e) => this.onPointerOut(e));
        app.addEventListener('contextmenu', (e) => {
            const btn = e.target && e.target.closest ? e.target.closest('.raz-us-btn') : null;
            if (btn) e.preventDefault();
        });
        document.addEventListener('keydown', (e) => {
            if ((e.key === 'Escape' || e.key === 'Esc') && this.rollOpen()) this.closeRoll(true);
        });
        // 书单卡片由 <button> 改为可嵌入标题朗读按钮的 role="button" 容器，这里补上键盘激活
        app.addEventListener('keydown', (e) => {
            const t = e.target;
            if ((e.key === 'Enter' || e.key === ' ' || e.key === 'Spacebar') && t && t.classList &&
                t.classList.contains('raz-book-card') && t.getAttribute('data-raz') === 'book') {
                e.preventDefault();
                t.click();
            }
        });
    },

    onClick(e) {
        if (this._suppressClickUntil && Date.now() <= this._suppressClickUntil) {
            this._suppressClickUntil = 0;
            e.preventDefault();
            e.stopPropagation();
            return;
        }
        if (e.target && e.target.id === 'razRollOverlay') {
            this.closeRoll(true);
            return;
        }
        const el = e.target.closest('[data-raz]');
        if (!el || el.disabled) return;
        const action = el.getAttribute('data-raz');
        if (action === 'level') {
            this.selectLevel(el.getAttribute('data-level'));
        } else if (action === 'book') {
            if (this.state.rolling) return;
            this.state.bookId = el.getAttribute('data-book');
            this.render();
        } else if (action === 'levels') {
            this.cancelRandom();
            this.state.levelId = null;
            this.state.loadingLevelId = null;
            this.state.levelError = '';
            this.state.bookId = null;
            this.state.query = '';
            this.state.pickedId = null;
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
        } else if (action === 'play-title') {
            this.leaveReadAll();
            this.playTitle(el.getAttribute('data-book'));
        } else if (action === 'play-word') {
            this.leaveReadAll();
            this.playWord(Number(el.getAttribute('data-wi')));
        } else if (action === 'play-line') {
            this.leaveReadAll();
            this.playLine(Number(el.getAttribute('data-li')));
        } else if (action === 'read-all') {
            this.toggleReadAll(el.getAttribute('data-book'));
        } else if (action === 'random') {
            this.pickRandom();
        } else if (action === 'roll-start') {
            this.startPickedBook();
        } else if (action === 'roll-again') {
            this.pickRandom();
        } else if (action === 'roll-close') {
            this.closeRoll(true);
        } else if (action === 'clear-search') {
            this.clearSearch();
        }
    },

    onInput(e) {
        if (e.target && e.target.id === 'razSearchInput') {
            this.state.query = e.target.value;
            this.applyFilter();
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

    // ---------- 书单搜索 / 随机选一本 ----------
    // 模糊匹配：忽略大小写和空格，先找连续子串，再找按顺序出现的字符（如输入 ttl 也能匹配 Turtle）
    normSearch(s) {
        return String(s == null ? '' : s).toLowerCase().replace(/[\s\u3000]+/g, '');
    },

    fuzzyMatch(query, haystack) {
        const q = this.normSearch(query);
        if (!q) return true;
        const text = String(haystack == null ? '' : haystack).toLowerCase();
        if (this.normSearch(text).includes(q)) return true;
        let i = 0;
        for (let k = 0; k < text.length && i < q.length; k++) {
            if (text[k] === q[i]) i++;
        }
        return i === q.length;
    },

    bookMatches(b, query) {
        return this.fuzzyMatch(query, b.title) || this.fuzzyMatch(query, b.titleZh) || this.fuzzyMatch(query, b.id);
    },

    applyFilter() {
        const lv = this.level();
        const grid = document.getElementById('razBookGrid');
        if (!lv || !grid) return;
        const q = (this.state.query || '').trim();
        let shown = 0;
        grid.querySelectorAll('.raz-book-card').forEach(card => {
            const b = lv.books.find(x => x.id === card.getAttribute('data-book'));
            const ok = !q || (b && this.bookMatches(b, q));
            card.hidden = !ok;
            if (ok) shown++;
        });
        const sub = document.getElementById('razListSub');
        if (sub) sub.textContent = q ? `找到 ${shown} 本和「${q}」相关的绘本` : (sub.getAttribute('data-default') || sub.textContent);
        const clear = document.getElementById('razSearchClear');
        if (clear) clear.hidden = !q;
        const empty = document.getElementById('razSearchEmpty');
        if (empty) {
            empty.hidden = !(q && shown === 0);
            const et = document.getElementById('razSearchEmptyText');
            if (et) et.textContent = q ? `没有找到和「${q}」匹配的绘本` : '没有找到匹配的绘本';
        }
    },

    clearSearch() {
        this.state.query = '';
        const input = document.getElementById('razSearchInput');
        if (input) {
            input.value = '';
            input.focus();
        }
        this.applyFilter();
    },

    cancelRandom() {
        if (this._rollTimer) {
            clearTimeout(this._rollTimer);
            this._rollTimer = null;
        }
        this.state.rolling = false;
    },

    // 随机选一本：弹出一张「抽签卡」轮转候选绘本 → 减速 → 定格 → 开始阅读 / 再抽一本。
    // 全程不动书单的滚动位置；抽签结果用浮层展示，所以高亮永远看得见，页面也不会上下跳。
    pickRandom() {
        if (this.state.rolling) return;
        const lv = this.level();
        if (!lv) return;
        const cards = Array.from(document.querySelectorAll('#razApp .raz-book-card')).filter(c => !c.hidden);
        const status = document.getElementById('razRandomStatus');
        if (!cards.length) {
            if (status) {
                status.hidden = false;
                status.textContent = '没有可抽取的绘本，先换个搜索词试试';
            }
            return;
        }
        const candidates = cards.map(c => lv.books.find(b => b.id === c.getAttribute('data-book'))).filter(Boolean);
        let pool = candidates;
        if (candidates.length > 1 && this.state.pickedId) {
            const rest = candidates.filter(b => b.id !== this.state.pickedId);
            if (rest.length) pool = rest;
        }
        const target = pool[Math.floor(Math.random() * pool.length)];
        const targetId = target.id;
        this.cancelRandom();
        this.state.pickedId = null;
        document.querySelectorAll('#razApp .raz-book-card.is-picked').forEach(c => c.classList.remove('is-picked'));
        const reduce = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

        this.state.rolling = true;
        const btn = document.getElementById('razRandomBtn');
        if (btn) {
            btn.disabled = true;
            btn.classList.add('is-rolling');
            btn.textContent = '🎲 正在挑选…';
        }
        if (status) {
            status.hidden = false;
            status.textContent = '🎲 正在挑选绘本…';
        }
        const overlay = document.getElementById('razRollOverlay');
        if (overlay) overlay.hidden = false;
        const actions = document.getElementById('razRollActions');
        if (actions) actions.hidden = true;
        const slot = document.getElementById('razRollSlot');
        if (slot) slot.classList.add('is-rolling');
        const tip = document.getElementById('razRollTip');
        if (tip) tip.textContent = '正在挑选…';

        if (reduce) {
            this.finishRandom(targetId);
            return;
        }

        const delays = [50, 50, 55, 60, 65, 75, 85, 100, 120, 145, 175, 215, 260, 320, 390, 480];
        let step = 0;
        let prevId = null;
        const tick = () => {
            this._rollTimer = null;
            if (!this.state.rolling) return;
            let cand;
            if (step === delays.length - 1) {
                cand = target;
            } else {
                do { cand = candidates[Math.floor(Math.random() * candidates.length)]; }
                while (candidates.length > 1 && cand.id === prevId);
            }
            this.showRollCandidate(cand);
            prevId = cand.id;
            step++;
            if (step < delays.length) {
                this._rollTimer = setTimeout(tick, delays[step - 1]);
            } else {
                this._rollTimer = setTimeout(() => this.finishRandom(targetId), 90);
            }
        };
        tick();
    },

    // 把一本绘本的封面 emoji / 编号 / 书名填进抽签卡
    showRollCandidate(b) {
        const put = (id, text) => {
            const el = document.getElementById(id);
            if (el) el.textContent = text == null ? '' : String(text);
        };
        put('razRollEmoji', b.emoji || '📘');
        put('razRollId', b.id);
        put('razRollTitle', b.title);
        put('razRollZh', b.titleZh || '');
    },

    rollOpen() {
        const o = document.getElementById('razRollOverlay');
        return !!(o && !o.hidden);
    },

    finishRandom(bookId) {
        this.cancelRandom();
        const lv = this.level();
        if (!lv) return;
        const b = lv.books.find(x => x.id === bookId);
        if (!b) return;
        this.state.pickedId = bookId;
        document.querySelectorAll('#razApp .raz-book-card.is-rolling').forEach(c => c.classList.remove('is-rolling'));
        const card = document.querySelector(`#razApp .raz-book-card[data-book="${bookId}"]`);
        if (card) card.classList.add('is-picked');
        this.showRollCandidate(b);
        const overlay = document.getElementById('razRollOverlay');
        if (overlay) overlay.hidden = false;
        const slot = document.getElementById('razRollSlot');
        if (slot) slot.classList.remove('is-rolling');
        const tip = document.getElementById('razRollTip');
        if (tip) tip.textContent = '🎯 就选这本！';
        const actions = document.getElementById('razRollActions');
        if (actions) actions.hidden = false;
        const btn = document.getElementById('razRandomBtn');
        if (btn) {
            btn.disabled = false;
            btn.classList.remove('is-rolling');
            btn.textContent = '🎲 再抽一本';
        }
        const status = document.getElementById('razRandomStatus');
        if (status) {
            status.hidden = false;
            status.textContent = `🎯 就选这本：${b.id}《${b.title}》${b.titleZh ? ' · ' + b.titleZh : ''} — 点卡片开始阅读`;
        }
        const startBtn = document.getElementById('razRollStart');
        if (startBtn) {
            try { startBtn.focus({ preventScroll: true }); } catch (e) { /* ignore */ }
        }
    },

    // 关闭抽签浮层。只有「关闭 / 点遮罩 / Esc」这种要看书单的动作，才在选完之后滚到选中的卡片；
    // 点「开始阅读」直接进阅读页（render 会把滚动位置归零），不滚动书单。
    closeRoll(scrollToPick) {
        this.cancelRandom();
        const overlay = document.getElementById('razRollOverlay');
        if (overlay) overlay.hidden = true;
        const slot = document.getElementById('razRollSlot');
        if (slot) slot.classList.remove('is-rolling');
        if (!scrollToPick || !this.state.pickedId) return;
        const card = document.querySelector(`#razApp .raz-book-card[data-book="${this.state.pickedId}"]`);
        if (!card) return;
        const r = card.getBoundingClientRect();
        const vh = window.innerHeight || document.documentElement.clientHeight || 0;
        if (r.top < 0 || r.bottom > vh) {
            try { card.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
            catch (e) { card.scrollIntoView(); }
        }
    },

    startPickedBook() {
        if (!this.state.pickedId) return;
        this.closeRoll(false);
        this.state.bookId = this.state.pickedId;
        this.render();
    },

    render() {
        this.cancelRandom();
        this.stopAudio();
        const app = document.getElementById('razApp');
        if (!app) return;
        if (this.state.levelId && this.state.bookId && this.book()) {
            app.innerHTML = this.renderBook();
            this.prefetchBookAudio(this.book());
        } else if (this.level() && this.isLevelLoaded(this.level())) {
            this.cancelPrefetch();
            this.state.bookId = null;
            app.innerHTML = this.renderBooks();
            this.applyFilter();
        } else {
            this.cancelPrefetch();
            this.state.levelId = null;
            this.state.bookId = null;
            app.innerHTML = this.renderLevels();
        }
        this.scrollTop();
    },

    // ===== 整本预取 =====
    // 进入阅读页后，后台把这本书的标题 / 全部行 / 全部词音频（美音在前、英音在后）下载成 blob；
    // 点击 🔊 时优先用已预取好的 blob URL，不用再等网络。翻书或离开阅读页时释放。
    prefetchAudioUrls(b) {
        const urls = [];
        const seen = new Set();
        const add = (u) => { if (u && !seen.has(u)) { seen.add(u); urls.push(u); } };
        add(b.titleAudioUs);
        b.lines.forEach(l => add(l.audioUs));
        b.words.forEach(w => add(w.audioUs));
        add(b.titleAudio);
        b.lines.forEach(l => add(l.audio));
        b.words.forEach(w => add(w.audio));
        return urls;
    },

    prefetchedAudioSrc(src) {
        const map = this._audioBlobUrls;
        return (map && map.get(src)) || src;
    },

    // 把当前预取进度画到阅读页顶部的进度条上
    syncPrefetchUi() {
        const bar = document.getElementById('razPrefetch');
        if (!bar) return;
        const total = this._prefetchTotal || 0;
        const done = Math.min(this._prefetchDone || 0, total);
        const pct = total ? Math.round(done / total * 100) : 0;
        const fill = document.getElementById('razPrefetchFill');
        const count = document.getElementById('razPrefetchCount');
        const label = document.getElementById('razPrefetchLabel');
        const track = bar.querySelector('.raz-prefetch-track');
        const finished = total > 0 && done >= total;
        if (fill) fill.style.width = pct + '%';
        if (count) count.textContent = done + '/' + total;
        if (track) track.setAttribute('aria-valuenow', String(pct));
        if (label) label.textContent = finished ? '✅ 整本音频已就绪' : '🎧 正在预取整本音频…';
        bar.classList.toggle('is-done', finished);
        bar.hidden = false;
        if (finished && !this._prefetchHideTimer) {
            const token = this._prefetchToken;
            this._prefetchHideTimer = setTimeout(() => {
                this._prefetchHideTimer = 0;
                if (token !== this._prefetchToken) return;
                const el = document.getElementById('razPrefetch');
                if (el) el.hidden = true;
            }, 900);
        }
    },

    cancelPrefetch() {
        this._prefetchToken = (this._prefetchToken || 0) + 1;
        if (this._prefetchTimer) {
            clearTimeout(this._prefetchTimer);
            this._prefetchTimer = 0;
        }
        if (this._prefetchHideTimer) {
            clearTimeout(this._prefetchHideTimer);
            this._prefetchHideTimer = 0;
        }
        if (this._prefetchControllers && this._prefetchControllers.length) {
            this._prefetchControllers.forEach(c => { try { c.abort(); } catch (e) { /* ignore */ } });
        }
        this._prefetchControllers = [];
        if (this._audioBlobUrls && this._audioBlobUrls.size) {
            this._audioBlobUrls.forEach(u => { try { URL.revokeObjectURL(u); } catch (e) { /* ignore */ } });
        }
        this._audioBlobUrls = new Map();
        this._audioBlobToSrc = new Map();
        this._prefetchTotal = 0;
        this._prefetchDone = 0;
        const bar = document.getElementById('razPrefetch');
        if (bar) bar.hidden = true;
    },

    prefetchBookAudio(b) {
        this.cancelPrefetch();
        if (!b || typeof fetch !== 'function' || typeof URL === 'undefined' || typeof URL.createObjectURL !== 'function') return;
        const token = this._prefetchToken;
        const urls = this.prefetchAudioUrls(b);
        if (!urls.length) return;
        this._prefetchTotal = urls.length;
        this._prefetchDone = 0;
        this.syncPrefetchUi();
        // 稍等一拍再开始：快速连续翻书时只预取最后停下来的那本
        this._prefetchTimer = setTimeout(() => {
            this._prefetchTimer = 0;
            if (token !== this._prefetchToken) return;
            let next = 0;
            const CONCURRENCY = 4;
            const pump = () => {
                if (token !== this._prefetchToken || next >= urls.length) return;
                const url = urls[next++];
                let ctrl = null;
                if (typeof AbortController !== 'undefined') {
                    ctrl = new AbortController();
                    this._prefetchControllers.push(ctrl);
                }
                fetch(url, ctrl ? { signal: ctrl.signal } : undefined)
                    .then(res => {
                        if (!res.ok) throw new Error('HTTP ' + res.status);
                        return res.blob();
                    })
                    .then(blob => {
                        if (token !== this._prefetchToken || this._audioBlobUrls.has(url)) return;
                        const blobUrl = URL.createObjectURL(blob);
                        this._audioBlobUrls.set(url, blobUrl);
                        this._audioBlobToSrc.set(blobUrl, new URL(url, location.href).href);
                    })
                    .catch(() => { /* 预取失败就继续用原 URL 正常请求，不影响播放 */ })
                    .then(() => {
                        if (token !== this._prefetchToken) return;
                        this._prefetchDone = (this._prefetchDone || 0) + 1;
                        this.syncPrefetchUi();
                        pump();
                    });
            };
            for (let i = 0; i < Math.min(CONCURRENCY, urls.length); i++) pump();
        }, 80);
    },

    renderLevels() {
        const levels = this.levels();
        if (!levels.length) {
            return '<div class="raz-empty">绘本数据没有加载出来，请刷新页面再试一次。</div>';
        }
        const cards = levels.map(lv => {
            const loaded = this.isLevelLoaded(lv);
            const n = typeof lv.bookCount === 'number' ? lv.bookCount : (lv.books || []).length;
            const words = typeof lv.wordCount === 'number'
                ? lv.wordCount
                : (lv.books || []).reduce((s, b) => s + (b.wordCount || 0), 0);
            const lines = typeof lv.lineCount === 'number'
                ? lv.lineCount
                : (lv.books || []).reduce((s, b) => s + (b.lines || []).length, 0);
            const hasPhrases = typeof lv.hasPhrases === 'boolean'
                ? lv.hasPhrases
                : (lv.books || []).some(b => (b.phrases || []).length > 0);
            const loading = this.state.loadingLevelId === lv.id;
            return `<button class="raz-level-card${loading ? ' is-loading' : ''}" type="button" data-raz="level" data-level="${this.esc(lv.id)}"${loading ? ' aria-busy="true"' : ''}${loaded ? ' data-loaded="1"' : ''}>
                <span class="raz-level-top">
                    <span class="raz-level-letter">${this.esc(lv.id)}</span>${hasPhrases ? '<span class="raz-level-tag">含短语</span>' : ''}
                </span>
                <span class="raz-level-name">${this.esc(lv.name)}</span>
                <span class="raz-level-meta">${n} 本<span class="raz-level-stats"> · ${lines} 行 · ${words} 词</span></span>
            </button>`;
        }).join('');
        const total = levels.reduce((s, lv) => s + (typeof lv.bookCount === 'number' ? lv.bookCount : (lv.books || []).length), 0);
        return `<div class="raz-hero">
            <div class="raz-hero-icon">📖</div>
            <h1>RAZ 绘本阅读</h1>
            <p class="raz-hero-sub">选一本绘本：读原文、看译文，积累重点词汇。</p>
        </div>
        <p class="raz-level-tip">aa–C 级：原文、译文、重点词汇　｜　D–J 级：另有重点短语 · 句型</p>
        <div class="raz-level-list">${cards}</div>
        <p class="raz-level-error" id="razLevelError" role="alert"${this.state.levelError ? '' : ' hidden'}>${this.esc(this.state.levelError || '')}</p>
        <div class="raz-note">目前收录 ${levels.map(lv => this.esc(lv.name)).join('、')}，共 ${total} 本绘本，后续可以按同样的格式继续扩充。</div>`;
    },

    renderBooks() {
        const lv = this.level();
        const books = lv.books;
        const q = this.state.query || '';
        const picked = this.state.pickedId ? books.find(b => b.id === this.state.pickedId) : null;
        const cards = books.map(b => `<div class="raz-book-card${this.state.pickedId === b.id ? ' is-picked' : ''}" role="button" tabindex="0" data-raz="book" data-book="${this.esc(b.id)}">
            <span class="raz-pick-badge">🎯 随机选中</span>
            <span class="raz-book-cover">
                <span class="raz-book-emoji">${this.esc(b.emoji || '📘')}</span>
                <span class="raz-book-num">${this.esc(b.id)}</span>
            </span>
            <span class="raz-book-title-row">
                <span class="raz-book-title">${this.esc(b.title)}</span>
                <button class="raz-title-play raz-title-play-sm${b.titleAudioUs ? ' raz-us-btn' : ''}" type="button" data-raz="play-title" data-book="${this.esc(b.id)}" data-title="${this.esc(b.title)}"${b.titleAudioUs ? ' data-us="1"' : ''} aria-label="朗读标题：${this.esc(b.title)}" title="${b.titleAudioUs ? '单击听美音，按住 0.5 秒听英音' : '朗读标题'}">🔊</button>
            </span>
            <span class="raz-book-zh">${this.esc(b.titleZh || '')}</span>
            <span class="raz-book-meta">
                <span class="raz-chip">${b.wordCount} 词</span>
                ${b.lexile ? `<span class="raz-chip">蓝思 ${this.esc(b.lexile)}</span>` : ''}
            </span>
            <div class="raz-book-actions">
                <button class="raz-read-all-btn raz-read-all-btn-sm" type="button" data-raz="read-all" data-book="${this.esc(b.id)}" data-title="${this.esc(b.title)}" aria-label="读全本：${this.esc(b.title)}" aria-pressed="false" title="从书名开始，连续朗读整本绘本">🔊 读全本</button>
            </div>
        </div>`).join('');
        const total = books.reduce((s, b) => s + (b.wordCount || 0), 0);
        const subDefault = `${books.length} 本 · 约 ${total} 词 · 选一本开始读`;
        const pickText = picked
            ? `🎯 就选这本：${this.esc(picked.id)}《${this.esc(picked.title)}》${picked.titleZh ? ' · ' + this.esc(picked.titleZh) : ''} — 点卡片开始阅读`
            : '';
        return `<div class="raz-topbar">
            <button class="raz-back-btn" type="button" data-raz="levels">← 级别</button>
            <span class="raz-crumb">${this.esc(lv.name)} · ${books.length} 本</span>
        </div>
        <div class="raz-list-head">
            <h1>📚 ${this.esc(lv.name)}书单</h1>
            <p class="raz-list-sub" id="razListSub" data-default="${this.esc(subDefault)}">${this.esc(subDefault)}</p>
        </div>
        <div class="raz-tools">
            <div class="raz-search-box">
                <span class="raz-search-icon" aria-hidden="true">🔍</span>
                <input class="raz-search-input" id="razSearchInput" type="search" value="${this.esc(q)}" placeholder="搜索绘本名（中文 / 英文 / 编号）" aria-label="搜索绘本" autocomplete="off" spellcheck="false" enterkeyhint="search">
                <button class="raz-search-clear" id="razSearchClear" type="button" data-raz="clear-search" aria-label="清空搜索"${q ? '' : ' hidden'}>✕</button>
            </div>
            <button class="raz-random-btn" id="razRandomBtn" type="button" data-raz="random">🎲 ${picked ? '再抽一本' : '随机选一本'}</button>
        </div>
        <div class="raz-random-status" id="razRandomStatus"${picked ? '' : ' hidden'}>${pickText}</div>
        <div class="raz-book-grid" id="razBookGrid">${cards}</div>
        <div class="raz-search-empty" id="razSearchEmpty"${q ? '' : ' hidden'}>
            <div class="raz-search-empty-icon" aria-hidden="true">🔍</div>
            <p class="raz-search-empty-text" id="razSearchEmptyText">没有找到匹配的绘本</p>
            <p class="raz-search-empty-sub">试试更短的关键词：英文书名、中文书名或编号都可以</p>
            <button class="raz-search-empty-btn" type="button" data-raz="clear-search">查看全部 ${books.length} 本</button>
        </div>
        <div class="raz-roll-overlay" id="razRollOverlay" hidden>
            <div class="raz-roll-panel" role="dialog" aria-modal="true" aria-label="随机选一本">
                <button class="raz-roll-x" type="button" data-raz="roll-close" aria-label="关闭抽签">✕</button>
                <div class="raz-roll-kicker"><span aria-hidden="true">🎲</span> 随机选一本</div>
                <div class="raz-roll-slot" id="razRollSlot">
                    <span class="raz-roll-emoji" id="razRollEmoji" aria-hidden="true">📘</span>
                    <span class="raz-roll-id" id="razRollId">--</span>
                    <div class="raz-roll-title" id="razRollTitle"></div>
                    <div class="raz-roll-zh" id="razRollZh"></div>
                </div>
                <p class="raz-roll-tip" id="razRollTip" role="status" aria-live="polite">正在挑选…</p>
                <div class="raz-roll-actions" id="razRollActions" hidden>
                    <button class="raz-roll-start" id="razRollStart" type="button" data-raz="roll-start">📖 开始阅读</button>
                    <button class="raz-roll-again" id="razRollAgain" type="button" data-raz="roll-again">🎲 再抽一本</button>
                </div>
            </div>
        </div>`;
    },

    renderBook() {
        const lv = this.level();
        const books = lv.books;
        const b = this.book();
        const idx = books.indexOf(b);
        const e = (s) => this.esc(s);

        const lines = b.lines.map((l, li) => `<div class="raz-line" data-li="${li}">
            <div class="raz-line-head">
                <p class="raz-line-en">${e(l.en)}</p>
                <button class="raz-line-play${l.audioUs ? ' raz-us-btn' : ''}" type="button" data-raz="play-line" data-li="${li}"${l.audioUs ? ' data-us="1"' : ''} aria-label="朗读：${e(l.en)}" title="${l.audioUs ? '单击听美音，按住 0.5 秒听英音' : '朗读整行'}">🔊</button>
            </div>
            <p class="raz-line-zh">${e(l.zh)}</p>
        </div>`).join('');

        const words = b.words.map((w, wi) => `<div class="raz-word">
            <div class="raz-word-head">
                <span class="raz-word-en">${e(w.en)}</span>
                <span class="raz-word-pos">${e(w.pos)}</span>
                <button class="raz-word-play${w.audioUs ? ' raz-us-btn' : ''}" type="button" data-raz="play-word" data-wi="${wi}"${w.audioUs ? ' data-us="1"' : ''} aria-label="听 ${e(w.en)} 的读音" title="${w.audioUs ? '单击听美音，按住 0.5 秒听英音' : '听读音'}">🔊</button>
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
                <div class="raz-book-title-row">
                    <h1 class="raz-book-title">${e(b.title)}</h1>
                    <button class="raz-title-play${b.titleAudioUs ? ' raz-us-btn' : ''}" type="button" data-raz="play-title" data-book="${e(b.id)}" data-title="${e(b.title)}"${b.titleAudioUs ? ' data-us="1"' : ''} aria-label="朗读标题：${e(b.title)}" title="${b.titleAudioUs ? '单击听美音，按住 0.5 秒听英音' : '朗读标题'}">🔊</button>
                </div>
                <div class="raz-book-zh">${e(b.titleZh || '')}</div>
                <div class="raz-book-meta">
                    <span class="raz-chip">${b.wordCount} 词</span>
                    ${b.lexile ? `<span class="raz-chip">蓝思 ${e(b.lexile)}</span>` : ''}
                    <span class="raz-chip">${b.lines.length} 行</span>
                </div>
                <div class="raz-book-actions">
                    <button class="raz-read-all-btn" type="button" data-raz="read-all" data-book="${e(b.id)}" data-title="${e(b.title)}" aria-label="读全本：${e(b.title)}" aria-pressed="false" title="从书名开始，连续朗读整本绘本">🔊 读全本</button>
                    <span class="raz-read-all-hint">从书名开始，逐行连续朗读整本</span>
                </div>
            </div>
        </header>
        <div class="raz-prefetch" id="razPrefetch" hidden>
            <div class="raz-prefetch-head">
                <span class="raz-prefetch-label" id="razPrefetchLabel">🎧 正在预取整本音频…</span>
                <span class="raz-prefetch-count" id="razPrefetchCount">0/0</span>
            </div>
            <div class="raz-prefetch-track" role="progressbar" aria-label="整本音频预取进度" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0">
                <div class="raz-prefetch-fill" id="razPrefetchFill"></div>
            </div>
        </div>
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
        this.cancelHold();
        this.clearUkTag();
        this.stopAudio();
        this.cancelRandom();
        this.state.levelId = null;
        this.state.loadingLevelId = null;
        this.state.levelError = '';
        this.state.bookId = null;
        this.state.showZh = false;
        this.state.query = '';
        this.state.pickedId = null;
        this.cancelPrefetch();
    },

    // 播放整行朗读（整行原文的预生成音频）；缺失或播放失败时回退到浏览器语音合成
    playLine(index, accent, force) {
        const b = this.book();
        if (!b) return;
        const l = b.lines[index];
        if (!l) return;
        // 再点同一行 = 暂停
        if (!force && this.state.playingLine === index && this._lineAudioEl && !this._lineAudioEl.paused) {
            try { this._lineAudioEl.pause(); } catch (e) { /* ignore */ }
            this.markLinePlaying(index, false);
            this.state.playingLine = -1;
            return;
        }
        this.stopAudio();
        this.state.playingLine = index;
        const src = accent === 'uk' ? (l.audio || '') : (l.audioUs || l.audio || '');
        if (src) {
            try {
                const el = this.ensureLineAudioEl();
                el.onerror = () => this.speak(l.en);
                el.pause();
                el.currentTime = 0;
                el.src = this.prefetchedAudioSrc(src);
                el.playbackRate = 1;
                this.markLinePlaying(index, true);
                const p = el.play();
                if (p && typeof p.catch === 'function') p.catch(() => this.speak(l.en));
                return;
            } catch (e) {
                /* fall through to speech synthesis */
            }
        }
        this.state.playingLine = -1;
        this.speak(l.en);
    },

    markLinePlaying(index, on) {
        const line = document.querySelector(`#razApp .raz-line[data-li="${index}"]`);
        if (line) line.classList.toggle('is-playing', on);
        const btn = document.querySelector(`#razApp .raz-line-play[data-li="${index}"]`);
        if (btn) {
            btn.textContent = on ? '⏸' : '🔊';
            btn.setAttribute('aria-label', (on ? '暂停朗读' : '朗读') + '：' + (this.book() && this.book().lines[index] ? this.book().lines[index].en : ''));
        }
    },

    // 整行音频元素懒创建；播放结束（或整本连读时）在这里统一收尾
    ensureLineAudioEl() {
        if (!this._lineAudioEl) {
            this._lineAudioEl = new Audio();
            this._lineAudioEl.addEventListener('ended', () => {
                if (this._readAllSession) {
                    this.readAllOnAudioEnded(this._readAllSession);
                    return;
                }
                const i = this.state.playingLine;
                if (i >= 0) this.markLinePlaying(i, false);
                this.state.playingLine = -1;
            });
        }
        return this._lineAudioEl;
    },

    // ---------- 读全本：从书名开始，按顺序一行接一行朗读整本 ----------
    startReadAll() {
        const b = this.book();
        if (!b) return;
        this.cancelHold();
        this.clearUkTag();
        this.stopAudio();
        const session = { bookId: b.id, phase: 'title', timer: 0, fallback: false };
        this._readAllSession = session;
        this.state.readingAll = true;
        this.state.readAllBookId = b.id;
        this.syncReadAllUi();
        this.readAllPlayTitle(session);
    },

    // 书单卡片上的「读全本」：进入绘本并开始连读；阅读页里再点一次 = 停止
    toggleReadAll(bookId) {
        if (this.state.rolling) return;
        const id = bookId || this.state.bookId;
        if (!id) return;
        const lv = this.level();
        if (!lv) return;
        if (this.state.readingAll && this.state.readAllBookId === id) {
            this.stopAudio();
            return;
        }
        if (this.state.bookId !== id) {
            if (!lv.books.some(x => x.id === id)) return;
            this.state.bookId = id;
            this.render();
        }
        this.startReadAll();
    },

    // 手动点了单行 / 标题 / 单词时退出连读（音频由各 play 方法自行处理）
    leaveReadAll() {
        const session = this._readAllSession;
        if (session && session.timer) clearTimeout(session.timer);
        this._readAllSession = null;
        if (this.state.readingAll || this.state.readAllBookId) {
            this.state.readingAll = false;
            this.state.readAllBookId = null;
            this.syncReadAllUi();
        }
    },

    readAllOn(session) {
        return !!session && this._readAllSession === session;
    },

    readAllAfter(ms, session, fn) {
        if (!this.readAllOn(session)) return;
        if (session.timer) clearTimeout(session.timer);
        session.timer = setTimeout(() => {
            session.timer = 0;
            if (this.readAllOn(session)) fn();
        }, ms);
    },

    readAllPlayTitle(session) {
        if (!this.readAllOn(session)) return;
        const b = this.book();
        if (!b || b.id !== session.bookId) return;
        session.phase = 'title';
        session.fallback = false;
        this.state.playingLine = -1;
        this.state.playingTitle = b.id;
        this.markTitlePlaying(b.id, true);
        this.syncReadAllUi();
        const src = b.titleAudioUs || b.titleAudio || '';
        if (src) {
            try {
                const el = this.ensureLineAudioEl();
                const fallback = () => {
                    if (!this.readAllOn(session) || session.fallback) return;
                    session.fallback = true;
                    this.readAllSpeakTitle(session);
                };
                el.onerror = fallback;
                el.pause();
                el.currentTime = 0;
                el.src = this.prefetchedAudioSrc(src);
                el.playbackRate = 1;
                const p = el.play();
                if (p && typeof p.catch === 'function') p.catch(fallback);
                return;
            } catch (e) { /* fall through to speech synthesis */ }
        }
        session.fallback = true;
        this.readAllSpeakTitle(session);
    },

    readAllSpeakTitle(session) {
        if (!this.readAllOn(session)) return;
        const b = this.book();
        if (!b) return;
        let done = false;
        const finish = () => {
            if (done) return;
            done = true;
            if (!this.readAllOn(session)) return;
            this.state.playingTitle = null;
            this.markTitlePlaying(b.id, false);
            this.readAllAfter(200, session, () => this.readAllPlayLine(session, 0));
        };
        // 部分浏览器不触发 onend：按文本长度估个上限，到点也继续下一行
        const ms = Math.max(4000, String(b.title).length * 180 + 3000);
        this.readAllAfter(ms, session, finish);
        if (!this.speak(b.title, finish)) finish();
    },

    readAllPlayLine(session, index) {
        if (!this.readAllOn(session)) return;
        const b = this.book();
        if (!b || b.id !== session.bookId) return;
        const l = b.lines[index];
        if (!l) { this.stopAudio(); return; }
        session.phase = 'line';
        session.fallback = false;
        this.state.playingTitle = null;
        this.state.playingLine = index;
        this.markLinePlaying(index, true);
        this.syncReadAllUi();
        this.readAllScrollTo(index);
        const src = l.audioUs || l.audio || '';
        if (src) {
            try {
                const el = this.ensureLineAudioEl();
                const fallback = () => {
                    if (!this.readAllOn(session) || session.fallback) return;
                    session.fallback = true;
                    this.readAllSpeakLine(session, index);
                };
                el.onerror = fallback;
                el.pause();
                el.currentTime = 0;
                el.src = this.prefetchedAudioSrc(src);
                el.playbackRate = 1;
                const p = el.play();
                if (p && typeof p.catch === 'function') p.catch(fallback);
                return;
            } catch (e) { /* fall through to speech synthesis */ }
        }
        session.fallback = true;
        this.readAllSpeakLine(session, index);
    },

    readAllSpeakLine(session, index) {
        if (!this.readAllOn(session)) return;
        const b = this.book();
        const l = b && b.lines[index];
        if (!l) { this.stopAudio(); return; }
        let done = false;
        const finish = () => {
            if (done) return;
            done = true;
            if (!this.readAllOn(session)) return;
            this.readAllAfterLine(session, index);
        };
        const words = String(l.en).trim().split(/\s+/).length;
        this.readAllAfter(Math.max(4000, words * 450 + 3000), session, finish);
        if (!this.speak(l.en, finish)) finish();
    },

    readAllOnAudioEnded(session) {
        if (!this.readAllOn(session) || session.fallback) return;
        const b = this.book();
        if (session.phase === 'title') {
            this.state.playingTitle = null;
            if (b) this.markTitlePlaying(b.id, false);
            this.readAllAfter(200, session, () => this.readAllPlayLine(session, 0));
            return;
        }
        const i = this.state.playingLine;
        if (i >= 0) this.markLinePlaying(i, false);
        this.state.playingLine = -1;
        if (i >= 0) this.readAllAfterLine(session, i);
    },

    readAllAfterLine(session, index) {
        if (!this.readAllOn(session)) return;
        const b = this.book();
        if (!b) return;
        const next = index + 1;
        if (next >= b.lines.length) {
            this.stopAudio();
            return;
        }
        this.readAllAfter(350, session, () => this.readAllPlayLine(session, next));
    },

    readAllScrollTo(index) {
        const line = document.querySelector(`#razApp .raz-line[data-li="${index}"]`);
        if (!line || !line.scrollIntoView) return;
        const reduce = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
        try {
            line.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center', inline: 'nearest' });
        } catch (e) {
            try { line.scrollIntoView(); } catch (e2) { /* ignore */ }
        }
    },

    syncReadAllUi() {
        document.querySelectorAll('#razApp [data-raz="read-all"]').forEach(btn => {
            const on = !!this.state.readingAll && btn.getAttribute('data-book') === this.state.readAllBookId;
            const t = btn.getAttribute('data-title') || '';
            const b = on ? this.book() : null;
            let label = '🔊 读全本';
            if (on) {
                const i = this.state.playingLine;
                label = (b && i >= 0 && b.lines[i]) ? `⏹ 停止 ${i + 1}/${b.lines.length}` : '⏹ 停止';
            }
            btn.classList.toggle('is-playing', on);
            btn.setAttribute('aria-pressed', on ? 'true' : 'false');
            btn.setAttribute('aria-label', (on ? '停止朗读：' : '读全本：') + t);
            btn.title = on ? '点击停止朗读' : '从书名开始，连续朗读整本绘本';
            btn.textContent = label;
        });
    },

    // 播放重点词汇预生成读音；缺失或播放失败时回退到浏览器语音合成
    playWord(index, accent) {
        const b = this.book();
        if (!b) return;
        const w = b.words[index];
        if (!w) return;
        this.stopAudio();
        const src = accent === 'uk' ? (w.audio || '') : (w.audioUs || w.audio || '');
        if (src) {
            try {
                if (!this._audioEl) this._audioEl = new Audio();
                const el = this._audioEl;
                el.onerror = () => this.speak(w.en);
                el.pause();
                el.currentTime = 0;
                el.src = this.prefetchedAudioSrc(src);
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

    // 播放标题朗读（每本书的 titleAudio）；再点同一个标题 = 暂停
    playTitle(bookId, accent, force) {
        const lv = this.level();
        if (!lv) return;
        const b = lv.books.find(x => x.id === bookId);
        if (!b) return;
        if (!force && this.state.playingTitle === bookId && this._titleAudioEl && !this._titleAudioEl.paused) {
            try { this._titleAudioEl.pause(); } catch (e) { /* ignore */ }
            this.markTitlePlaying(bookId, false);
            this.state.playingTitle = null;
            return;
        }
        this.stopAudio();
        this.state.playingTitle = bookId;
        const src = accent === 'uk' ? (b.titleAudio || '') : (b.titleAudioUs || b.titleAudio || '');
        if (src) {
            try {
                if (!this._titleAudioEl) {
                    this._titleAudioEl = new Audio();
                    this._titleAudioEl.addEventListener('ended', () => {
                        const id = this.state.playingTitle;
                        if (id) this.markTitlePlaying(id, false);
                        this.state.playingTitle = null;
                    });
                }
                const el = this._titleAudioEl;
                el.onerror = () => this.speak(b.title);
                el.pause();
                el.currentTime = 0;
                el.src = this.prefetchedAudioSrc(src);
                el.playbackRate = 1;
                this.markTitlePlaying(bookId, true);
                const p = el.play();
                if (p && typeof p.catch === 'function') p.catch(() => this.speak(b.title));
                return;
            } catch (e) {
                /* fall through to speech synthesis */
            }
        }
        this.state.playingTitle = null;
        this.speak(b.title);
    },

    markTitlePlaying(bookId, on) {
        document.querySelectorAll('#razApp .raz-title-play').forEach(btn => {
            const isThis = on && btn.getAttribute('data-book') === bookId;
            btn.classList.toggle('is-playing', isThis);
            btn.textContent = isThis ? '⏸' : '🔊';
            const t = btn.getAttribute('data-title') || '';
            btn.setAttribute('aria-label', (isThis ? '暂停朗读标题：' : '朗读标题：') + t);
        });
    },

    // ===== 美音 / 英音长按：只对挂了 data-us="1" 的按钮生效 =====
    onPointerDown(e) {
        if (e.button !== undefined && e.button !== 0) return;
        if (e.isPrimary === false) return;
        const t = e.target;
        const btn = t && t.closest ? t.closest('.raz-us-btn') : null;
        if (!btn) return;
        this.cancelHold();
        this.clearUkTag();
        btn.classList.add('is-pressing');
        btn.style.setProperty('--hold-deg', '0deg');
        const now = () => (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
        const h = { btn, fired: false, start: now(), timer: 0, raf: 0 };
        this._hold = h;
        h.timer = setTimeout(() => this.fireHold(), this.HOLD_MS);
        const tick = () => {
            if (this._hold !== h || h.fired) return;
            const p = Math.min(1, (now() - h.start) / this.HOLD_MS);
            btn.style.setProperty('--hold-deg', (p * 360).toFixed(1) + 'deg');
            if (p < 1) h.raf = requestAnimationFrame(tick);
        };
        h.raf = requestAnimationFrame(tick);
    },

    onPointerUp() {
        const h = this._hold;
        if (!h) return;
        if (h.fired) {
            // 长按已经播了英音：紧接着的 click 必须丢掉
            this._suppressClickUntil = Date.now() + 600;
            this._hold = null;
        } else {
            this.cancelHold();
        }
    },

    onPointerCancel() {
        this.cancelHold();
    },

    onPointerOut(e) {
        const h = this._hold;
        if (!h || h.fired) return;
        if (e.target === h.btn && !(e.relatedTarget && h.btn.contains(e.relatedTarget))) this.cancelHold();
    },

    fireHold() {
        const h = this._hold;
        if (!h || h.fired) return;
        h.fired = true;
        try { clearTimeout(h.timer); cancelAnimationFrame(h.raf); } catch (e) { /* ignore */ }
        const btn = h.btn;
        btn.classList.remove('is-pressing');
        btn.classList.add('is-uk');
        btn.style.setProperty('--hold-deg', '360deg');
        this._suppressClickUntil = Date.now() + 600;
        if (this._ukTagTimer) clearTimeout(this._ukTagTimer);
        this._ukTagTimer = setTimeout(() => { btn.classList.remove('is-uk'); this._ukTagTimer = 0; }, 900);
        try { if (navigator.vibrate) navigator.vibrate(15); } catch (e) { /* ignore */ }
        const action = btn.getAttribute('data-raz');
        if (action === 'play-title') this.playTitle(btn.getAttribute('data-book'), 'uk', true);
        else if (action === 'play-word') this.playWord(Number(btn.getAttribute('data-wi')), 'uk', true);
        else if (action === 'play-line') this.playLine(Number(btn.getAttribute('data-li')), 'uk', true);
    },

    cancelHold() {
        const h = this._hold;
        if (!h) return;
        try { clearTimeout(h.timer); cancelAnimationFrame(h.raf); } catch (e) { /* ignore */ }
        if (h.btn) {
            h.btn.classList.remove('is-pressing');
            h.btn.style.removeProperty('--hold-deg');
        }
        this._hold = null;
    },

    clearUkTag() {
        if (this._ukTagTimer) { clearTimeout(this._ukTagTimer); this._ukTagTimer = 0; }
        document.querySelectorAll('#razApp .raz-us-btn.is-uk').forEach(b => b.classList.remove('is-uk'));
    },

    stopAudio() {
        if (this._audioEl) {
            try {
                this._audioEl.pause();
                this._audioEl.currentTime = 0;
            } catch (e) { /* ignore */ }
        }
        if (this._lineAudioEl) {
            try {
                this._lineAudioEl.pause();
                this._lineAudioEl.currentTime = 0;
            } catch (e) { /* ignore */ }
        }
        if (this._titleAudioEl) {
            try {
                this._titleAudioEl.pause();
                this._titleAudioEl.currentTime = 0;
            } catch (e) { /* ignore */ }
        }
        if (this.state.playingLine >= 0) {
            this.markLinePlaying(this.state.playingLine, false);
            this.state.playingLine = -1;
        }
        if (this.state.playingTitle) {
            this.markTitlePlaying(this.state.playingTitle, false);
            this.state.playingTitle = null;
        }
        if (window.speechSynthesis) {
            try { window.speechSynthesis.cancel(); } catch (e) { /* ignore */ }
        }
        this.leaveReadAll();
    },

    speak(text, onEnd) {
        try {
            if (!window.speechSynthesis || !text) return false;
            window.speechSynthesis.cancel();
            const utterance = new SpeechSynthesisUtterance(text);
            utterance.lang = 'en-GB';
            utterance.rate = 0.85;
            if (typeof onEnd === 'function') {
                utterance.onend = onEnd;
                utterance.onerror = onEnd;
            }
            window.speechSynthesis.speak(utterance);
            return true;
        } catch (e) {
            return false;
        }
    }
};

function openRazReading() {
    RazReading.show();
}
