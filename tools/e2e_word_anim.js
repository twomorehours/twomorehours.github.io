// End-to-end test for the animated picture dictionary (Chrome DevTools Protocol).
// Usage: node tools/e2e_word_anim.js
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

    check(await cdp.eval(`typeof WordAnimations === 'object'`), 'WordAnimations module available');
    check(await cdp.eval(`typeof WORD_ANIMATION_DATA === 'object'`), 'animation data available');
    const dataInfo = await cdp.eval(`(() => ({
        prep: WORD_ANIMATION_DATA.prep.length,
        verb: WORD_ANIMATION_DATA.verb.length,
        ids: [...WORD_ANIMATION_DATA.prep, ...WORD_ANIMATION_DATA.verb].map(x => x.id)
    }))()`);
    check(dataInfo.prep === 9, '9 positional prepositions: ' + dataInfo.prep);
    check(dataInfo.verb === 15, '15 action verbs: ' + dataInfo.verb);

    await cdp.eval(`selectGame('word-game'); openWordAnimations()`);
    await sleep(500);
    check(await cdp.eval(`document.getElementById('wordAnimScreen').style.display === 'flex'`), 'animation screen visible');
    check(await cdp.eval(`document.getElementById('wordGameStartScreen').style.display === 'none'`), 'setup hidden while animation dictionary open');
    check(await cdp.eval(`document.querySelectorAll('.anim-tab').length === 2`), 'two category tabs');
    check(await cdp.eval(`document.querySelectorAll('.anim-word-card').length === 9`), 'preposition word grid has 9 cards');

    // 初始单词与发音
    await sleep(400);
    check(await cdp.eval(`document.getElementById('animWord').textContent === 'in'`), 'initial word is in');
    check(await cdp.eval(`document.getElementById('animZh').textContent.includes('里面')`), 'initial Chinese meaning shown');
    check(await cdp.eval(`document.getElementById('animStage').dataset.anim === 'in'`), 'stage data-anim = in');
    check(await cdp.eval(`document.getElementById('animStage').classList.contains('playing')`), 'animation playing class applied');
    check(await cdp.eval(`getComputedStyle(document.getElementById('animBall')).animationName.includes('prep-in')`), 'preposition ball animation bound');
    check(await cdp.eval(`!!document.querySelector('#animChar svg')`), 'character SVG present');
    await cdp.screenshot('40-anim-prep.png');

    const audioInfo = await cdp.eval(`(() => {
        document.getElementById('animSpeakBtn').click();
        return { src: WordAnimations.audioEl ? WordAnimations.audioEl.src : '' };
    })()`);
    check(/audio\/anims\/in\.mp3$/.test(audioInfo.src || ''), 'speaker button plays pre-generated anim audio: ' + audioInfo.src);
    const audioStatuses = await cdp.eval(`Promise.all([...WORD_ANIMATION_DATA.prep, ...WORD_ANIMATION_DATA.verb].map(item =>
        fetch('audio/anims/' + item.id + '.mp3').then(r => r.status).catch(() => 0)
    ))`);
    check(audioStatuses.every(s => s === 200), 'all 24 animation audio files are served');

    // 逐个切换介词
    let allPrepOk = true;
    await cdp.eval(`(async () => {
        const ids = WORD_ANIMATION_DATA.prep.map(x => x.id);
        for (const id of ids) {
            document.querySelector('.anim-word-card[data-id="' + id + '"]').click();
            await new Promise(r => setTimeout(r, 60));
            if (document.getElementById('animStage').dataset.anim !== id) throw new Error('prep ' + id);
            if (!document.getElementById('animStage').classList.contains('playing')) throw new Error('playing ' + id);
        }
        return true;
    })()`).catch(() => { allPrepOk = false; });
    check(allPrepOk, 'all preposition animations can be selected');

    // 切换到动作
    await cdp.eval(`document.querySelector('.anim-tab[data-cat="verb"]').click()`);
    await sleep(400);
    check(await cdp.eval(`document.querySelectorAll('.anim-word-card').length === 15`), 'verb word grid has 15 cards');
    check(await cdp.eval(`document.getElementById('animWord').textContent === 'push'`), 'verb category starts with push');
    check(await cdp.eval(`document.getElementById('animStage').dataset.cat === 'verb'`), 'stage switches to verb scene');
    check(await cdp.eval(`getComputedStyle(document.querySelector('.char-body')).animationName.includes('char-push')`), 'push body animation bound');
    check(await cdp.eval(`getComputedStyle(document.getElementById('animVerbCrate')).display !== 'none'`), 'push crate visible');
    await cdp.eval(`replayWordAnimation()`);
    await sleep(200);
    check(await cdp.eval(`document.getElementById('animStage').classList.contains('playing')`), 'replay restarts animation');
    await cdp.eval(`document.querySelector('.anim-word-card[data-id="pull"]').click()`);
    await sleep(150);
    check(await cdp.eval(`document.getElementById('animStage').dataset.anim === 'pull'`), 'pull selectable');
    check(await cdp.eval(`document.getElementById('animVerbCrate').style.display !== 'none'`), 'pull crate visible');
    await cdp.screenshot('41-anim-verb.png');

    let allVerbOk = true;
    await cdp.eval(`(async () => {
        const ids = WORD_ANIMATION_DATA.verb.map(x => x.id);
        for (const id of ids) {
            document.querySelector('.anim-word-card[data-id="' + id + '"]').click();
            await new Promise(r => setTimeout(r, 60));
            if (document.getElementById('animStage').dataset.anim !== id) throw new Error('verb ' + id);
            if (!document.querySelector('.anim-word-card.active')) throw new Error('active ' + id);
        }
        return true;
    })()`).catch(() => { allVerbOk = false; });
    check(allVerbOk, 'all 15 action animations can be selected');

    // 返回背单词
    await cdp.eval(`backToWordSetup()`);
    await sleep(300);
    check(await cdp.eval(`document.getElementById('wordGameStartScreen').style.display === 'flex'`), 'back to word setup');
    check(await cdp.eval(`document.getElementById('wordAnimScreen').style.display === 'none'`), 'animation screen hidden after back');

    // 移动端
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
    await cdp.eval(`openWordAnimations()`);
    await sleep(400);
    await cdp.screenshot('42-anim-mobile.png');
    const overflow = await cdp.eval(`(() => {
        const c = document.querySelector('.game-container');
        return { scrollWidth: c.scrollWidth, clientWidth: c.clientWidth };
    })()`);
    check(overflow.scrollWidth <= overflow.clientWidth + 1, 'no horizontal overflow on mobile: ' + JSON.stringify(overflow));
    check(await cdp.eval(`document.querySelectorAll('.anim-word-card').length >= 9`), 'mobile animation grid rendered');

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
    console.log('ALL WORD-ANIMATION E2E CHECKS PASSED');
}

main().catch(err => {
    console.error('E2E crashed:', err);
    process.exit(1);
});