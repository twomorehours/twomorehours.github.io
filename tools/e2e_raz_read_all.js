// End-to-end test for RAZ「读全本」: one button per book card + reader toggle that
// plays the book title and then every line in order, highlights/scrolls the
// current line, stops on manual playback / navigation, and falls back to TTS.
// Usage: node tools/e2e_raz_read_all.js   (needs local static server + Chrome CDP)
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

const STATE = `JSON.stringify({
    bookId: RazReading.state.bookId,
    readingAll: RazReading.state.readingAll,
    readAllBookId: RazReading.state.readAllBookId,
    playingLine: RazReading.state.playingLine,
    playingTitle: RazReading.state.playingTitle
})`;
const BTN_TEXT = `document.querySelector('#razApp [data-raz="read-all"]').textContent`;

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
    await cdp.eval(`selectGame('raz-reading')`);
    await waitFor(cdp, `typeof RazReading !== 'undefined' && typeof RAZ_LEVELS === 'object'`, 15000, 'RAZ index load');
    await cdp.eval(`Promise.all(RAZ_LEVELS.map(lv => RazReading.loadLevel(lv.id))).then(() => true)`);

    // Stub audio: record every play() so the test can drive 'ended' events itself.
    await cdp.eval(`(() => {
        window.__played = [];
        Audio.prototype.play = function () {
            window.__played.push((RazReading._audioBlobToSrc && RazReading._audioBlobToSrc.get(this.src)) || this.src);
            this.paused = false;
            return Promise.resolve();
        };
        Audio.prototype.pause = function () { this.paused = true; };
        return true;
    })()`);

    // ---------- 1. every book card gets a 读全本 button ----------
    await cdp.eval(`RazReading.state.levelId = 'D'; RazReading.state.bookId = null; RazReading.state.query = ''; RazReading.render(); true`);
    await sleep(200);
    check(await cdp.eval(`document.querySelectorAll('#razApp .raz-book-card').length === 90`), 'D list: 90 book cards');
    check(await cdp.eval(`document.querySelectorAll('#razApp .raz-book-card [data-raz="read-all"]').length === 90`), 'D list: one 读全本 button per book card');
    check(await cdp.eval(`[...document.querySelectorAll('#razApp .raz-book-card')].every(c => c.querySelectorAll('[data-raz="read-all"]').length === 1)`), 'D list: each card has exactly one 读全本 button');
    check(await cdp.eval(`document.querySelectorAll('#razApp [data-raz="read-all"].raz-read-all-btn').length === 90`), 'D list: buttons use raz-read-all-btn');
    check(await cdp.eval(`[...document.querySelectorAll('#razApp [data-raz="read-all"]')].every(b => b.textContent === '🔊 读全本' && b.getAttribute('aria-pressed') === 'false' && b.tagName === 'BUTTON' && b.type === 'button')`), 'D list: buttons are labelled 读全本');
    check(await cdp.eval(`[...document.querySelectorAll('#razApp [data-raz="read-all"]')].every(b => b.getAttribute('aria-label') === '读全本：' + RAZ_LEVELS.find(l => l.id === 'D').books.find(x => x.id === b.getAttribute('data-book')).title)`), 'D list: aria-label names the book');
    check(await cdp.eval(`[...document.querySelectorAll('#razApp [data-raz="read-all"]')].every(b => !b.classList.contains('raz-us-btn'))`), 'D list: 读全本 buttons are not US/UK hold buttons');
    await cdp.screenshot('124-raz-read-all-books.png');

    // ---------- 2. list button opens the reader and starts from the title ----------
    await cdp.eval(`window.__played = []; document.querySelector('#razApp .raz-book-card[data-book="D01"] [data-raz="read-all"]').click(); true`);
    await sleep(150);
    check(await cdp.eval(`RazReading.state.bookId === 'D01'`), 'list 读全本 opens D01');
    check(await cdp.eval(`document.querySelector('#razApp .raz-book-title').textContent === 'A Day for Dad'`), 'reader shows D01');
    check(await cdp.eval(`JSON.parse(${STATE}).readingAll === true && JSON.parse(${STATE}).readAllBookId === 'D01'`), 'list 读全本 starts reading state');
    check(await cdp.eval(`JSON.parse(${STATE}).playingTitle === 'D01' && JSON.parse(${STATE}).playingLine === -1`), 'reading starts with the title');
    const d01 = await cdp.eval(`(() => { const b = RAZ_LEVELS.find(l => l.id === 'D').books.find(x => x.id === 'D01'); return { titleAudioUs: b.titleAudioUs, lines: b.lines.map(l => l.audioUs) }; })()`);
    check(await cdp.eval(`window.__played.length === 1 && window.__played[0].endsWith('/' + ${JSON.stringify(d01.titleAudioUs)})`), 'title audio (US) is played first');
    check(await cdp.eval(`document.querySelector('#razApp .raz-title-play').classList.contains('is-playing') && document.querySelector('#razApp .raz-title-play').textContent === '⏸'`), 'title button shows its playing state');
    check((await cdp.eval(BTN_TEXT)).startsWith('⏹ 停止'), 'reader 读全本 button becomes a stop button');
    check(await cdp.eval(`document.querySelectorAll('#razApp [data-raz="read-all"]').length === 1 && document.querySelector('#razApp [data-raz="read-all"]').getAttribute('aria-pressed') === 'true'`), 'reader has one active 读全本 button');

    // ---------- 3. ended title -> line 1, highlighted + auto scroll ----------
    await cdp.eval(`RazReading._lineAudioEl.dispatchEvent(new Event('ended')); true`);
    await sleep(500);
    check(await cdp.eval(`JSON.parse(${STATE}).playingLine === 0 && JSON.parse(${STATE}).playingTitle === null`), 'title ended -> plays line 1');
    check(await cdp.eval(`document.querySelector('#razApp .raz-line[data-li="0"]').classList.contains('is-playing')`), 'first line gets highlighted');
    check(await cdp.eval(`document.querySelector('#razApp .raz-line-play[data-li="0"]').textContent === '⏸'`), 'first line button shows pause');
    check(await cdp.eval(`window.__played.length === 2 && window.__played[1].endsWith('/' + ${JSON.stringify(d01.lines[0])})`), 'first line audio (US) plays after title');
    check((await cdp.eval(BTN_TEXT)) === '⏹ 停止 1/8', 'stop button shows line progress 1/8');
    check(await cdp.eval(`document.querySelector('#razApp .raz-line[data-li="0"]').getBoundingClientRect().top >= 0`), 'current line is scrolled into view');

    // ---------- 4. read through the whole book in order ----------
    const lineCount = 8;
    for (let i = 0; i < lineCount; i++) {
        await cdp.eval(`RazReading._lineAudioEl.dispatchEvent(new Event('ended')); true`);
        await sleep(i === lineCount - 1 ? 250 : 500);
        if (i < lineCount - 1) {
            const st = JSON.parse(await cdp.eval(STATE));
            check(st.playingLine === i + 1 && st.readingAll === true, `line ${i + 1} ended -> line ${i + 2}`);
            check(await cdp.eval(`document.querySelector('#razApp .raz-line.is-playing').getAttribute('data-li') === '${i + 1}'`), `only line ${i + 2} is highlighted`);
        }
    }
    check(await cdp.eval(`(() => { const st = JSON.parse(${STATE}); return st.readingAll === false && st.readAllBookId === null && st.playingLine === -1; })()`), 'after the last line the reading session ends');
    check((await cdp.eval(BTN_TEXT)) === '🔊 读全本', 'button label returns to 读全本 when finished');
    check(await cdp.eval(`document.querySelectorAll('#razApp .raz-line.is-playing').length === 0 && document.querySelector('#razApp .raz-title-play').textContent === '🔊'`), 'highlights clear when finished');
    check(await cdp.eval(`(() => { const want = [${JSON.stringify(d01.titleAudioUs)}, ...${JSON.stringify(d01.lines)}].map(s => s.split('/').pop()); return JSON.stringify(window.__played.map(s => s.split('/').pop())) === JSON.stringify(want); })()`), 'title + all 8 lines were played in order');
    check(await cdp.eval(`(() => { const r = document.querySelector('#razApp .raz-line[data-li="7"]').getBoundingClientRect(); return r.top >= 0 && r.bottom <= window.innerHeight + 1; })()`), 'last line is visible in the viewport while reading');
    await sleep(450);
    check(await cdp.eval(`JSON.parse(${STATE}).readingAll === false`), 'no delayed restart after finishing');

    // ---------- 5. reader stop button stops the sequence ----------
    await cdp.eval(`document.querySelector('#razApp [data-raz="read-all"]').click(); true`);
    await sleep(100);
    check(await cdp.eval(`JSON.parse(${STATE}).readingAll === true && JSON.parse(${STATE}).playingTitle === 'D01'`), 'reader button starts reading again from the title');
    await cdp.eval(`RazReading._lineAudioEl.dispatchEvent(new Event('ended')); true`);
    await sleep(350);
    check(await cdp.eval(`JSON.parse(${STATE}).playingLine === 0`), 'reached line 1 again');
    await cdp.eval(`document.querySelector('#razApp [data-raz="read-all"]').click(); true`);
    await sleep(120);
    check(await cdp.eval(`JSON.parse(${STATE}).readingAll === false && JSON.parse(${STATE}).playingLine === -1`), 'clicking the stop button ends the reading session');
    check(await cdp.eval(`RazReading._lineAudioEl.paused === true && document.querySelectorAll('#razApp .raz-line.is-playing').length === 0`), 'clicking stop pauses audio and clears highlight');
    check((await cdp.eval(BTN_TEXT)) === '🔊 读全本', 'stop button label returns to 读全本');
    await sleep(700);
    check(await cdp.eval(`JSON.parse(${STATE}).playingLine === -1 && JSON.parse(${STATE}).readingAll === false`), 'no pending timer continues after stop');

    // ---------- 6. manual playback cancels read-all ----------
    await cdp.eval(`window.__played = []; document.querySelector('#razApp [data-raz="read-all"]').click(); true`);
    await sleep(80);
    await cdp.eval(`RazReading._lineAudioEl.dispatchEvent(new Event('ended')); true`);
    await sleep(350);
    check(await cdp.eval(`JSON.parse(${STATE}).playingLine === 0`), 'read-all playing line 1 before manual click');
    await cdp.eval(`document.querySelector('#razApp .raz-line-play[data-li="2"]').click(); true`);
    await sleep(120);
    check(await cdp.eval(`JSON.parse(${STATE}).readingAll === false && JSON.parse(${STATE}).playingLine === 2`), 'clicking a line play button exits read-all and plays that line');
    check(await cdp.eval(`document.querySelector('#razApp .raz-line[data-li="2"]').classList.contains('is-playing') && document.querySelector('#razApp .raz-line-play[data-li="2"]').textContent === '⏸'`), 'manually played line is highlighted');
    await cdp.eval(`RazReading.stopAudio(); true`);

    await cdp.eval(`document.querySelector('#razApp [data-raz="read-all"]').click(); true`);
    await sleep(80);
    await cdp.eval(`document.querySelector('#razApp .raz-title-play').click(); true`);
    await sleep(120);
    check(await cdp.eval(`JSON.parse(${STATE}).readingAll === false && JSON.parse(${STATE}).playingTitle === 'D01'`), 'clicking the title play button while reading stops read-all and replays the title');

    await cdp.eval(`document.querySelector('#razApp [data-raz="read-all"]').click(); true`);
    await sleep(80);
    await cdp.eval(`RazReading._lineAudioEl.dispatchEvent(new Event('ended')); true`);
    await sleep(350);
    await cdp.eval(`document.querySelector('#razApp [data-raz="next"]').click(); true`);
    await sleep(150);
    check(await cdp.eval(`RazReading.state.bookId === 'D02' && JSON.parse(${STATE}).readingAll === false && JSON.parse(${STATE}).playingLine === -1`), 'next book stops read-all');
    check((await cdp.eval(BTN_TEXT)) === '🔊 读全本', 'next book shows an idle 读全本 button');

    await cdp.eval(`document.querySelector('#razApp [data-raz="read-all"]').click(); true`);
    await sleep(80);
    await cdp.eval(`document.querySelector('#razApp [data-raz="books"]').click(); true`);
    await sleep(150);
    check(await cdp.eval(`RazReading.state.bookId === null && JSON.parse(${STATE}).readingAll === false`), 'back to book list stops read-all');
    check(await cdp.eval(`document.querySelectorAll('#razApp .raz-book-card [data-raz="read-all"]').length === 90`), 'book list has its 读全本 buttons again');
    check(await cdp.eval(`[...document.querySelectorAll('#razApp [data-raz="read-all"]')].every(b => b.textContent === '🔊 读全本' && b.getAttribute('aria-pressed') === 'false')`), 'all list buttons are idle after leaving the reader');

    // ---------- 7. every level gets one read-all button per book; reader has one ----------
    for (const [id, count] of [['aa', 100], ['A', 99], ['B', 99], ['C', 102], ['E', 82], ['F', 81], ['G', 82], ['H', 71], ['I', 71], ['J', 76]]) {
        await cdp.eval(`RazReading.state.levelId = '${id}'; RazReading.state.bookId = null; RazReading.state.query = ''; RazReading.render(); true`);
        await sleep(120);
        const n = await cdp.eval(`document.querySelectorAll('#razApp .raz-book-card [data-raz="read-all"]').length`);
        check(n === count, `${id} list: ${count} 读全本 buttons (got ${n})`);
    }
    await cdp.eval(`RazReading.state.levelId = 'J'; RazReading.state.bookId = 'J01'; RazReading.render(); true`);
    await sleep(150);
    check(await cdp.eval(`document.querySelectorAll('#razApp [data-raz="read-all"]').length === 1 && document.querySelector('#razApp [data-raz="read-all"]').getAttribute('data-book') === 'J01'`), 'J01 reader: exactly one 读全本 button targeting J01');
    check(await cdp.eval(`document.querySelectorAll('#razApp .raz-section').length === 3`), 'J01 still has only its three sections (no extra section)');

    // ---------- 8. missing audio falls back to speech synthesis and keeps going ----------
    const fallback = await cdp.eval(`(() => {
        try {
            const desc = Object.getOwnPropertyDescriptor(window, 'speechSynthesis');
            window.__oldSynthDesc = desc || null;
            window.__tts = [];
            const fakeSynth = {
                cancel() {},
                speak(u) { window.__tts.push(u.text); setTimeout(() => { if (typeof u.onend === 'function') u.onend(); }, 10); }
            };
            Object.defineProperty(window, 'speechSynthesis', { value: fakeSynth, configurable: true });
            window.__OldUtter = window.SpeechSynthesisUtterance;
            window.SpeechSynthesisUtterance = function (t) { this.text = t; };
            const b = RAZ_LEVELS.find(l => l.id === 'J').books.find(x => x.id === 'J01');
            window.__savedLine0 = { audio: b.lines[0].audio, audioUs: b.lines[0].audioUs };
            b.lines[0].audio = '';
            b.lines[0].audioUs = '';
            return { ok: true, text: b.lines[0].en };
        } catch (e) { return { ok: false, error: String(e) }; }
    })()`);
    if (fallback.ok) {
        await cdp.eval(`document.querySelector('#razApp [data-raz="read-all"]').click(); true`);
        await sleep(80);
        await cdp.eval(`RazReading._lineAudioEl.dispatchEvent(new Event('ended')); true`);
        await sleep(300);
        check(await cdp.eval(`JSON.parse(${STATE}).playingLine === 0 && window.__tts.length === 1 && window.__tts[0] === ${JSON.stringify(fallback.text)}`), 'line without audio is read by speech synthesis');
        await sleep(600);
        check(await cdp.eval(`JSON.parse(${STATE}).playingLine === 1 && JSON.parse(${STATE}).readingAll === true`), 'read-all continues to the next line after the TTS fallback');
        await cdp.eval(`RazReading.stopAudio(); true`);
        await cdp.eval(`(() => {
            const b = RAZ_LEVELS.find(l => l.id === 'J').books.find(x => x.id === 'J01');
            b.lines[0].audio = window.__savedLine0.audio;
            b.lines[0].audioUs = window.__savedLine0.audioUs;
            window.SpeechSynthesisUtterance = window.__OldUtter;
            if (window.__oldSynthDesc) Object.defineProperty(window, 'speechSynthesis', window.__oldSynthDesc);
            return true;
        })()`);
    } else {
        console.log('skip - TTS fallback setup unavailable:', fallback.error);
    }

    // ---------- 9. mobile layout ----------
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
    await sleep(300);
    await cdp.eval(`RazReading.state.levelId = 'D'; RazReading.state.bookId = null; RazReading.state.query = ''; RazReading.render(); true`);
    await sleep(200);
    await cdp.screenshot('126-raz-read-all-mobile-books.png');
    const overBooks = await cdp.eval(`(() => { const c = document.querySelector('.game-container'); return { sw: c.scrollWidth, cw: c.clientWidth }; })()`);
    check(overBooks.sw <= overBooks.cw + 1, 'mobile book list: no horizontal overflow after adding 读全本');
    const mBtn = await cdp.eval(`(() => { const r = document.querySelector('#razApp .raz-book-card [data-raz="read-all"]').getBoundingClientRect(); return { w: r.width, h: r.height, right: r.right }; })()`);
    check(mBtn.w > 40 && mBtn.h >= 24 && mBtn.right <= 390, 'mobile book card 读全本 button fits and is tappable: ' + JSON.stringify(mBtn));
    check(await cdp.eval(`[...document.querySelectorAll('#razApp .raz-book-card')].every(c => { const b = c.querySelector('[data-raz="read-all"]').getBoundingClientRect(); return b.right <= c.getBoundingClientRect().right + 1; })`), 'mobile book card buttons stay inside their cards');

    await cdp.eval(`window.__played = []; document.querySelector('#razApp .raz-book-card[data-book="D01"] [data-raz="read-all"]').click(); true`);
    await sleep(150);
    await cdp.eval(`RazReading._lineAudioEl.dispatchEvent(new Event('ended')); true`);
    await sleep(600);
    await cdp.screenshot('127-raz-read-all-mobile-reader.png');
    const overReader = await cdp.eval(`(() => { const c = document.querySelector('.game-container'); return { sw: c.scrollWidth, cw: c.clientWidth }; })()`);
    check(overReader.sw <= overReader.cw + 1, 'mobile reader: no horizontal overflow with read-all hint');
    check(await cdp.eval(`JSON.parse(${STATE}).readingAll === true && JSON.parse(${STATE}).playingLine === 0`), 'mobile: read-all is playing line 1');
    check(await cdp.eval(`document.querySelector('#razApp .raz-read-all-btn').getBoundingClientRect().right <= window.innerWidth`), 'mobile reader: read-all button stays inside the viewport');
    await cdp.eval(`RazReading.stopAudio(); true`);

    await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });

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
    console.log('ALL RAZ READ-ALL E2E CHECKS PASSED');
}

main().catch(err => {
    console.error('E2E crashed:', err);
    process.exit(1);
});
