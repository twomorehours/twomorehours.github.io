// Capture a few extra screenshots of the word game for visual review.
// Usage: node tools/shots_word_game.js
const fs = require('fs');
const path = require('path');
const http = require('http');

const CDP_PORT = process.env.CDP_PORT || 9333;
const APP_URL = process.env.APP_URL || 'http://127.0.0.1:8123/index.html';
const SHOT_DIR = path.resolve(__dirname, 'screenshots');
fs.mkdirSync(SHOT_DIR, { recursive: true });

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
        this.ws = ws; this.id = 0; this.pending = new Map();
        ws.addEventListener('message', ev => {
            const msg = JSON.parse(ev.data);
            if (msg.id && this.pending.has(msg.id)) {
                const { resolve, reject } = this.pending.get(msg.id);
                this.pending.delete(msg.id);
                if (msg.error) reject(new Error(JSON.stringify(msg.error)));
                else resolve(msg.result);
            }
        });
    }
    send(method, params = {}) {
        const id = ++this.id;
        this.ws.send(JSON.stringify({ id, method, params }));
        return new Promise((resolve, reject) => this.pending.set(id, { resolve, reject }));
    }
    async eval(expression) {
        const res = await this.send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true, userGesture: true });
        if (res.exceptionDetails) throw new Error(res.exceptionDetails.text + ' ' + JSON.stringify(res.exceptionDetails.exception || {}));
        return res.result.value;
    }
    async shot(name) {
        const res = await this.send('Page.captureScreenshot', { format: 'png' });
        fs.writeFileSync(path.join(SHOT_DIR, name), Buffer.from(res.data, 'base64'));
        console.log('shot', name);
    }
}

async function main() {
    const targets = await httpJson(`http://127.0.0.1:${CDP_PORT}/json/list`);
    const page = targets.find(t => t.type === 'page');
    const ws = new WebSocket(page.webSocketDebuggerUrl);
    await new Promise((res, rej) => { ws.addEventListener('open', res, { once: true }); ws.addEventListener('error', rej, { once: true }); });
    const cdp = new CDP(ws);
    await cdp.send('Page.enable');
    await cdp.send('Runtime.enable');
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });
    await cdp.send('Page.navigate', { url: APP_URL });
    await sleep(1800);
    await cdp.eval(`localStorage.clear()`);
    await cdp.eval(`selectGame('word-game')`);
    await cdp.eval(`WordGame.speak = () => {}; WordGame.playTone = () => {}; true`);

    // 1) long phrase question from 6a appendix (choice)
    await cdp.eval(`(() => {
        const g = [...document.querySelectorAll('#wordGradeOptions .word-chip')].find(b => b.dataset.grade === '6');
        g.click();
    })()`);
    await sleep(120);
    await cdp.eval(`(() => {
        const s = [...document.querySelectorAll('#wordSemesterOptions .word-chip')].find(b => b.dataset.sem === '上');
        s.click();
    })()`);
    await sleep(120);
    await cdp.eval(`(() => {
        const m = [...document.querySelectorAll('#wordModeOptions .word-mode-card')].find(b => b.dataset.mode === 'choice');
        m.click();
    })()`);
    await sleep(120);
    await cdp.eval(`(() => {
        const scope = [...document.querySelectorAll('#wordUnitOptions .word-chip')].find(b => b.dataset.scope === 'proper');
        scope.click();
    })()`);
    await sleep(150);
    await cdp.eval(`startWordGame()`);
    await sleep(350);
    // force a long phrase question
    await cdp.eval(`(() => {
        const idx = WordGame.state.questions.findIndex(q => q.entry.en.length > 18);
        if (idx > 0) { WordGame.state.index = idx; WordGame.renderQuestion(); }
    })()`);
    await sleep(200);
    await cdp.shot('11-long-phrase-choice.png');

    // 2) long options (5a Unit 7 "aunt") in choice mode
    await cdp.eval(`backToWordSetup()`);
    await sleep(250);
    await cdp.eval(`(() => {
        const g = [...document.querySelectorAll('#wordGradeOptions .word-chip')].find(b => b.dataset.grade === '5');
        g.click();
    })()`);
    await sleep(120);
    await cdp.eval(`(() => {
        const s = [...document.querySelectorAll('#wordSemesterOptions .word-chip')].find(b => b.dataset.sem === '上');
        s.click();
    })()`);
    await sleep(120);
    await cdp.eval(`(() => {
        const scope = [...document.querySelectorAll('#wordUnitOptions .word-chip')].find(b => b.dataset.scope === 'u7');
        scope.click();
    })()`);
    await sleep(150);
    await cdp.eval(`startWordGame()`);
    await sleep(350);
    await cdp.eval(`(() => {
        const idx = WordGame.state.questions.findIndex(q => q.entry.en === 'aunt');
        if (idx >= 0) { WordGame.state.index = idx; WordGame.renderQuestion(); }
    })()`);
    await sleep(200);
    await cdp.shot('12-long-options.png');

    // 3) spell 30% with a long word (6b)
    await cdp.eval(`backToWordSetup()`);
    await sleep(250);
    await cdp.eval(`(() => {
        const g = [...document.querySelectorAll('#wordGradeOptions .word-chip')].find(b => b.dataset.grade === '6');
        g.click();
    })()`);
    await sleep(120);
    await cdp.eval(`(() => {
        const s = [...document.querySelectorAll('#wordSemesterOptions .word-chip')].find(b => b.dataset.sem === '下');
        s.click();
    })()`);
    await sleep(120);
    await cdp.eval(`(() => {
        const m = [...document.querySelectorAll('#wordModeOptions .word-mode-card')].find(b => b.dataset.mode === 'spell');
        m.click();
    })()`);
    await sleep(120);
    await cdp.eval(`(() => {
        const d = [...document.querySelectorAll('#wordDifficultyOptions .word-chip')].find(b => b.dataset.diff === 'low');
        d.click();
    })()`);
    await sleep(150);
    await cdp.eval(`startWordGame()`);
    await sleep(350);
    await cdp.eval(`(() => {
        const idx = WordGame.state.questions.findIndex(q => q.entry.en.length >= 8);
        if (idx >= 0) { WordGame.state.index = idx; WordGame.renderQuestion(); }
    })()`);
    await sleep(200);
    await cdp.shot('13-spell-30-long.png');
    ws.close();
}
main().catch(e => { console.error(e); process.exit(1); });