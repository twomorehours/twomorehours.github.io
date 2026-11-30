// End-to-end test for the three-view game (Chrome DevTools Protocol).
// Usage: node tools/e2e_three_view.js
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
        await sleep(150);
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

    check(await cdp.eval(`typeof ThreeViewGame === 'object'`), 'ThreeViewGame module available');
    check(await cdp.eval(`typeof THREE === 'object' && typeof THREE.OrbitControls === 'function'`), 'local Three.js + OrbitControls loaded');
    check(await cdp.eval(`[...document.scripts].filter(s => /cdnjs|jsdelivr/.test(s.src)).length === 0`), 'no external CDN scripts required');

    // 开始界面
    await cdp.eval(`selectGame('three-view')`);
    await sleep(250);
    check(await cdp.eval(`document.getElementById('threeViewStartScreen').style.display === 'flex'`), 'three-view start screen visible');
    await cdp.screenshot('20-threeview-start.png');
    await cdp.eval(`startThreeViewGame()`);
    await sleep(700);

    // 3D 场景
    check(await cdp.eval(`document.getElementById('threeViewGameScreen').style.display === 'block'`), 'game screen visible');
    check(await cdp.eval(`!!document.querySelector('#cubeContainer canvas')`), '3D canvas rendered');
    check(await cdp.eval(`!!ThreeViewGame.renderer && !!ThreeViewGame.scene && !!ThreeViewGame.camera`), 'Three.js renderer/scene/camera initialized');
    const canvasInfo = await cdp.eval(`(() => {
        const c = document.querySelector('#cubeContainer canvas');
        return { w: c.clientWidth, h: c.clientHeight, cw: c.width, ch: c.height };
    })()`);
    check(canvasInfo.w > 200 && canvasInfo.h > 150, '3D canvas has usable size: ' + JSON.stringify(canvasInfo));
    check(await cdp.eval(`ThreeViewGame.cube.flat(2).filter(v => v === 1).length >= 9`), 'cube has >=9 blocks');
    check(await cdp.eval(`ThreeViewGame.cube.flat(2).filter(v => v === 1).length <= 16`), 'cube has <=16 blocks');
    check(await cdp.eval(`ThreeViewGame.meshes.length > 0`), 'cube meshes rendered');
    check(await cdp.eval(`document.querySelectorAll('.answer-view-cell').length === 27`), '27 answer cells rendered');
    check(await cdp.eval(`document.getElementById('frontViewCount').textContent === '0/9'`), 'answer counters start at 0/9');
    await cdp.screenshot('21-threeview-game.png');

    // 作答与计数
    await cdp.eval(`document.querySelector('.answer-view-cell[data-view="front"][data-row="0"][data-col="0"]').click()`);
    await sleep(100);
    check(await cdp.eval(`document.getElementById('frontViewCount').textContent === '1/9'`), 'answer counter updates after click');
    check(await cdp.eval(`ThreeViewGame.userAnswers.front[0][0] === 1`), 'user answer stored');
    await cdp.eval(`clearThreeViewAnswers()`);
    await sleep(100);
    check(await cdp.eval(`document.getElementById('frontViewCount').textContent === '0/9'`), 'clear answers resets counters');
    check(await cdp.eval(`ThreeViewGame.userAnswers.front.flat().every(v => v === 0)`), 'clear answers resets state');

    // 视角切换
    await cdp.eval(`switchToView('front')`);
    await sleep(200);
    check(await cdp.eval(`ThreeViewGame.currentView === 'front'`), 'front view selected');
    check(await cdp.eval(`document.getElementById('frontViewBtn').classList.contains('active')`), 'front view button active');
    check(await cdp.eval(`ThreeViewGame.controls.enabled === false`), 'orbit controls locked in standard view');
    check(await cdp.eval(`ThreeViewGame.staticMeshes.every(o => o.visible === false)`), 'floor/grid hidden in standard view');
    await cdp.eval(`switchToView('top')`);
    await sleep(200);
    check(await cdp.eval(`ThreeViewGame.currentView === 'top' && Math.abs(ThreeViewGame.camera.up.z + 1) < 0.01`), 'top view camera orientation');
    await cdp.eval(`switchToView('front')`);
    await sleep(250);
    await cdp.screenshot('22-threeview-front.png');
    await cdp.eval(`switchToView('initial')`);
    await sleep(200);
    check(await cdp.eval(`ThreeViewGame.controls.enabled === true`), 'orbit controls enabled in initial view');
    check(await cdp.eval(`ThreeViewGame.staticMeshes.every(o => o.visible === true)`), 'floor/grid visible in initial view');

    // 换一个：清空作答、重置计时并重新生成
    const oldTotal = await cdp.eval(`ThreeViewGame.cube.flat(2).filter(v => v === 1).length`);
    await cdp.eval(`window.confirm = () => true; refreshThreeViewCube()`);
    await sleep(500);
    check(await cdp.eval(`ThreeViewGame.userAnswers.front.flat().every(v => v === 0)`), 'refresh clears answers');
    check(await cdp.eval(`document.getElementById('threeViewTimer').textContent === '00:00'`), 'refresh resets timer display');
    check(await cdp.eval(`document.getElementById('initialViewBtn').classList.contains('active')`), 'refresh resets to initial view');
    check(await cdp.eval(`ThreeViewGame.cube.flat(2).filter(v => v === 1).length >= 9`), 'refresh generates a new cube');
    void oldTotal;

    // 空白提交 → 结果（全对视图 0/3）
    await cdp.eval(`submitThreeViewAnswer()`);
    await sleep(800);
    check(await cdp.eval(`document.getElementById('threeViewResultScreen').style.display === 'flex'`), 'result screen visible after submit');
    const result = await cdp.eval(`({
        exact: document.getElementById('threeViewExact').textContent,
        score: document.getElementById('threeViewScore').textContent,
        correct: document.getElementById('threeViewCorrect').textContent,
        total: document.getElementById('threeViewTotal').textContent,
        title: document.getElementById('threeViewTitle').textContent,
        sections: document.querySelectorAll('.view-comparison-section').length,
        badges: document.querySelectorAll('.view-result-badge').length,
        legend: document.querySelectorAll('.comparison-legend').length
    })`);
    check(result.exact === '0/3', 'blank answer scores 0/3 exact views: ' + JSON.stringify(result));
    check(result.total === '27', 'cell total is 27');
    check(result.sections === 3 && result.badges === 3, 'comparison shows 3 views with badges');
    check(result.legend === 1, 'comparison legend shown');
    check(/再看看/.test(result.title), 'result title reflects 0 exact views: ' + result.title);
    await cdp.screenshot('23-threeview-result.png');

    // 再来一局
    await cdp.eval(`restartThreeViewGame()`);
    await sleep(700);
    check(await cdp.eval(`document.getElementById('threeViewGameScreen').style.display === 'block'`), 'restart returns to game directly');
    check(await cdp.eval(`ThreeViewGame.userAnswers.front.flat().every(v => v === 0)`), 'restart resets answers');
    check(await cdp.eval(`!!document.querySelector('#cubeContainer canvas')`), 'restart keeps 3D canvas');

    // 离开后再次进入：Three.js 资源应正常重建（无重复 canvas / 泄漏）
    await cdp.eval(`backToGamesCollection()`);
    await sleep(300);
    await cdp.eval(`selectGame('three-view')`);
    await sleep(250);
    await cdp.eval(`startThreeViewGame()`);
    await sleep(700);
    check(await cdp.eval(`document.querySelectorAll('#cubeContainer canvas').length === 1`), 'only one 3D canvas after re-entering game');
    check(await cdp.eval(`!!ThreeViewGame.renderer && !!ThreeViewGame.scene`), 'Three.js scene rebuilt after re-entering');

    // 移动端
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
    await sleep(500);
    await cdp.screenshot('24-threeview-mobile.png');
    const overflow = await cdp.eval(`(() => {
        const c = document.querySelector('.game-container');
        return { scrollWidth: c.scrollWidth, clientWidth: c.clientWidth };
    })()`);
    check(overflow.scrollWidth <= overflow.clientWidth + 1, 'no horizontal overflow on mobile: ' + JSON.stringify(overflow));
    check(await cdp.eval(`document.querySelectorAll('.answer-view-cell').length === 27`), 'mobile still shows 27 answer cells');
    check(await cdp.eval(`(() => { const c = document.querySelector('#cubeContainer canvas'); return c.clientWidth > 100 && c.clientHeight > 100; })()`), 'mobile 3D canvas resized');

    const pageErrors = cdp.exceptions.concat(cdp.consoleLogs.filter(l => /error/i.test(l)));
    const relevant = pageErrors.filter(e => !/favicon|net::|Failed to load/i.test(e));
    check(relevant.length === 0, 'no JS errors in console: ' + JSON.stringify(relevant.slice(0, 5)));

    await cdp.eval(`backToGamesCollection()`).catch(() => {});
    ws.close();
    console.log('\n===== summary =====');
    console.log('failures:', failures.length);
    if (failures.length) {
        failures.forEach(f => console.log(' -', f));
        process.exit(1);
    }
    console.log('ALL THREE-VIEW E2E CHECKS PASSED');
}

main().catch(err => {
    console.error('E2E crashed:', err);
    process.exit(1);
});