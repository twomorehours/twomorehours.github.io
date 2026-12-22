// End-to-end test for the RAZ reading game (Chrome DevTools Protocol).
// Covers: collection entry, level → book list → reader, translations toggle,
// vocabulary/phrase sections, pager, all 92 books, navigation, mobile layout.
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

    // ---------- 1. level view ----------
    await cdp.eval(`selectGame('raz-reading')`);
    await sleep(300);
    check(await cdp.eval(`document.getElementById('razScreen').style.display === 'flex'`), 'RAZ screen visible');
    check(await cdp.eval(`document.getElementById('gamesCollectionScreen').style.display === 'none'`), 'collection hidden');
    check(await cdp.eval(`document.getElementById('wordGameStartScreen').style.display === 'none'`), 'word game screen hidden');
    check(await cdp.eval(`typeof RAZ_LEVELS === 'object' && RAZ_LEVELS.length === 1 && RAZ_LEVELS[0].books.length === 92`), 'RAZ data loaded in page');
    check(await cdp.eval(`document.querySelectorAll('#razApp [data-raz=level]').length === 1`), 'one level card');
    check(await cdp.eval(`document.querySelector('.raz-level-card').textContent.includes('D 级')`), 'level card shows D 级');
    check(await cdp.eval(`document.querySelector('.raz-level-card').textContent.includes('92 本绘本')`), 'level card shows book count');
    await cdp.screenshot('71-raz-levels.png');

    // ---------- 2. book list ----------
    await cdp.eval(`document.querySelector('#razApp [data-raz=level]').click()`);
    await sleep(250);
    check(await cdp.eval(`document.querySelectorAll('#razApp .raz-book-card').length === 92`), '92 book cards');
    check(await cdp.eval(`document.querySelector('#razApp h1').textContent.includes('D 级书单')`), 'D 级书单 heading');
    check(await cdp.eval(`document.querySelectorAll('#razApp .raz-book-card')[0].textContent.includes('Grow, Vegetables, Grow!')`), 'first book card title');
    check(await cdp.eval(`document.querySelectorAll('#razApp .raz-book-card')[91].textContent.includes('So Many Fish')`), 'last book card title');
    await cdp.screenshot('72-raz-books.png');

    // ---------- 3. reader ----------
    await cdp.eval(`document.querySelector('#razApp .raz-book-card').click()`);
    await sleep(250);
    check(await cdp.eval(`document.querySelector('#razApp .raz-book-title').textContent === 'Grow, Vegetables, Grow!'`), 'book detail title D01');
    check(await cdp.eval(`document.querySelector('#razApp .raz-book-zh').textContent === '蔬菜，快长大！'`), 'book detail titleZh D01');
    check(await cdp.eval(`document.querySelectorAll('#razApp .raz-line').length === 8`), 'D01 has 8 lines');
    check(await cdp.eval(`document.querySelectorAll('#razApp .raz-word').length === 10`), 'D01 has 10 words');
    check(await cdp.eval(`document.querySelectorAll('#razApp .raz-phrase').length === 3`), 'D01 has 3 phrases');
    check(await cdp.eval(`document.querySelector('#razApp .raz-line-en').textContent === 'I water the carrot plants. Grow, carrots, grow!'`), 'first line text');
    check(await cdp.eval(`getComputedStyle(document.querySelector('#razApp .raz-line-zh')).display === 'none'`), 'translation hidden by default');
    check(await cdp.eval(`document.querySelector('#razApp [data-raz=toggle-zh]').textContent === '显示译文'`), 'toggle says 显示译文 by default');
    check(await cdp.eval(`document.querySelector('#razApp [data-raz=toggle-zh]').getAttribute('aria-pressed') === 'false'`), 'toggle aria-pressed false by default');
    check(await cdp.eval(`document.querySelector('#razApp .raz-line-zh').textContent.includes('我给胡萝卜苗浇水')`), 'first translation text');
    check(await cdp.eval(`document.querySelector('#razApp .raz-crumb').textContent === 'D01 / 92'`), 'pager count D01 / 92');
    check(await cdp.eval(`document.querySelector('#razApp [data-raz=prev]').disabled === true`), 'prev disabled on first book');
    check(await cdp.eval(`document.querySelector('#razApp [data-raz=next]').disabled === false`), 'next enabled on first book');
    await cdp.screenshot('73-raz-reader.png');

    // ---------- 3b. word pronunciation buttons ----------
    check(await cdp.eval(`document.querySelectorAll('#razApp .raz-word-play').length === 10`), '10 word pronunciation buttons on D01');
    check(await cdp.eval(`document.querySelector('#razApp .raz-word-play').getAttribute('aria-label').includes('water')`), 'play button has aria-label');
    check(await cdp.eval(`RAZ_LEVELS[0].books[0].words.every(w => typeof w.audio === 'string' && w.audio.startsWith('audio/'))`), 'D01 words carry audio paths');
    await cdp.eval(`(() => {
        window.__played = [];
        Audio.prototype.play = function () {
            window.__played.push({ src: this.src, rate: this.playbackRate });
            return Promise.resolve();
        };
        return true;
    })()`);
    await cdp.eval(`document.querySelector('#razApp .raz-word-play').click()`);
    await sleep(120);
    let played = await cdp.eval(`window.__played`);
    check(played.length === 1 && /\/audio\/words\/[0-9a-f]{16}\.mp3$/.test(played[0].src) && played[0].rate === 1,
        'word play uses pre-generated audio: ' + JSON.stringify(played));
    await cdp.eval(`(() => {
        const i = [...document.querySelectorAll('#razApp .raz-word-en')].findIndex(el => el.textContent === 'pepper');
        document.querySelectorAll('#razApp .raz-word-play')[i].click();
        return i;
    })()`);
    await sleep(120);
    played = await cdp.eval(`window.__played`);
    check(played.length === 2 && /\/audio\/raz\/[0-9a-f]{16}\.mp3$/.test(played[1].src),
        'new RAZ word play uses audio/raz clip: ' + JSON.stringify(played));

    // ---------- 4. translation toggle ----------
    await cdp.eval(`document.querySelector('#razApp [data-raz=toggle-zh]').click()`);
    await sleep(150);
    check(await cdp.eval(`getComputedStyle(document.querySelector('#razApp .raz-line-zh')).display !== 'none'`), 'toggle shows translations');
    check(await cdp.eval(`document.querySelector('#razApp [data-raz=toggle-zh]').textContent === '隐藏译文'`), 'toggle label becomes 隐藏译文');
    check(await cdp.eval(`document.querySelector('#razApp [data-raz=toggle-zh]').getAttribute('aria-pressed') === 'true'`), 'toggle aria-pressed true');
    await cdp.screenshot('74-raz-reader-zh-shown.png');
    await cdp.eval(`document.querySelector('#razApp [data-raz=toggle-zh]').click()`);
    await sleep(150);
    check(await cdp.eval(`getComputedStyle(document.querySelector('#razApp .raz-line-zh')).display === 'none'`), 'toggle hides translations again');
    check(await cdp.eval(`document.querySelector('#razApp [data-raz=toggle-zh]').textContent === '显示译文'`), 'toggle label becomes 显示译文');

    // ---------- 5. prev/next + scroll top ----------
    await cdp.eval(`document.querySelector('.game-container').scrollTop = 99999`);
    await sleep(80);
    await cdp.eval(`document.querySelector('#razApp [data-raz=next]').click()`);
    await sleep(250);
    check(await cdp.eval(`document.querySelector('#razApp .raz-book-title').textContent === 'Bees Feed Me'`), 'next goes to D02');
    check(await cdp.eval(`document.querySelector('#razApp .raz-crumb').textContent === 'D02 / 92'`), 'pager count D02 / 92');
    check(await cdp.eval(`document.querySelector('.game-container').scrollTop === 0`), 'next book scrolls back to top');
    check(await cdp.eval(`document.querySelector('#razApp [data-raz=prev]').disabled === false`), 'prev enabled on D02');
    await cdp.eval(`document.querySelector('#razApp [data-raz=prev]').click()`);
    await sleep(250);
    check(await cdp.eval(`document.querySelector('#razApp .raz-book-title').textContent === 'Grow, Vegetables, Grow!'`), 'prev goes back to D01');

    // ---------- 6. last book + all 92 books render ----------
    await cdp.eval(`document.querySelector('#razApp [data-raz=books]').click()`);
    await sleep(200);
    check(await cdp.eval(`document.querySelectorAll('#razApp .raz-book-card').length === 92`), 'back to book list from reader');

    const allBooks = await cdp.eval(`(() => {
        const books = RAZ_LEVELS[0].books;
        const out = [];
        RazReading.state.levelId = 'D';
        for (const b of books) {
            RazReading.state.bookId = b.id;
            RazReading.render();
            out.push({
                id: b.id,
                lineCount: document.querySelectorAll('#razApp .raz-line').length,
                wordCount: document.querySelectorAll('#razApp .raz-word').length,
                playCount: document.querySelectorAll('#razApp .raz-word-play').length,
                phraseCount: document.querySelectorAll('#razApp .raz-phrase').length,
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
        return out;
    })()`);
    check(allBooks.length === 92, 'iterated all 92 books');
    check(allBooks.every(x => x.lineCount === x.expectLines && x.wordCount === x.expectWords && x.phraseCount === x.expectPhrases && x.playCount === x.expectWords),
        'all 92 books render all lines/words/phrases');
    check(allBooks.every(x => x.title === x.expectTitle && x.firstEn === x.expectFirstEn && x.firstWord === x.expectFirstWord),
        'all 92 books render the right title and first line/word');
    check(allBooks.every(x => x.lineCount > 0 && x.wordCount > 0 && x.phraseCount > 0), 'no empty book render');

    // spot-check the newly added D21–D92 content
    check(await cdp.eval(`RAZ_LEVELS[0].books.slice(20).every(b => b.words.every(w => typeof w.audio === 'string' && w.audio.startsWith('audio/')))`), 'D21–D92 words carry audio paths');
    await cdp.eval(`RazReading.state.bookId = 'D21'; RazReading.render(); true`);
    await sleep(200);
    check(await cdp.eval(`document.querySelector('#razApp .raz-book-title').textContent === 'Tadpole Teasing'`), 'D21 title');
    check(await cdp.eval(`document.querySelectorAll('#razApp .raz-line').length === 7`), 'D21 has 7 lines');
    check(await cdp.eval(`document.querySelector('#razApp .raz-word-en').textContent === 'tadpole'`), 'D21 first word');

    // spot-check the first of the new D41–D92 books
    await cdp.eval(`RazReading.state.bookId = 'D41'; RazReading.render(); true`);
    await sleep(200);
    check(await cdp.eval(`document.querySelector('#razApp .raz-book-title').textContent === 'My New School'`), 'D41 title');
    check(await cdp.eval(`document.querySelectorAll('#razApp .raz-line').length === 9`), 'D41 has 9 lines');
    check(await cdp.eval(`document.querySelector('#razApp .raz-word-en').textContent === 'school'`), 'D41 first word');

    // jump to last book via pager
    await cdp.eval(`RazReading.state.bookId = 'D92'; RazReading.render(); true`);
    await sleep(200);
    check(await cdp.eval(`document.querySelector('#razApp .raz-book-title').textContent === 'So Many Fish'`), 'D92 title');
    check(await cdp.eval(`document.querySelector('#razApp [data-raz=next]').disabled === true`), 'next disabled on last book');
    check(await cdp.eval(`document.querySelector('#razApp [data-raz=prev]').disabled === false`), 'prev enabled on last book');
    await cdp.eval(`document.querySelector('#razApp [data-raz=prev]').click()`);
    await sleep(200);
    check(await cdp.eval(`document.querySelector('#razApp .raz-book-title').textContent === 'These Bees'`), 'prev from D92 goes to D91');

    // ---------- 7. nested back navigation ----------
    await cdp.eval(`document.querySelector('#razApp [data-raz=books]').click()`);
    await sleep(200);
    check(await cdp.eval(`document.querySelectorAll('#razApp .raz-book-card').length === 92`), 'reader back -> book list');
    check(await cdp.eval(`document.querySelector('.game-container').scrollTop === 0`), 'book list scrolls to top');
    await cdp.eval(`document.querySelector('#razApp [data-raz=levels]').click()`);
    await sleep(200);
    check(await cdp.eval(`document.querySelectorAll('#razApp .raz-level-card').length === 1`), 'book list back -> level view');
    await cdp.eval(`backToGamesCollection()`);
    await sleep(200);
    check(await cdp.eval(`document.getElementById('gamesCollectionScreen').style.display === 'flex'`), 'back to collection');
    check(await cdp.eval(`document.getElementById('razScreen').style.display === 'none'`), 'RAZ screen hidden after back');

    // ---------- 8. re-entry resets to level view; word game still works ----------
    await cdp.eval(`document.querySelectorAll('.game-card')[1].click()`);
    await sleep(300);
    check(await cdp.eval(`document.getElementById('razScreen').style.display === 'flex'`), 're-enter RAZ from card');
    check(await cdp.eval(`document.querySelectorAll('#razApp .raz-level-card').length === 1`), 're-entry resets to level view');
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

    await cdp.eval(`document.querySelector('#razApp .raz-level-card').click()`);
    await sleep(250);
    await cdp.screenshot('76-raz-mobile-books.png');
    const over2 = await cdp.eval(`(() => { const c = document.querySelector('.game-container'); return { sw: c.scrollWidth, cw: c.clientWidth }; })()`);
    check(over2.sw <= over2.cw + 1, 'no horizontal overflow on mobile book list: ' + JSON.stringify(over2));
    check(await cdp.eval(`getComputedStyle(document.querySelector('.raz-book-grid')).gridTemplateColumns.split(' ').length === 2`), 'mobile book grid is 2 columns');

    await cdp.eval(`document.querySelector('#razApp .raz-book-card').click()`);
    await sleep(300);
    await cdp.screenshot('77-raz-mobile-reader.png');
    const over3 = await cdp.eval(`(() => { const c = document.querySelector('.game-container'); return { sw: c.scrollWidth, cw: c.clientWidth }; })()`);
    check(over3.sw <= over3.cw + 1, 'no horizontal overflow on mobile reader: ' + JSON.stringify(over3));
    await cdp.eval(`document.querySelector('.game-container').scrollTop = 99999`);
    await sleep(200);
    await cdp.screenshot('78-raz-mobile-reader-bottom.png');
    const over4 = await cdp.eval(`(() => { const c = document.querySelector('.game-container'); return { sw: c.scrollWidth, cw: c.clientWidth }; })()`);
    check(over4.sw <= over4.cw + 1, 'no horizontal overflow on mobile reader bottom: ' + JSON.stringify(over4));

    // reset viewport
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });
    await sleep(200);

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
