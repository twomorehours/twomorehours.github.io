// End-to-end test for the RAZ reading game (Chrome DevTools Protocol).
// Covers: collection entry, level → book list → reader, translations toggle,
// vocabulary/phrase sections, pager, all 953 books (aa 100 + A 99 + B 99 + C 102 + D 90 + E 82 + F 81 + G 82 + H 71 + I 71 + J 76), navigation, mobile layout.
// Usage: node tools/e2e_raz_reading.js
const fs = require('fs');
const path = require('path');
const http = require('http');

const CDP_PORT = process.env.CDP_PORT || 9333;
const APP_URL = process.env.APP_URL || 'http://127.0.0.1:8123/index.html';
const SHOT_DIR = path.resolve(__dirname, 'screenshots');
fs.mkdirSync(SHOT_DIR, { recursive: true });

const failures = [];
function check(cond, msg) {
    if (!cond) { failures.push(msg); console.error('FAIL:', msg); }
    else console.log('ok  -', msg);
}
function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }
function httpJson(url) {
    return new Promise((resolve, reject) => {
        http.get(url, res => {
            let data = '';
            res.on('data', c => data += c);
            res.on('end', () => { try { resolve(JSON.parse(data)); } catch (e) { reject(e); } });
        }).on('error', reject);
    });
}

class CDP {
    constructor(ws) {
        this.ws = ws;
        this.id = 0;
        this.pending = new Map();
        this.consoleLogs = [];
        this.exceptions = [];
        ws.addEventListener('message', ev => {
            const msg = JSON.parse(ev.data);
            if (msg.id && this.pending.has(msg.id)) {
                const { resolve, reject } = this.pending.get(msg.id);
                this.pending.delete(msg.id);
                if (msg.error) reject(new Error(JSON.stringify(msg.error)));
                else resolve(msg.result);
            } else if (msg.method === 'Runtime.consoleAPICalled') {
                this.consoleLogs.push((msg.params.args || []).map(a => a.value !== undefined ? a.value : a.description).join(' '));
            } else if (msg.method === 'Runtime.exceptionThrown') {
                const d = msg.params.exceptionDetails || {};
                const desc = d.exception && (d.exception.description || d.exception.value);
                this.exceptions.push((d.text || 'exception') + ' :: ' + String(desc || JSON.stringify(d)).slice(0, 500));
            }
        });
        ws.addEventListener('close', () => {
            for (const [, p] of this.pending) {
                try { p.reject(new Error('CDP websocket closed')); } catch (e) {}
            }
            this.pending.clear();
        });
    }
    send(method, params = {}) {
        const id = ++this.id;
        return new Promise((resolve, reject) => {
            const timer = setTimeout(() => {
                this.pending.delete(id);
                reject(new Error('CDP timeout: ' + method));
            }, 15000);
            this.pending.set(id, {
                resolve: v => { clearTimeout(timer); resolve(v); },
                reject: e => { clearTimeout(timer); reject(e); }
            });
            this.ws.send(JSON.stringify({ id, method, params }));
        });
    }
    async eval(expression) {
        const res = await this.send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true, userGesture: true });
        if (res.exceptionDetails) {
            throw new Error('eval failed: ' + (res.exceptionDetails.text || '') + ' ' + JSON.stringify(res.exceptionDetails.exception || {}).slice(0, 300));
        }
        return res.result.value;
    }
    async screenshot(name) {
        const res = await this.send('Page.captureScreenshot', { format: 'png' });
        fs.writeFileSync(path.join(SHOT_DIR, name), Buffer.from(res.data, 'base64'));
    }
}

async function waitFor(cdp, expression, timeoutMs = 15000, label = expression) {
    const start = Date.now();
    while (Date.now() - start < timeoutMs) {
        try { if (await cdp.eval(expression)) return true; } catch (e) {}
        await sleep(120);
    }
    throw new Error('waitFor timeout: ' + label);
}

async function main() {
    const targets = await httpJson(`http://127.0.0.1:${CDP_PORT}/json/list`);
    const page = targets.find(t => t.type === 'page');
    const ws = new WebSocket(page.webSocketDebuggerUrl);
    await new Promise((resolve, reject) => {
        ws.addEventListener('open', resolve, { once: true });
        ws.addEventListener('error', reject, { once: true });
    });
    const cdp = new CDP(ws);
    await cdp.send('Page.enable');
    await cdp.send('Runtime.enable');
    await cdp.send('Log.enable').catch(() => {});
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });
    await cdp.send('Page.navigate', { url: APP_URL });
    await waitFor(cdp, `document.readyState === 'complete' && typeof selectGame === 'function'`, 45000, 'app boot');
    await cdp.eval(`localStorage.clear()`);
    await cdp.send('Page.reload', { ignoreCache: true });
    await waitFor(cdp, `document.readyState === 'complete' && typeof selectGame === 'function'`, 45000, 'app boot after reload');

    // ---------- 0. collection ----------
    const cards = await cdp.eval(`[...document.querySelectorAll('.game-card-title')].map(e => e.textContent)`);
    check(cards.length === 2 && cards[0] === '背单词游戏' && cards[1] === 'RAZ 阅读',
        'collection has 2 games: ' + JSON.stringify(cards));
    await sleep(900); // let the collection cards' entrance animation settle
    await cdp.screenshot('70-collection.png');

    // ---------- 1. level view: aa + A + B + C + D + E + F + G ----------
    await cdp.eval(`selectGame('raz-reading')`);
    await waitFor(cdp, `typeof RAZ_LEVELS === 'object' && document.querySelectorAll('#razApp [data-raz=level]').length === 11`, 15000, 'RAZ level index');
    check(await cdp.eval(`document.getElementById('razScreen').style.display === 'flex'`), 'RAZ screen visible');
    check(await cdp.eval(`document.getElementById('gamesCollectionScreen').style.display === 'none'`), 'collection hidden');
    check(await cdp.eval(`document.getElementById('wordGameStartScreen').style.display === 'none'`), 'word game screen hidden');
    check(await cdp.eval(`typeof RAZ_LEVELS === 'object' && RAZ_LEVELS.length === 11 && RAZ_LEVELS.every(lv => lv.loaded === false && lv.books.length === 0)`), 'RAZ initially loads metadata index only (levels lazy-loaded)');
    const expectedBookCounts = [100, 99, 99, 102, 90, 82, 81, 82, 71, 71, 76];
    check(await cdp.eval(`JSON.stringify(RAZ_LEVELS.map(lv => lv.bookCount)) === ${JSON.stringify(JSON.stringify(expectedBookCounts))}`), 'RAZ metadata index counts (aa 100 + A 99 + B 99 + C 102 + D 90 + E 82 + F 81 + G 82 + H 71 + I 71 + J 76)');
    check(await cdp.eval(`document.querySelectorAll('#razApp [data-raz=level]').length === 11`), 'eleven level cards');
    const levelCards = [['aa 级', '100 本 · 802 行', false], ['A 级', '99 本 · 797 行', false], ['B 级', '99 本 · 800 行', false], ['C 级', '102 本 · 817 行', false], ['D 级', '90 本 · 810 行', true], ['E 级', '82 本 · 789 行', true], ['F 级', '81 本 · 777 行', true], ['G 级', '82 本 · 802 行', true], ['H 级', '71 本 · 858 行', true], ['I 级', '71 本 · 878 行', true], ['J 级', '76 本 · 966 行', true]];
    for (let i = 0; i < levelCards.length; i++) {
        const [name, count, hasPatterns] = levelCards[i];
        const text = await cdp.eval(`document.querySelectorAll('#razApp .raz-level-card')[${i}].textContent`);
        check(text.includes(name) && text.includes(count), `level card ${i} shows ${name} / ${count}`);
        check(text.includes('含短语') === hasPatterns, `level card ${i} phrase tag ${hasPatterns ? 'shown' : 'omitted'}`);
    }
    check(await cdp.eval(`document.querySelector('#razApp .raz-note').textContent.includes('E 级') && document.querySelector('#razApp .raz-note').textContent.includes('H 级') && document.querySelector('#razApp .raz-note').textContent.includes('J 级')`), 'level note lists E … J levels');
    check(await cdp.eval(`document.querySelector('#razApp .raz-note').textContent.includes('共 953 本绘本')`), 'level note shows 953 total books');
    check(await cdp.eval(`getComputedStyle(document.querySelector('#razApp .raz-level-list')).gridTemplateColumns.split(' ').length === 4`), 'desktop level grid is 4 columns');
    check(await cdp.eval(`document.querySelector('#razApp .raz-note').getBoundingClientRect().bottom <= window.innerHeight`), 'all 11 level cards fit in one 1280x900 screen (no scroll)');
    await cdp.screenshot('71-raz-levels.png');

    // ---------- 2. aa book list ----------
    await cdp.eval(`document.querySelectorAll('#razApp [data-raz=level]')[0].click()`);
    await waitFor(cdp, `document.querySelectorAll('#razApp .raz-book-card').length === 100`, 15000, 'aa level lazy load');
    check(await cdp.eval(`RAZ_LEVELS[0].loaded === true && RAZ_LEVELS.slice(1).every(lv => lv.loaded === false)`), 'clicking aa loads only aa level');
    check(await cdp.eval(`document.querySelectorAll('#razApp .raz-book-card').length === 100`), '100 aa book cards');
    check(await cdp.eval(`document.querySelector('#razApp h1').textContent.includes('aa 级书单')`), 'aa 级书单 heading');
    check(await cdp.eval(`document.querySelectorAll('#razApp .raz-book-card')[0].textContent.includes('Farm Animals')`), 'first aa book card title');
    check(await cdp.eval(`document.querySelectorAll('#razApp .raz-book-card')[99].textContent.includes('These Are Opposites')`), 'last aa book card title');
    check(await cdp.eval(`document.querySelectorAll('#razApp .raz-book-card .raz-title-play').length === 100`), 'every aa book card has a title play button');
    check(await cdp.eval(`document.querySelector('#razApp .raz-book-card').getAttribute('role') === 'button' && document.querySelector('#razApp .raz-book-card').tabIndex === 0`), 'book cards keep role=button + tabindex');
    check(await cdp.eval(`document.querySelector('#razApp .raz-book-card .raz-title-play').getAttribute('aria-label').includes('Farm Animals')`), 'card title play button has aria-label');
    await cdp.eval(`(() => {
        window.__played = [];
        Audio.prototype.play = function () {
            window.__played.push({ src: (RazReading._audioBlobToSrc && RazReading._audioBlobToSrc.get(this.src)) || this.src, rate: this.playbackRate });
            return Promise.resolve();
        };
        return true;
    })()`);
    await cdp.eval(`document.querySelector('#razApp .raz-book-card .raz-title-play').click()`);
    await sleep(120);
    const listTitlePlayed = await cdp.eval(`window.__played`);
    check(listTitlePlayed.length === 1 && /\/audio\/raz-us\/[0-9a-f]{16}\.mp3$/.test(listTitlePlayed[0].src) && listTitlePlayed[0].rate === 1,
        'card title play (default click) uses US clip: ' + JSON.stringify(listTitlePlayed));
    check(await cdp.eval(`document.querySelector('#razApp .raz-book-card .raz-title-play').classList.contains('is-playing') && document.querySelector('#razApp .raz-book-card .raz-title-play').textContent === '⏸'`), 'card title button shows pause state');
    check(await cdp.eval(`RazReading.state.bookId === null && document.querySelectorAll('#razApp .raz-book-card').length === 100`), 'card title play does not navigate into the book');
    await cdp.eval(`RazReading.stopAudio()`);
    await sleep(60);
    check(await cdp.eval(`!document.querySelector('#razApp .raz-book-card .raz-title-play').classList.contains('is-playing') && document.querySelector('#razApp .raz-book-card .raz-title-play').textContent === '🔊'`), 'stopAudio clears card title playing state');
    await cdp.screenshot('72-raz-aa-books.png');

    // ---------- 3. aa reader ----------
    await cdp.eval(`document.querySelector('#razApp .raz-book-card').click()`);
    await sleep(250);
    check(await cdp.eval(`document.querySelector('#razApp .raz-book-title').textContent === 'Farm Animals'`), 'book detail title aa01');
    await waitFor(cdp, `(() => { const b = RazReading.book(); return !!(b && RazReading._audioBlobUrls && RazReading._audioBlobUrls.size === RazReading.prefetchAudioUrls(b).length && RazReading._audioBlobUrls.size > 0); })()`, 20000, 'whole-book audio prefetch');
    check(await cdp.eval(`[...RazReading._audioBlobUrls.values()].every(u => u.startsWith('blob:'))`), 'aa01: whole-book audio prefetched as blob URLs');
    check(await cdp.eval(`(() => { const b = RazReading.book(); const us = b.lines.map(l => l.audioUs); return us.every(u => RazReading._audioBlobUrls.has(u)) && RazReading._audioBlobUrls.has(b.titleAudioUs) && RazReading._audioBlobUrls.has(b.lines[0].audio); })()`), 'aa01: US + UK clips for the whole book are prefetched');
    check(await cdp.eval(`document.getElementById('razPrefetch') !== null && document.getElementById('razPrefetchLabel').textContent.includes('整本音频已就绪')`), 'aa01: prefetch progress bar reaches ready state');
    check(await cdp.eval(`document.getElementById('razPrefetchFill').style.width === '100%' && document.getElementById('razPrefetchCount').textContent === '34/34' && document.querySelector('.raz-prefetch-track').getAttribute('aria-valuenow') === '100'`), 'aa01: progress bar shows 100% (34/34)');
    await sleep(1000);
    check(await cdp.eval(`document.getElementById('razPrefetch').hidden === true`), 'aa01: prefetch progress bar hides after completion');
    check(await cdp.eval(`document.querySelector('#razApp .raz-book-zh').textContent === '农场动物'`), 'book detail titleZh aa01');
    check(await cdp.eval(`document.querySelectorAll('#razApp .raz-line').length === 8`), 'aa01 has 8 lines');
    check(await cdp.eval(`document.querySelectorAll('#razApp .raz-word').length === 8`), 'aa01 has 8 words');
    check(await cdp.eval(`document.querySelectorAll('#razApp .raz-phrase').length === 0`), 'aa01 has no phrase cards');
    check(await cdp.eval(`!document.querySelector('#razApp').textContent.includes('重点短语')`), 'aa01 has no phrase section');
    check(await cdp.eval(`document.querySelectorAll('#razApp .raz-section').length === 2`), 'aa01 shows exactly lines + words sections');
    check(await cdp.eval(`document.querySelector('#razApp .raz-line-en').textContent === 'The dog.'`), 'aa01 first line text');
    check(await cdp.eval(`getComputedStyle(document.querySelector('#razApp .raz-line-zh')).display === 'none'`), 'aa translation hidden by default');
    check(await cdp.eval(`document.querySelector('#razApp [data-raz=toggle-zh]').textContent === '显示译文'`), 'aa toggle says 显示译文 by default');
    check(await cdp.eval(`document.querySelector('#razApp [data-raz=toggle-zh]').getAttribute('aria-pressed') === 'false'`), 'aa toggle aria-pressed false by default');
    check(await cdp.eval(`document.querySelector('#razApp .raz-line-zh').textContent.includes('这是一只狗')`), 'aa01 first translation text');
    check(await cdp.eval(`document.querySelector('#razApp .raz-crumb').textContent === 'aa01 / 100'`), 'aa pager count aa01 / 100');
    check(await cdp.eval(`document.querySelector('#razApp [data-raz=prev]').disabled === true`), 'aa prev disabled on first book');
    check(await cdp.eval(`document.querySelector('#razApp [data-raz=next]').disabled === false`), 'aa next enabled on first book');
    await cdp.screenshot('73-raz-aa-reader.png');

    // ---------- 3b. word pronunciation buttons ----------
    check(await cdp.eval(`document.querySelectorAll('#razApp .raz-word-play').length === 8`), '8 word pronunciation buttons on aa01');
    check(await cdp.eval(`document.querySelector('#razApp .raz-word-play').getAttribute('aria-label').includes('dog')`), 'aa play button has aria-label');
    check(await cdp.eval(`RAZ_LEVELS[0].books[0].words.every(w => typeof w.audio === 'string' && w.audio.startsWith('audio/'))`), 'aa01 words carry audio paths');
    await cdp.eval(`(() => {
        window.__played = [];
        Audio.prototype.play = function () {
            window.__played.push({ src: (RazReading._audioBlobToSrc && RazReading._audioBlobToSrc.get(this.src)) || this.src, rate: this.playbackRate });
            return Promise.resolve();
        };
        return true;
    })()`);
    await cdp.eval(`document.querySelector('#razApp .raz-word-play').click()`);
    await sleep(120);
    let played = await cdp.eval(`window.__played`);
    check(played.length === 1 && /\/audio\/raz-us\/[0-9a-f]{16}\.mp3$/.test(played[0].src) && played[0].rate === 1,
        'aa word play (default click) uses US clip: ' + JSON.stringify(played));
    await cdp.eval(`(() => {
        const i = [...document.querySelectorAll('#razApp .raz-word-en')].findIndex(el => el.textContent === 'goat');
        document.querySelectorAll('#razApp .raz-word-play')[i].click();
        return i;
    })()`);
    await sleep(120);
    played = await cdp.eval(`window.__played`);
    check(played.length === 2 && /\/audio\/raz-us\/[0-9a-f]{16}\.mp3$/.test(played[1].src),
        'aa second word play (default click) uses US clip: ' + JSON.stringify(played));

    // ---------- 3c. whole-line pronunciation buttons ----------
    check(await cdp.eval(`document.querySelectorAll('#razApp .raz-line-play').length === 8`), '8 line pronunciation buttons on aa01');
    check(await cdp.eval(`document.querySelector('#razApp .raz-line-play').getAttribute('aria-label').includes('The dog.')`), 'line play button has aria-label');
    await cdp.eval(`Promise.all(RAZ_LEVELS.map(lv => RazReading.loadLevel(lv.id))).then(() => true)`);
    check(await cdp.eval(`RAZ_LEVELS.every(lv => lv.books.every(b => b.lines.every(l => typeof l.audio === 'string' && l.audio.startsWith('audio/raz-lines/'))))`), 'all levels and books carry line audio paths');
    await cdp.eval(`window.__played = []`);
    await cdp.eval(`document.querySelector('#razApp .raz-line-play').click()`);
    await sleep(120);
    played = await cdp.eval(`window.__played`);
    check(played.length === 1 && /\/audio\/raz-us\/[0-9a-f]{16}\.mp3$/.test(played[0].src) && played[0].rate === 1,
        'line play (default click) uses US clip: ' + JSON.stringify(played));
    check(await cdp.eval(`document.querySelector('#razApp .raz-line[data-li="0"]').classList.contains('is-playing')`), 'playing line gets highlighted');
    check(await cdp.eval(`document.querySelector('#razApp .raz-line-play[data-li="0"]').textContent === '⏸'`), 'playing line button shows pause');
    await cdp.eval(`RazReading.stopAudio()`);
    await sleep(60);
    check(await cdp.eval(`document.querySelectorAll('#razApp .raz-line.is-playing').length === 0 && document.querySelector('#razApp .raz-line-play[data-li="0"]').textContent === '🔊'`), 'stopAudio clears line playing state');

    // ---------- 3d. title pronunciation buttons ----------
    check(await cdp.eval(`document.querySelectorAll('#razApp .raz-title-play').length === 1`), 'one title pronunciation button in reader');
    check(await cdp.eval(`document.querySelector('#razApp .raz-title-play').getAttribute('data-book') === 'aa01'`), 'title play button targets aa01');
    check(await cdp.eval(`document.querySelector('#razApp .raz-title-play').getAttribute('aria-label').includes('Farm Animals')`), 'title play button has aria-label');
    check(await cdp.eval(`RAZ_LEVELS.every(lv => lv.books.every(b => typeof b.titleAudio === 'string' && b.titleAudio.startsWith('audio/raz-titles/')))`), 'all books carry title audio paths');
    await cdp.eval(`window.__played = []`);
    await cdp.eval(`document.querySelector('#razApp .raz-title-play').click()`);
    await sleep(120);
    played = await cdp.eval(`window.__played`);
    check(played.length === 1 && /\/audio\/raz-us\/[0-9a-f]{16}\.mp3$/.test(played[0].src) && played[0].rate === 1,
        'title play (default click) uses US clip: ' + JSON.stringify(played));
    check(await cdp.eval(`document.querySelector('#razApp .raz-title-play').classList.contains('is-playing') && document.querySelector('#razApp .raz-title-play').textContent === '⏸'`), 'title play button shows pause state');
    await cdp.eval(`RazReading.stopAudio()`);
    await sleep(60);
    check(await cdp.eval(`document.querySelector('#razApp .raz-title-play').textContent === '🔊' && !document.querySelector('#razApp .raz-title-play').classList.contains('is-playing')`), 'stopAudio clears title playing state');
    const btnSizesDesk = await cdp.eval(`(() => ({ line: document.querySelector('#razApp .raz-line-play').getBoundingClientRect().width, word: document.querySelector('#razApp .raz-word-play').getBoundingClientRect().width, title: document.querySelector('#razApp .raz-title-play').getBoundingClientRect().width }))()`);
    check(btnSizesDesk.line >= 40 && btnSizesDesk.word >= 36 && btnSizesDesk.title >= 42, 'desktop pronunciation buttons enlarged: ' + JSON.stringify(btnSizesDesk));

    // ---------- 4. translation toggle ----------
    await cdp.eval(`document.querySelector('#razApp [data-raz=toggle-zh]').click()`);
    await sleep(150);
    check(await cdp.eval(`getComputedStyle(document.querySelector('#razApp .raz-line-zh')).display !== 'none'`), 'aa toggle shows translations');
    check(await cdp.eval(`document.querySelector('#razApp [data-raz=toggle-zh]').textContent === '隐藏译文'`), 'aa toggle label becomes 隐藏译文');
    check(await cdp.eval(`document.querySelector('#razApp [data-raz=toggle-zh]').getAttribute('aria-pressed') === 'true'`), 'aa toggle aria-pressed true');
    await cdp.screenshot('74-raz-aa-reader-zh-shown.png');
    await cdp.eval(`document.querySelector('#razApp [data-raz=toggle-zh]').click()`);
    await sleep(150);
    check(await cdp.eval(`getComputedStyle(document.querySelector('#razApp .raz-line-zh')).display === 'none'`), 'aa toggle hides translations again');
    check(await cdp.eval(`document.querySelector('#razApp [data-raz=toggle-zh]').textContent === '显示译文'`), 'aa toggle label becomes 显示译文');

    // ---------- 5. prev/next + scroll top ----------
    await cdp.eval(`document.querySelector('.game-container').scrollTop = 99999`);
    await sleep(80);
    await cdp.eval(`document.querySelector('#razApp [data-raz=next]').click()`);
    await sleep(250);
    check(await cdp.eval(`document.querySelector('#razApp .raz-book-title').textContent === 'Go, Go, Go'`), 'next goes to aa02');
    check(await cdp.eval(`document.querySelector('#razApp .raz-crumb').textContent === 'aa02 / 100'`), 'aa pager count aa02 / 100');
    check(await cdp.eval(`document.querySelector('.game-container').scrollTop === 0`), 'next book scrolls back to top');
    check(await cdp.eval(`document.querySelector('#razApp [data-raz=prev]').disabled === false`), 'aa prev enabled on aa02');
    await cdp.eval(`document.querySelector('#razApp [data-raz=prev]').click()`);
    await sleep(250);
    check(await cdp.eval(`document.querySelector('#razApp .raz-book-title').textContent === 'Farm Animals'`), 'prev goes back to aa01');

    // ---------- 6. all 953 books render ----------
    await cdp.eval(`document.querySelector('#razApp [data-raz=books]').click()`);
    await sleep(200);
    check(await cdp.eval(`document.querySelectorAll('#razApp .raz-book-card').length === 100`), 'back to aa book list from reader');

    const allBooks = await cdp.eval(`(() => {
        const out = [];
        for (const lv of RAZ_LEVELS) {
            RazReading.state.levelId = lv.id;
            for (const b of lv.books) {
                RazReading.state.bookId = b.id;
                RazReading.render();
                out.push({
                    id: b.id,
                    lineCount: document.querySelectorAll('#razApp .raz-line').length,
                    wordCount: document.querySelectorAll('#razApp .raz-word').length,
                    playCount: document.querySelectorAll('#razApp .raz-word-play').length,
                    phraseCount: document.querySelectorAll('#razApp .raz-phrase').length,
                    sectionCount: document.querySelectorAll('#razApp .raz-section').length,
                    expectLines: b.lines.length,
                    expectWords: b.words.length,
                    expectPhrases: b.phrases.length,
                    title: document.querySelector('#razApp .raz-book-title').textContent,
                    expectTitle: b.title,
                    firstEn: document.querySelector('#razApp .raz-line-en').textContent,
                    expectFirstEn: b.lines[0].en,
                    firstWord: document.querySelector('#razApp .raz-word-en').textContent,
                    expectFirstWord: b.words[0].en
                });
            }
        }
        return out;
    })()`);
    check(allBooks.length === 953, 'iterated all 953 books');
    check(allBooks.filter(x => x.id.startsWith('aa')).length === 100 && allBooks.filter(x => x.id.startsWith('A')).length === 99 && allBooks.filter(x => x.id.startsWith('B')).length === 99 && allBooks.filter(x => x.id.startsWith('C')).length === 102 && allBooks.filter(x => x.id.startsWith('D')).length === 90 && allBooks.filter(x => x.id.startsWith('E')).length === 82 && allBooks.filter(x => x.id.startsWith('F')).length === 81 && allBooks.filter(x => x.id.startsWith('G')).length === 82 && allBooks.filter(x => x.id.startsWith('H')).length === 71 && allBooks.filter(x => x.id.startsWith('I')).length === 71 && allBooks.filter(x => x.id.startsWith('J')).length === 76,
        'iteration covered aa 100 + A 99 + B 99 + C 102 + D 90 + E 82 + F 81 + G 82 + H 71 + I 71 + J 76');
    check(allBooks.every(x => x.lineCount === x.expectLines && x.wordCount === x.expectWords && x.phraseCount === x.expectPhrases && x.playCount === x.expectWords),
        'all 953 books render all lines/words and the right phrase count');
    check(allBooks.every(x => x.sectionCount === (x.id.startsWith('D') || x.id.startsWith('E') || x.id.startsWith('F') || x.id.startsWith('G') || x.id.startsWith('H') || x.id.startsWith('I') || x.id.startsWith('J') ? 3 : 2)), 'aa / A / B / C books hide the phrase section, D–J books show it');
    check(allBooks.every(x => x.title === x.expectTitle && x.firstEn === x.expectFirstEn && x.firstWord === x.expectFirstWord),
        'all 953 books render the right title and first line/word');
    check(allBooks.every(x => x.lineCount > 0 && x.wordCount > 0 && ((x.id.startsWith('D') || x.id.startsWith('E') || x.id.startsWith('F') || x.id.startsWith('G') || x.id.startsWith('H') || x.id.startsWith('I') || x.id.startsWith('J')) ? x.phraseCount > 0 : x.phraseCount === 0)), 'no empty book render, D–J have phrases');

    // every word in all levels carries an audio path
    check(await cdp.eval(`RAZ_LEVELS.every(lv => lv.books.every(b => b.words.every(w => typeof w.audio === 'string' && w.audio.startsWith('audio/'))))`), 'all levels and books carry word audio paths');

    // spot-check A content (A01 / A99) and boundary navigation
    await cdp.eval(`RazReading.state.levelId = 'A'; RazReading.state.bookId = 'A01'; RazReading.render(); true`);
    await sleep(200);
    check(await cdp.eval(`document.querySelector('#razApp .raz-book-title').textContent === 'Pond Animals'`), 'A01 title');
    check(await cdp.eval(`document.querySelectorAll('#razApp .raz-line').length === 8`), 'A01 has 8 lines');
    check(await cdp.eval(`document.querySelectorAll('#razApp .raz-word').length === 10`), 'A01 has 10 words');
    check(await cdp.eval(`document.querySelectorAll('#razApp .raz-section').length === 2 && document.querySelectorAll('#razApp .raz-phrase').length === 0`), 'A01 has no phrase section');
    check(await cdp.eval(`document.querySelector('#razApp .raz-crumb').textContent === 'A01 / 99'`), 'A pager count A01 / 99');
    check(await cdp.eval(`document.querySelector('#razApp [data-raz=prev]').disabled === true`), 'A prev disabled on first book');
    check(await cdp.eval(`document.querySelector('#razApp .raz-back-btn').textContent.includes('A 级书单')`), 'A reader back button says A 级书单');

    await cdp.eval(`RazReading.state.bookId = 'A99'; RazReading.render(); true`);
    await sleep(200);
    check(await cdp.eval(`document.querySelector('#razApp .raz-book-title').textContent === 'This Lizard'`), 'A99 title');
    check(await cdp.eval(`document.querySelectorAll('#razApp .raz-line').length === 8`), 'A99 has 8 lines');
    check(await cdp.eval(`document.querySelector('#razApp [data-raz=next]').disabled === true`), 'next disabled on last A book');
    check(await cdp.eval(`document.querySelector('#razApp [data-raz=prev]').disabled === false`), 'prev enabled on last A book');
    await cdp.eval(`document.querySelector('#razApp [data-raz=prev]').click()`);
    await sleep(200);
    check(await cdp.eval(`document.querySelector('#razApp .raz-book-title').textContent === 'Clean,Not Clean'`), 'prev from A99 goes to A98');

    // spot-check B content (B01 / B99)
    await cdp.eval(`RazReading.state.levelId = 'B'; RazReading.state.bookId = 'B01'; RazReading.render(); true`);
    await sleep(200);
    check(await cdp.eval(`document.querySelector('#razApp .raz-book-title').textContent === 'Taking Care of Chase'`), 'B01 title');
    check(await cdp.eval(`document.querySelectorAll('#razApp .raz-line').length === 8`), 'B01 has 8 lines');
    check(await cdp.eval(`document.querySelectorAll('#razApp .raz-word').length === 9`), 'B01 has 9 words');
    check(await cdp.eval(`document.querySelectorAll('#razApp .raz-section').length === 2 && document.querySelectorAll('#razApp .raz-phrase').length === 0`), 'B01 has no phrase section');
    check(await cdp.eval(`document.querySelector('#razApp .raz-crumb').textContent === 'B01 / 99'`), 'B pager count B01 / 99');

    await cdp.eval(`RazReading.state.bookId = 'B99'; RazReading.render(); true`);
    await sleep(200);
    check(await cdp.eval(`document.querySelector('#razApp .raz-book-title').textContent === 'This Turtle'`), 'B99 title');
    check(await cdp.eval(`document.querySelector('#razApp [data-raz=next]').disabled === true`), 'next disabled on last B book');
    await cdp.eval(`document.querySelector('#razApp [data-raz=prev]').click()`);
    await sleep(200);
    check(await cdp.eval(`document.querySelector('#razApp .raz-book-title').textContent === 'Make a Superhero'`), 'prev from B99 goes to B98');

    // A/B words get pronunciation buttons and audio paths too
    check(await cdp.eval(`[...document.querySelectorAll('#razApp .raz-word-play')].length === document.querySelectorAll('#razApp .raz-word').length`), 'B98 word play buttons match word cards');
    check(await cdp.eval(`RAZ_LEVELS[1].books.every(b => b.words.every(w => typeof w.audio === 'string' && w.audio.startsWith('audio/')))`), 'A words carry audio paths');

    // spot-check C content (C01 / C102) — generated from the PDFs
    await cdp.eval(`RazReading.state.levelId = 'C'; RazReading.state.bookId = 'C01'; RazReading.render(); true`);
    await sleep(200);
    check(await cdp.eval(`document.querySelector('#razApp .raz-book-title').textContent === 'What Is at the Zoo?'`), 'C01 title');
    check(await cdp.eval(`document.querySelectorAll('#razApp .raz-line').length === 8`), 'C01 has 8 page-lines (same-page sentences merged)');
    check(await cdp.eval(`document.querySelectorAll('#razApp .raz-word').length === 10`), 'C01 has 10 words');
    check(await cdp.eval(`document.querySelectorAll('#razApp .raz-section').length === 2 && document.querySelectorAll('#razApp .raz-phrase').length === 0`), 'C01 has no phrase section');
    check(await cdp.eval(`document.querySelector('#razApp .raz-crumb').textContent === 'C01 / 102'`), 'C pager count C01 / 102');

    await cdp.eval(`RazReading.state.bookId = 'C102'; RazReading.render(); true`);
    await sleep(200);
    check(await cdp.eval(`document.querySelector('#razApp .raz-book-title').textContent === 'My Tree House'`), 'C102 title');
    check(await cdp.eval(`document.querySelector('#razApp [data-raz=next]').disabled === true`), 'next disabled on last C book');
    await cdp.eval(`document.querySelector('#razApp [data-raz=prev]').click()`);
    await sleep(200);
    check(await cdp.eval(`document.querySelector('#razApp .raz-book-title').textContent === 'Making Music'`), 'prev from C102 goes to C101');

    // spot-check D content (D01 / D67 / D90)
    await cdp.eval(`RazReading.state.levelId = 'D'; RazReading.state.bookId = 'D01'; RazReading.render(); true`);
    await sleep(200);
    check(await cdp.eval(`document.querySelector('#razApp .raz-book-title').textContent === 'A Day for Dad'`), 'D01 title');
    check(await cdp.eval(`document.querySelectorAll('#razApp .raz-line').length === 8`), 'D01 has 8 lines');
    check(await cdp.eval(`document.querySelector('#razApp .raz-word-en').textContent === 'Father’s Day'`), 'D01 first word');
    check(await cdp.eval(`document.querySelectorAll('#razApp .raz-phrase').length === 4 && document.querySelector('#razApp').textContent.includes('重点短语')`), 'D01 has 4 phrases with phrase section');

    await cdp.eval(`RazReading.state.bookId = 'D67'; RazReading.render(); true`);
    await sleep(200);
    check(await cdp.eval(`document.querySelector('#razApp .raz-book-title').textContent === 'Tadpole Teasing'`), 'D67 title');
    check(await cdp.eval(`document.querySelectorAll('#razApp .raz-line').length === 10`), 'D67 has 10 page-lines');
    check(await cdp.eval(`document.querySelector('#razApp .raz-word-en').textContent === 'tadpoles'`), 'D67 first word');

    await cdp.eval(`RazReading.state.bookId = 'D90'; RazReading.render(); true`);
    await sleep(200);
    check(await cdp.eval(`document.querySelector('#razApp .raz-book-title').textContent === 'Workers'`), 'D90 title');
    check(await cdp.eval(`document.querySelector('#razApp [data-raz=next]').disabled === true`), 'next disabled on last D book');
    check(await cdp.eval(`document.querySelector('#razApp [data-raz=prev]').disabled === false`), 'prev enabled on last D book');
    await cdp.eval(`document.querySelector('#razApp [data-raz=prev]').click()`);
    await sleep(200);
    check(await cdp.eval(`document.querySelector('#razApp .raz-book-title').textContent === 'Why Does an Octopus Need Eight Arms?'`), 'prev from D90 goes to D89');

    // spot-check E / F / G content (E01 / E82, F01 / F81, G01 / G82)
    await cdp.eval(`RazReading.state.levelId = 'E'; RazReading.state.bookId = 'E01'; RazReading.render(); true`);
    await sleep(200);
    check(await cdp.eval(`document.querySelector('#razApp .raz-book-title').textContent === 'A Day of Firsts'`), 'E01 title');
    check(await cdp.eval(`document.querySelectorAll('#razApp .raz-line').length === 10`), 'E01 has 10 lines');
    check(await cdp.eval(`document.querySelectorAll('#razApp .raz-word').length === 12`), 'E01 has 12 words');
    check(await cdp.eval(`document.querySelectorAll('#razApp .raz-phrase').length === 4`), 'E01 has 4 phrases');
    check(await cdp.eval(`document.querySelector('#razApp .raz-crumb').textContent === 'E01 / 82'`), 'E pager count E01 / 82');
    await cdp.eval(`RazReading.state.bookId = 'E82'; RazReading.render(); true`);
    await sleep(200);
    check(await cdp.eval(`document.querySelector('#razApp .raz-book-title').textContent === 'Winter Sports'`), 'E82 title');
    check(await cdp.eval(`document.querySelector('#razApp [data-raz=next]').disabled === true`), 'next disabled on last E book');
    await cdp.eval(`document.querySelector('#razApp [data-raz=prev]').click()`);
    await sleep(200);
    check(await cdp.eval(`document.querySelector('#razApp .raz-book-title').textContent === 'Which Tree'`), 'prev from E82 goes to E81');

    await cdp.eval(`RazReading.state.levelId = 'F'; RazReading.state.bookId = 'F01'; RazReading.render(); true`);
    await sleep(200);
    check(await cdp.eval(`document.querySelector('#razApp .raz-book-title').textContent === 'A Clown Face'`), 'F01 title');
    check(await cdp.eval(`document.querySelectorAll('#razApp .raz-line').length === 10`), 'F01 has 10 lines');
    await cdp.eval(`RazReading.state.bookId = 'F81'; RazReading.render(); true`);
    await sleep(200);
    check(await cdp.eval(`document.querySelector('#razApp .raz-book-title').textContent === 'Who Needs Rain'`), 'F81 title');
    check(await cdp.eval(`document.querySelector('#razApp [data-raz=next]').disabled === true`), 'next disabled on last F book');
    await cdp.eval(`document.querySelector('#razApp [data-raz=prev]').click()`);
    await sleep(200);
    check(await cdp.eval(`document.querySelector('#razApp .raz-book-title').textContent === 'Where Is Cub'`), 'prev from F81 goes to F80');

    await cdp.eval(`RazReading.state.levelId = 'G'; RazReading.state.bookId = 'G01'; RazReading.render(); true`);
    await sleep(200);
    check(await cdp.eval(`document.querySelector('#razApp .raz-book-title').textContent === "A President's Day"`), 'G01 title');
    check(await cdp.eval(`document.querySelectorAll('#razApp .raz-line').length === 9`), 'G01 has 9 lines');
    await cdp.eval(`RazReading.state.bookId = 'G82'; RazReading.render(); true`);
    await sleep(200);
    check(await cdp.eval(`document.querySelector('#razApp .raz-book-title').textContent === 'Wiggly Worms'`), 'G82 title');
    check(await cdp.eval(`document.querySelector('#razApp [data-raz=next]').disabled === true`), 'next disabled on last G book');
    await cdp.eval(`document.querySelector('#razApp [data-raz=prev]').click()`);
    await sleep(200);
    check(await cdp.eval(`document.querySelector('#razApp .raz-book-title').textContent === 'Why Do Leaves Change Color'`), 'prev from G82 goes to G81');

    // spot-check H / I / J content (H01 / H71, I01 / I71, J01 / J76)
    await cdp.eval(`RazReading.state.levelId = 'H'; RazReading.state.bookId = 'H01'; RazReading.render(); true`);
    await sleep(200);
    check(await cdp.eval(`document.querySelector('#razApp .raz-book-title').textContent === 'A Desert Counting Book'`), 'H01 title');
    check(await cdp.eval(`document.querySelectorAll('#razApp .raz-line').length === 10`), 'H01 has 10 lines');
    check(await cdp.eval(`document.querySelectorAll('#razApp .raz-word').length === 12`), 'H01 has 12 words');
    check(await cdp.eval(`document.querySelectorAll('#razApp .raz-phrase').length === 4`), 'H01 has 4 phrases');
    check(await cdp.eval(`document.querySelector('#razApp .raz-crumb').textContent === 'H01 / 71'`), 'H pager count H01 / 71');
    await cdp.eval(`RazReading.state.bookId = 'H71'; RazReading.render(); true`);
    await sleep(200);
    check(await cdp.eval(`document.querySelector('#razApp .raz-book-title').textContent === 'Yellowstone A Place of Wild Wonders'`), 'H71 title');
    check(await cdp.eval(`document.querySelector('#razApp [data-raz=next]').disabled === true`), 'next disabled on last H book');
    await cdp.eval(`document.querySelector('#razApp [data-raz=prev]').click()`);
    await sleep(200);
    check(await cdp.eval(`document.querySelector('#razApp .raz-book-title').textContent === "Wing's Visit to Singapore"`), 'prev from H71 goes to H70');

    await cdp.eval(`RazReading.state.levelId = 'I'; RazReading.state.bookId = 'I01'; RazReading.render(); true`);
    await sleep(200);
    check(await cdp.eval(`document.querySelector('#razApp .raz-book-title').textContent === 'A Broken Leg for Bonk'`), 'I01 title');
    check(await cdp.eval(`document.querySelectorAll('#razApp .raz-line').length === 14`), 'I01 has 14 lines');
    check(await cdp.eval(`document.querySelectorAll('#razApp .raz-word').length === 13`), 'I01 has 13 words');
    check(await cdp.eval(`document.querySelectorAll('#razApp .raz-phrase').length === 4`), 'I01 has 4 phrases');
    check(await cdp.eval(`document.querySelector('#razApp .raz-crumb').textContent === 'I01 / 71'`), 'I pager count I01 / 71');
    await cdp.eval(`RazReading.state.bookId = 'I71'; RazReading.render(); true`);
    await sleep(200);
    check(await cdp.eval(`document.querySelector('#razApp .raz-book-title').textContent === 'Winter Vacation'`), 'I71 title');
    check(await cdp.eval(`document.querySelector('#razApp [data-raz=next]').disabled === true`), 'next disabled on last I book');
    await cdp.eval(`document.querySelector('#razApp [data-raz=prev]').click()`);
    await sleep(200);
    check(await cdp.eval(`document.querySelector('#razApp .raz-book-title').textContent === 'William Shakespeare'`), 'prev from I71 goes to I70');

    await cdp.eval(`RazReading.state.levelId = 'J'; RazReading.state.bookId = 'J01'; RazReading.render(); true`);
    await sleep(200);
    check(await cdp.eval(`document.querySelector('#razApp .raz-book-title').textContent === 'A Rainbow of Food'`), 'J01 title');
    check(await cdp.eval(`document.querySelectorAll('#razApp .raz-line').length === 13`), 'J01 has 13 lines');
    check(await cdp.eval(`document.querySelectorAll('#razApp .raz-word').length === 12`), 'J01 has 12 words');
    check(await cdp.eval(`document.querySelectorAll('#razApp .raz-phrase').length === 4`), 'J01 has 4 phrases');
    check(await cdp.eval(`document.querySelector('#razApp .raz-crumb').textContent === 'J01 / 76'`), 'J pager count J01 / 76');
    await cdp.eval(`RazReading.state.bookId = 'J76'; RazReading.render(); true`);
    await sleep(200);
    check(await cdp.eval(`document.querySelector('#razApp .raz-book-title').textContent === 'Wonders of Nature'`), 'J76 title');
    check(await cdp.eval(`document.querySelector('#razApp [data-raz=next]').disabled === true`), 'next disabled on last J book');
    await cdp.eval(`document.querySelector('#razApp [data-raz=prev]').click()`);
    await sleep(200);
    check(await cdp.eval(`document.querySelector('#razApp .raz-book-title').textContent === 'Wiggly Worms'`), 'prev from J76 goes to J75');

    // spot-check aa content (aa38 / aa100)
    await cdp.eval(`RazReading.state.levelId = 'aa'; RazReading.state.bookId = 'aa38'; RazReading.render(); true`);
    await sleep(200);
    check(await cdp.eval(`document.querySelector('#razApp .raz-book-title').textContent === 'Ten'`), 'aa38 title');
    check(await cdp.eval(`document.querySelectorAll('#razApp .raz-line').length === 8`), 'aa38 has 8 lines');
    await cdp.eval(`RazReading.state.bookId = 'aa100'; RazReading.render(); true`);
    await sleep(200);
    check(await cdp.eval(`document.querySelector('#razApp .raz-book-title').textContent === 'These Are Opposites'`), 'aa100 title');
    check(await cdp.eval(`document.querySelector('#razApp [data-raz=next]').disabled === true`), 'next disabled on last aa book');
    await cdp.eval(`document.querySelector('#razApp [data-raz=prev]').click()`);
    await sleep(200);
    check(await cdp.eval(`document.querySelector('#razApp .raz-book-title').textContent === 'The Market'`), 'prev from aa100 goes to aa99');

    // ---------- 7. nested back navigation ----------
    await cdp.eval(`document.querySelector('#razApp [data-raz=books]').click()`);
    await sleep(200);
    check(await cdp.eval(`document.querySelectorAll('#razApp .raz-book-card').length === 100`), 'reader back -> aa book list');
    check(await cdp.eval(`document.querySelector('.game-container').scrollTop === 0`), 'book list scrolls to top');
    await cdp.eval(`document.querySelector('#razApp [data-raz=levels]').click()`);
    await sleep(200);
    check(await cdp.eval(`document.querySelectorAll('#razApp .raz-level-card').length === 11`), 'aa book list back -> level view');
    await cdp.eval(`document.querySelectorAll('#razApp [data-raz=level]')[1].click()`);
    await sleep(200);
    check(await cdp.eval(`document.querySelectorAll('#razApp .raz-book-card').length === 99`), 'A level opens the 99-book list');
    check(await cdp.eval(`document.querySelector('#razApp h1').textContent.includes('A 级书单')`), 'A 级书单 heading');
    await cdp.eval(`document.querySelector('#razApp [data-raz=levels]').click()`);
    await sleep(200);
    await cdp.eval(`document.querySelectorAll('#razApp [data-raz=level]')[2].click()`);
    await sleep(200);
    check(await cdp.eval(`document.querySelectorAll('#razApp .raz-book-card').length === 99`), 'B level opens the 99-book list');
    await cdp.eval(`document.querySelector('#razApp [data-raz=levels]').click()`);
    await sleep(200);
    await cdp.eval(`document.querySelectorAll('#razApp [data-raz=level]')[3].click()`);
    await sleep(200);
    check(await cdp.eval(`document.querySelectorAll('#razApp .raz-book-card').length === 102`), 'C level opens the 102-book list');
    await cdp.eval(`document.querySelector('#razApp [data-raz=levels]').click()`);
    await sleep(200);
    await cdp.eval(`document.querySelectorAll('#razApp [data-raz=level]')[4].click()`);
    await sleep(200);
    check(await cdp.eval(`document.querySelectorAll('#razApp .raz-book-card').length === 90`), 'D level opens the 90-book list');
    await cdp.eval(`document.querySelector('#razApp [data-raz=levels]').click()`);
    await sleep(200);
    await cdp.eval(`document.querySelectorAll('#razApp [data-raz=level]')[5].click()`);
    await sleep(200);
    check(await cdp.eval(`document.querySelectorAll('#razApp .raz-book-card').length === 82`), 'E level opens the 82-book list');
    check(await cdp.eval(`document.querySelector('#razApp h1').textContent.includes('E 级书单')`), 'E 级书单 heading');
    await cdp.eval(`document.querySelector('#razApp [data-raz=levels]').click()`);
    await sleep(200);
    await cdp.eval(`document.querySelectorAll('#razApp [data-raz=level]')[6].click()`);
    await sleep(200);
    check(await cdp.eval(`document.querySelectorAll('#razApp .raz-book-card').length === 81`), 'F level opens the 81-book list');
    await cdp.eval(`document.querySelector('#razApp [data-raz=levels]').click()`);
    await sleep(200);
    await cdp.eval(`document.querySelectorAll('#razApp [data-raz=level]')[7].click()`);
    await sleep(200);
    check(await cdp.eval(`document.querySelectorAll('#razApp .raz-book-card').length === 82`), 'G level opens the 82-book list');
    await cdp.eval(`document.querySelector('#razApp [data-raz=levels]').click()`);
    await sleep(200);
    check(await cdp.eval(`document.querySelectorAll('#razApp .raz-level-card').length === 11`), 'G book list back -> level view');
    await cdp.eval(`document.querySelectorAll('#razApp [data-raz=level]')[8].click()`);
    await sleep(200);
    check(await cdp.eval(`document.querySelectorAll('#razApp .raz-book-card').length === 71`), 'H level opens the 71-book list');
    check(await cdp.eval(`document.querySelector('#razApp h1').textContent.includes('H 级书单')`), 'H 级书单 heading');
    await cdp.eval(`document.querySelector('#razApp [data-raz=levels]').click()`);
    await sleep(200);
    await cdp.eval(`document.querySelectorAll('#razApp [data-raz=level]')[9].click()`);
    await sleep(200);
    check(await cdp.eval(`document.querySelectorAll('#razApp .raz-book-card').length === 71`), 'I level opens the 71-book list');
    await cdp.eval(`document.querySelector('#razApp [data-raz=levels]').click()`);
    await sleep(200);
    await cdp.eval(`document.querySelectorAll('#razApp [data-raz=level]')[10].click()`);
    await sleep(200);
    check(await cdp.eval(`document.querySelectorAll('#razApp .raz-book-card').length === 76`), 'J level opens the 76-book list');
    await cdp.eval(`document.querySelector('#razApp [data-raz=levels]').click()`);
    await sleep(200);
    check(await cdp.eval(`document.querySelectorAll('#razApp .raz-level-card').length === 11`), 'J book list back -> level view');
    await cdp.eval(`backToGamesCollection()`);
    await sleep(200);
    check(await cdp.eval(`document.getElementById('gamesCollectionScreen').style.display === 'flex'`), 'back to collection');
    check(await cdp.eval(`document.getElementById('razScreen').style.display === 'none'`), 'RAZ screen hidden after back');

    // ---------- 8. re-entry resets to level view; word game still works ----------
    await cdp.eval(`document.querySelectorAll('.game-card')[1].click()`);
    await sleep(300);
    check(await cdp.eval(`document.getElementById('razScreen').style.display === 'flex'`), 're-enter RAZ from card');
    check(await cdp.eval(`document.querySelectorAll('#razApp .raz-level-card').length === 11`), 're-entry resets to level view');
    await cdp.eval(`backToGamesCollection()`);
    await sleep(200);

    await cdp.eval(`document.querySelectorAll('.game-card')[0].click()`);
    await sleep(300);
    check(await cdp.eval(`document.getElementById('wordGameStartScreen').style.display === 'flex'`), 'word game still opens from collection');
    check(await cdp.eval(`document.getElementById('razScreen').style.display === 'none'`), 'RAZ hidden when entering word game');
    await cdp.eval(`openWordRelations()`);
    await sleep(250);
    check(await cdp.eval(`document.getElementById('wordRelationsScreen').style.display === 'flex'`), 'word relations screen still opens');
    await cdp.eval(`backToWordSetup()`);
    await sleep(200);
    await cdp.eval(`openWordAnimations()`);
    await sleep(300);
    check(await cdp.eval(`document.getElementById('wordAnimScreen').style.display === 'flex'`), 'word animation screen still opens');
    await cdp.eval(`backToGamesCollection()`);
    await sleep(200);
    check(await cdp.eval(`document.getElementById('gamesCollectionScreen').style.display === 'flex'`), 'word game back to collection');

    // ---------- 9. mobile ----------
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
    await sleep(400);
    await cdp.eval(`selectGame('raz-reading')`);
    await sleep(300);
    await cdp.screenshot('75-raz-mobile-levels.png');
    const over1 = await cdp.eval(`(() => { const c = document.querySelector('.game-container'); return { sw: c.scrollWidth, cw: c.clientWidth }; })()`);
    check(over1.sw <= over1.cw + 1, 'no horizontal overflow on mobile levels: ' + JSON.stringify(over1));
    check(await cdp.eval(`document.querySelectorAll('#razApp .raz-level-card').length === 11`), 'eleven level cards on mobile');
    check(await cdp.eval(`getComputedStyle(document.querySelector('#razApp .raz-level-list')).gridTemplateColumns.split(' ').length === 2`), 'mobile level grid is 2 columns');
    check(await cdp.eval(`document.querySelector('#razApp .raz-note').getBoundingClientRect().bottom <= window.innerHeight`), 'all 11 level cards fit in one 390x844 mobile screen (no scroll)');

    await cdp.eval(`document.querySelectorAll('#razApp .raz-level-card')[0].click()`);
    await sleep(250);
    await cdp.screenshot('76-raz-mobile-aa-books.png');
    const over2 = await cdp.eval(`(() => { const c = document.querySelector('.game-container'); return { sw: c.scrollWidth, cw: c.clientWidth }; })()`);
    check(over2.sw <= over2.cw + 1, 'no horizontal overflow on mobile book list: ' + JSON.stringify(over2));
    check(await cdp.eval(`getComputedStyle(document.querySelector('.raz-book-grid')).gridTemplateColumns.split(' ').length === 2`), 'mobile book grid is 2 columns');
    check(await cdp.eval(`document.querySelector('#razApp .raz-book-card .raz-title-play').getBoundingClientRect().width >= 36`), 'mobile card title play button is at least 36px');

    await cdp.eval(`document.querySelector('#razApp .raz-book-card').click()`);
    await sleep(300);
    await cdp.screenshot('77-raz-mobile-aa-reader.png');
    const over3 = await cdp.eval(`(() => { const c = document.querySelector('.game-container'); return { sw: c.scrollWidth, cw: c.clientWidth }; })()`);
    check(over3.sw <= over3.cw + 1, 'no horizontal overflow on mobile reader: ' + JSON.stringify(over3));
    const btnSizesMobile = await cdp.eval(`(() => ({ line: document.querySelector('#razApp .raz-line-play').getBoundingClientRect().width, word: document.querySelector('#razApp .raz-word-play').getBoundingClientRect().width, title: document.querySelector('#razApp .raz-title-play').getBoundingClientRect().width }))()`);
    check(btnSizesMobile.line >= 44 && btnSizesMobile.word >= 40 && btnSizesMobile.title >= 44, 'mobile pronunciation buttons enlarged: ' + JSON.stringify(btnSizesMobile));
    await cdp.eval(`document.querySelector('.game-container').scrollTop = 99999`);
    await sleep(200);
    await cdp.screenshot('78-raz-mobile-aa-reader-bottom.png');
    const over4 = await cdp.eval(`(() => { const c = document.querySelector('.game-container'); return { sw: c.scrollWidth, cw: c.clientWidth }; })()`);
    check(over4.sw <= over4.cw + 1, 'no horizontal overflow on mobile reader bottom: ' + JSON.stringify(over4));

    // reset viewport
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });
    await sleep(200);

    // ---------- 9b. prefetch progress bar: intermediate state (slow fetch) ----------
    await cdp.eval(`(() => { window.__realFetch = window.fetch.bind(window); window.fetch = (...args) => new Promise((res, rej) => setTimeout(() => window.__realFetch(...args).then(res, rej), 120)); return true; })()`);
    await cdp.eval(`RazReading.state.levelId = 'D'; RazReading.state.bookId = 'D01'; RazReading.state.query = ''; RazReading.render(); true`);
    await sleep(250);
    check(await cdp.eval(`(() => { const bar = document.getElementById('razPrefetch'); return !!bar && !bar.hidden && RazReading._prefetchDone > 0 && RazReading._prefetchDone < RazReading._prefetchTotal; })()`), 'prefetch progress bar: visible with partial progress');
    check(await cdp.eval(`(() => { const c = document.getElementById('razPrefetchCount').textContent; const w = document.getElementById('razPrefetchFill').style.width; return /^\\d+\\/\\d+$/.test(c) && /%$/.test(w) && w !== '0%' && w !== '100%'; })()`), 'prefetch progress bar: count and width update while loading');
    await cdp.eval(`window.fetch = window.__realFetch; true`);
    await waitFor(cdp, `RazReading._prefetchDone === RazReading._prefetchTotal && RazReading._prefetchTotal > 0`, 20000, 'D01 prefetch after slow fetch');

    // ---------- 10. console ----------
    const pageErrors = cdp.exceptions.concat(cdp.consoleLogs.filter(l => /error/i.test(l)));
    const relevant = pageErrors.filter(e => !/favicon|net::|Failed to load/i.test(e));
    check(relevant.length === 0, 'no JS errors in console: ' + JSON.stringify(relevant.slice(0, 5)));

    ws.close();
    console.log('\n===== summary =====');
    console.log('failures:', failures.length);
    if (failures.length) {
        failures.forEach(f => console.log(' -', f));
        process.exit(1);
    }
    console.log('ALL RAZ READING E2E CHECKS PASSED');
}

main().catch(err => {
    console.error('E2E crashed:', err);
    process.exit(1);
});
