// E2E for the US/UK accent features: all 490 aa–D books, click = US audio, long-press (0.5s) = UK audio,
// progress ring + 英音 tag, click suppression after long press, mobile long-press guards.
// Usage: node tools/e2e_raz_us_audio.js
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
    await cdp.eval(`selectGame('raz-reading')`);
    await waitFor(cdp, `typeof RazReading !== 'undefined' && typeof RAZ_LEVELS === 'object'`, 15000, 'RAZ index load');
    await cdp.eval(`Promise.all(RAZ_LEVELS.map(lv => RazReading.loadLevel(lv.id))).then(() => true)`);
    await cdp.eval(`(() => {
        window.__played = [];
        Audio.prototype.play = function () { window.__played.push({ src: (RazReading._audioBlobToSrc && RazReading._audioBlobToSrc.get(this.src)) || this.src, rate: this.playbackRate }); this.paused = false; return Promise.resolve(); };
        Audio.prototype.pause = function () { this.paused = true; };
        return true;
    })()`);

    // ---- D book list: all 90 D books have US buttons ----
    await cdp.eval(`RazReading.state.levelId = 'D'; RazReading.state.bookId = null; RazReading.state.query = ''; RazReading.render(); true`);
    await sleep(250);
    check(await cdp.eval(`document.querySelectorAll('#razApp .raz-us-btn').length === 90`), 'D book list: 90 US buttons (all D books)');
    check(await cdp.eval(`document.querySelector('#razApp .raz-us-btn').getAttribute('data-book') === 'D01'`), 'D book list: first US button belongs to D01');
    check(await cdp.eval(`document.querySelector('#razApp .raz-book-card[data-book="D02"] .raz-title-play').classList.contains('raz-us-btn')`), 'D02 title button is a US button');
    check(await cdp.eval(`document.querySelector('#razApp .raz-book-card[data-book="D90"] .raz-title-play').classList.contains('raz-us-btn')`), 'D90 title button is a US button');

    // ---- D01 reader ----
    await cdp.eval(`RazReading.state.bookId = 'D01'; RazReading.render(); true`);
    await sleep(250);
    check(await cdp.eval(`document.querySelectorAll('#razApp .raz-line-play.raz-us-btn').length === 8`), 'D01: 8 line US buttons');
    check(await cdp.eval(`document.querySelectorAll('#razApp .raz-word-play.raz-us-btn').length === 11`), 'D01: 11 word US buttons');
    check(await cdp.eval(`document.querySelectorAll('#razApp .raz-title-play.raz-us-btn').length === 1`), 'D01: title US button');
    check(await cdp.eval(`document.querySelector('#razApp .raz-line-play').title.includes('按住 0.5 秒')`), 'D01 line button tooltip mentions hold for UK');
    check(await cdp.eval(`getComputedStyle(document.querySelector('#razApp .raz-line-play')).userSelect === 'none'`), 'US buttons disable text selection');

    // ---- D90 reader: also fully US-enabled ----
    await cdp.eval(`RazReading.state.bookId = 'D90'; RazReading.render(); true`);
    await sleep(200);
    check(await cdp.eval(`document.querySelectorAll('#razApp .raz-line-play.raz-us-btn').length === 8`), 'D90: 8 line US buttons');
    check(await cdp.eval(`document.querySelectorAll('#razApp .raz-word-play.raz-us-btn').length === 14`), 'D90: 14 word US buttons');
    check(await cdp.eval(`document.querySelectorAll('#razApp .raz-title-play.raz-us-btn').length === 1`), 'D90: title US button');
    await cdp.eval(`RazReading.stopAudio(); window.__played = []; document.querySelector('#razApp .raz-line-play[data-li="0"]').click()`);
    await sleep(150);
    const d90Played = await cdp.eval(`window.__played`);
    check(d90Played.length === 1 && /\/audio\/raz-us\/[0-9a-f]{16}\.mp3$/.test(d90Played[0].src), 'D90: line click plays US clip: ' + JSON.stringify(d90Played));
    await cdp.eval(`RazReading.stopAudio(); RazReading.state.bookId = 'D01'; RazReading.render(); true`);
    await sleep(200);

    // ---- click = US ----
    await cdp.eval(`RazReading.stopAudio(); window.__played = []; true`);
    await cdp.eval(`document.querySelector('#razApp .raz-line-play[data-li="0"]').click()`);
    await sleep(150);
    let played = await cdp.eval(`window.__played`);
    check(played.length === 1 && /\/audio\/raz-us\/[0-9a-f]{16}\.mp3$/.test(played[0].src), 'click on D01 line plays US clip: ' + JSON.stringify(played));
    check(await cdp.eval(`RazReading.state.playingLine === 0`), 'click sets playingLine');

    // ---- long press on a line = UK ----
    await cdp.eval(`RazReading.stopAudio(); window.__played = []; true`);
    await sleep(80);
    await cdp.eval(`(() => {
        window.__usBtn = document.querySelector('#razApp .raz-line-play[data-li="1"]');
        window.__usBtn.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true, button: 0, pointerId: 21, isPrimary: true }));
        return true;
    })()`);
    await sleep(260);
    check(await cdp.eval(`window.__usBtn.classList.contains('is-pressing')`), 'hold 260ms: is-pressing class');
    check(await cdp.eval(`getComputedStyle(window.__usBtn, '::before').backgroundImage.includes('conic-gradient')`), 'hold 260ms: progress ring visible');
    const deg = parseFloat(await cdp.eval(`window.__usBtn.style.getPropertyValue('--hold-deg')`));
    check(deg > 120 && deg < 300, 'hold 260ms: ring progress advanced (' + deg + 'deg)');
    check(await cdp.eval(`window.__played.length === 0`), 'hold 260ms: nothing played yet');
    await sleep(300);
    played = await cdp.eval(`window.__played`);
    check(played.length === 1 && /\/audio\/raz-lines\/[0-9a-f]{16}\.mp3$/.test(played[0].src), 'hold 0.5s: UK line clip played: ' + JSON.stringify(played));
    check(await cdp.eval(`window.__usBtn.classList.contains('is-uk')`), 'hold 0.5s: button turns UK color');
    check(await cdp.eval(`getComputedStyle(window.__usBtn, '::after').content.includes('英音')`), 'hold 0.5s: 英音 tag shown');
    check(await cdp.eval(`RazReading.state.playingLine === 1`), 'hold 0.5s: playingLine = 1');
    await cdp.screenshot('113-raz-us-longpress.png');

    await cdp.eval(`window.__usBtn.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, button: 0, pointerId: 21, isPrimary: true })); window.__usBtn.click(); true`);
    await sleep(120);
    check(await cdp.eval(`window.__played.length === 1`), 'click right after long press is suppressed');
    await sleep(900);
    check(await cdp.eval(`!window.__usBtn.classList.contains('is-uk')`), '英音 tag clears after a moment');

    // ---- short press then click = US ----
    await cdp.eval(`RazReading.stopAudio(); window.__played = []; true`);
    await sleep(80);
    await cdp.eval(`(() => {
        window.__usWord = document.querySelector('#razApp .raz-word-play[data-wi="0"]');
        window.__usWord.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true, button: 0, pointerId: 22, isPrimary: true }));
        return true;
    })()`);
    await sleep(150);
    check(await cdp.eval(`window.__usWord.classList.contains('is-pressing')`), 'short press: is-pressing during hold');
    await cdp.eval(`window.__usWord.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, button: 0, pointerId: 22, isPrimary: true })); window.__usWord.click(); true`);
    await sleep(150);
    played = await cdp.eval(`window.__played`);
    check(played.length === 1 && /\/audio\/raz-us\/[0-9a-f]{16}\.mp3$/.test(played[0].src), 'short press + click plays US word clip: ' + JSON.stringify(played));
    check(await cdp.eval(`!window.__usWord.classList.contains('is-pressing') && !window.__usWord.classList.contains('is-uk')`), 'short press: no UK state');

    // ---- contextmenu suppressed on US buttons ----
    check(await cdp.eval(`(() => { const b = document.querySelector('#razApp .raz-line-play[data-li="0"]'); const ev = new MouseEvent('contextmenu', { bubbles: true, cancelable: true }); return b.dispatchEvent(ev) === false; })()`), 'contextmenu is prevented on US buttons');

    // ---- list title: long press plays UK title; click plays US title ----
    await cdp.eval(`RazReading.stopAudio(); RazReading.state.bookId = null; RazReading.render(); true`);
    await sleep(200);
    await cdp.eval(`window.__played = []; window.__listBtn = document.querySelector('#razApp .raz-book-card[data-book="D01"] .raz-title-play'); window.__listBtn.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true, button: 0, pointerId: 23, isPrimary: true })); true`);
    await sleep(560);
    played = await cdp.eval(`window.__played`);
    check(played.length === 1 && /\/audio\/raz-titles\/[0-9a-f]{16}\.mp3$/.test(played[0].src), 'list title hold plays UK title clip: ' + JSON.stringify(played));
    check(await cdp.eval(`window.__listBtn.classList.contains('is-uk')`), 'list title hold: is-uk');
    await cdp.eval(`window.__listBtn.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, button: 0, pointerId: 23, isPrimary: true })); window.__listBtn.click(); true`);
    await sleep(120);
    check(await cdp.eval(`window.__played.length === 1`), 'list title click after hold is suppressed');
    await sleep(700);
    await cdp.eval(`window.__played = []; window.__listBtn.click(); true`);
    await sleep(150);
    played = await cdp.eval(`window.__played`);
    check(played.length === 1 && /\/audio\/raz-us\/[0-9a-f]{16}\.mp3$/.test(played[0].src), 'list title normal click plays US title clip: ' + JSON.stringify(played));
    await cdp.eval(`RazReading.stopAudio(); true`);

    // ---- A / B / C levels: US buttons are present there too ----
    for (const [lv, bid, cnt] of [['A', 'A01', 19], ['B', 'B01', 18], ['C', 'C01', 19]]) {
        await cdp.eval(`RazReading.state.levelId = '${lv}'; RazReading.state.bookId = '${bid}'; RazReading.render(); true`);
        await sleep(150);
        check(await cdp.eval(`document.querySelector('#razApp .raz-line-play.raz-us-btn') !== null && document.querySelectorAll('#razApp .raz-us-btn').length === ${cnt}`), bid + ': reader has ' + cnt + ' US buttons');
        check(await cdp.eval(`document.querySelector('#razApp .raz-line-play').title.includes('按住 0.5 秒')`), bid + ': line tooltip mentions hold for UK');
    }

    // ---- aa level: US buttons are present there too ----
    await cdp.eval(`RazReading.state.levelId = 'aa'; RazReading.state.bookId = 'aa01'; RazReading.render(); true`);
    await sleep(200);
    check(await cdp.eval(`document.querySelectorAll('#razApp .raz-us-btn').length === 17`), 'aa01: 8 lines + 8 words + 1 title = 17 US buttons');
    await cdp.eval(`RazReading.stopAudio(); window.__played = []; document.querySelector('#razApp .raz-line-play[data-li="0"]').click()`);
    await sleep(150);
    played = await cdp.eval(`window.__played`);
    check(played.length === 1 && /\/audio\/raz-us\/[0-9a-f]{16}\.mp3$/.test(played[0].src), 'aa01 line click plays US clip: ' + JSON.stringify(played));

    // ---- E / F / G levels: US buttons are present there too ----
    for (const [lv, bid, cnt] of [['E', 'E01', 23], ['F', 'F01', 23], ['G', 'G01', 22]]) {
        await cdp.eval(`RazReading.state.levelId = '${lv}'; RazReading.state.bookId = '${bid}'; RazReading.render(); true`);
        await sleep(150);
        check(await cdp.eval(`document.querySelector('#razApp .raz-line-play.raz-us-btn') !== null && document.querySelectorAll('#razApp .raz-us-btn').length === ${cnt}`), bid + ': reader has ' + cnt + ' US buttons');
        check(await cdp.eval(`document.querySelector('#razApp .raz-line-play').title.includes('按住 0.5 秒')`), bid + ': line tooltip mentions hold for UK');
    }

    // ---- E01: click = US, hold = UK ----
    await cdp.eval(`RazReading.stopAudio(); RazReading.state.levelId = 'E'; RazReading.state.bookId = 'E01'; RazReading.render(); window.__played = []; true`);
    await sleep(150);
    await cdp.eval(`document.querySelector('#razApp .raz-line-play[data-li="0"]').click()`);
    await sleep(150);
    played = await cdp.eval(`window.__played`);
    check(played.length === 1 && /\/audio\/raz-us\/[0-9a-f]{16}\.mp3$/.test(played[0].src), 'E01 line click plays US clip: ' + JSON.stringify(played));
    await cdp.eval(`RazReading.stopAudio(); window.__played = []; window.__eBtn = document.querySelector('#razApp .raz-line-play[data-li="1"]'); window.__eBtn.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true, button: 0, pointerId: 26, isPrimary: true })); true`);
    await sleep(600);
    played = await cdp.eval(`window.__played`);
    check(played.length === 1 && /\/audio\/raz-lines\/[0-9a-f]{16}\.mp3$/.test(played[0].src), 'E01 hold 0.5s plays UK line clip: ' + JSON.stringify(played));
    check(await cdp.eval(`window.__eBtn.classList.contains('is-uk')`), 'E01 hold 0.5s: is-uk');
    await cdp.eval(`window.__eBtn.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, button: 0, pointerId: 26, isPrimary: true })); true`);
    await sleep(900);

    // ---- fallback: a line without a US clip still falls back to its UK clip ----
    await cdp.eval(`(() => { const ln = RAZ_LEVELS.find(l => l.id === 'E').books[0].lines[0]; window.__savedUs = ln.audioUs; delete ln.audioUs; RazReading.stopAudio(); RazReading.render(); return true; })()`);
    await sleep(150);
    check(await cdp.eval(`document.querySelectorAll('#razApp .raz-line-play.raz-us-btn').length === 9`), 'E01: 9 line US buttons when one line lacks audioUs');
    await cdp.eval(`window.__played = []; document.querySelector('#razApp .raz-line-play[data-li="0"]').click(); true`);
    await sleep(150);
    played = await cdp.eval(`window.__played`);
    check(played.length === 1 && /\/audio\/raz-lines\/[0-9a-f]{16}\.mp3$/.test(played[0].src), 'line without US clip falls back to UK clip: ' + JSON.stringify(played));
    await cdp.eval(`(() => { const ln = RAZ_LEVELS.find(l => l.id === 'E').books[0].lines[0]; ln.audioUs = window.__savedUs; RazReading.stopAudio(); RazReading.render(); return true; })()`);
    await sleep(120);

    // ---- mobile layout + touch-like hold ----
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
    await cdp.eval(`RazReading.state.levelId = 'D'; RazReading.state.bookId = 'D01'; RazReading.render(); true`);
    await sleep(300);
    check(await cdp.eval(`document.documentElement.scrollWidth <= window.innerWidth + 1`), 'mobile: no horizontal overflow on D01 reader');
    check(await cdp.eval(`document.querySelectorAll('#razApp .raz-us-btn').length === 20`), 'mobile: D01 has 20 US buttons');
    await cdp.eval(`window.__played = []; window.__usBtn = document.querySelector('#razApp .raz-line-play[data-li="2"]'); window.__usBtn.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true, button: 0, pointerId: 25, pointerType: 'touch', isPrimary: true })); true`);
    await sleep(560);
    played = await cdp.eval(`window.__played`);
    check(played.length === 1 && /\/audio\/raz-lines\//.test(played[0].src), 'mobile: touch hold plays UK clip');
    check(await cdp.eval(`getComputedStyle(window.__usBtn, '::after').content.includes('英音')`), 'mobile: 英音 tag shown');
    await cdp.screenshot('114-raz-us-mobile.png');
    await cdp.eval(`window.__usBtn.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, button: 0, pointerId: 25, pointerType: 'touch', isPrimary: true })); window.__usBtn.click(); true`);
    await sleep(120);
    check(await cdp.eval(`window.__played.length === 1`), 'mobile: click after hold is suppressed');

    check(cdp.exceptions.length === 0, 'no uncaught JS exceptions: ' + JSON.stringify(cdp.exceptions).slice(0, 300));
    await cdp.send('Emulation.clearDeviceMetricsOverride');
    ws.close();
    console.log('\n===== summary =====');
    if (failures.length) { console.error('failures:', failures.length); failures.forEach(f => console.error(' -', f)); process.exit(1); }
    console.log('ALL RAZ US AUDIO E2E TESTS PASSED');
}

main().catch(err => { console.error(err); process.exit(1); });
