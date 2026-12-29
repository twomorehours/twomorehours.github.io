// End-to-end test for the animated picture dictionary (Chrome DevTools Protocol).
// Covers: categories, SVG scene rendering, all 68 words, fuzzy search, audio,
// keyboard search, replay, navigation and mobile layout.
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

// 在搜索框中输入并等待列表更新
async function typeSearch(cdp, text) {
    await cdp.eval(`(() => {
        const input = document.getElementById('animSearch');
        input.value = ${JSON.stringify(text)};
        input.dispatchEvent(new Event('input', { bubbles: true }));
    })()`);
    await sleep(220);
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

    // 脚本按需加载：先进入背单词，确保相关数据脚本已加载
    await cdp.eval(`selectGame('word-game')`);

    // ---------- 模块与数据 ----------
    check(await cdp.eval(`typeof WordAnimations === 'object'`), 'WordAnimations module available');
    check(await cdp.eval(`typeof WordAnimScene === 'object' && typeof WordAnimScene.play === 'function' && typeof WordAnimScene.render === 'function'`), 'WordAnimScene API available');
    check(await cdp.eval(`typeof WORD_ANIMATION_DATA === 'object'`), 'animation data available');
    const counts = await cdp.eval(`({ prep: WORD_ANIMATION_DATA.prep.length, verb: WORD_ANIMATION_DATA.verb.length })`);
    check(counts.prep === 17, '17 positional prepositions: ' + counts.prep);
    check(counts.verb === 51, '51 action verbs: ' + counts.verb);
    const newIds = ['come', 'put', 'take-a-photo', 'look-at', 'wash-my-face', 'do-exercise',
        'go-out', 'see', 'watch-tv', 'talk', 'say', 'ask', 'answer', 'row-a-boat', 'tell-a-story', 'look-at-the-blackboard',
        'blow', 'carry'];
    const newPresent = await cdp.eval(`(${JSON.stringify(newIds)}).every(id => WORD_ANIMATION_DATA.verb.some(x => x.id === id))`);
    check(newPresent, 'all new action animations present: ' + newIds.join(', '));
    const newFrames = await cdp.eval(`(() => {
        const out = {};
        for (const id of ${JSON.stringify(newIds)}) {
            WordAnimScene.render(id, 0.45);
            const a = document.getElementById('animSvg').innerHTML;
            WordAnimScene.render(id, 2.4);
            const b = document.getElementById('animSvg').innerHTML;
            out[id] = a !== b && a.length > 500;
        }
        return out;
    })()`);
    check(Object.values(newFrames).every(Boolean), 'new animations render distinct frames: ' + JSON.stringify(newFrames));

    // 打开动画词典
    await cdp.eval(`(async () => { await selectGame('word-game'); openWordAnimations(); })()`);
    await sleep(600);
    check(await cdp.eval(`document.getElementById('wordAnimScreen').style.display === 'flex'`), 'animation screen visible');
    check(await cdp.eval(`document.getElementById('wordGameStartScreen').style.display === 'none'`), 'setup hidden while animation dictionary open');
    check(await cdp.eval(`document.querySelectorAll('.anim-tab').length === 2`), 'two category tabs');
    check(await cdp.eval(`!!document.getElementById('animSearch') && !!document.getElementById('animSearchClear')`), 'search input and clear button present');

    // ---------- 默认介词 + SVG 场景 ----------
    check(await cdp.eval(`document.querySelector('.anim-tab[data-cat="prep"]').classList.contains('active')`), 'preposition tab active by default');
    check(await cdp.eval(`WordAnimations.state.cat === 'prep'`), 'state category is prep');
    check(await cdp.eval(`document.getElementById('animWord').textContent === 'in'`), 'initial word is in');
    check(await cdp.eval(`document.getElementById('animZh').textContent.includes('里面')`), 'initial Chinese meaning shown');
    check(await cdp.eval(`document.getElementById('animStage').dataset.cat === 'prep'`), 'stage data-cat = prep');
    check(await cdp.eval(`document.getElementById('animStage').dataset.anim === 'in'`), 'stage data-anim = in');
    check(await cdp.eval(`document.querySelectorAll('#animSvg *').length > 200`), 'SVG scene has many nodes');
    check(await cdp.eval(`document.querySelectorAll('.anim-word-card').length === 17`), 'preposition grid has 17 cards');
    check(await cdp.eval(`document.querySelectorAll('.anim-word-card.active').length === 1`), 'exactly one active word card');

    // 场景动画：定格在不同时刻应产生不同画面
    const frameDiff = await cdp.eval(`(() => {
        WordAnimScene.render('in', 0.2);
        const a = document.getElementById('animSvg').innerHTML;
        WordAnimScene.render('in', 2.6);
        const b = document.getElementById('animSvg').innerHTML;
        return { same: a === b, aLen: a.length, bLen: b.length };
    })()`);
    check(!frameDiff.same && frameDiff.aLen > 1000, 'SVG scene differs between animation frames: ' + JSON.stringify(frameDiff));
    await cdp.screenshot('60-anim-prep.png');

    // 播放中场景会持续变化
    await cdp.eval(`WordAnimations.playAnimation()`);
    const svgHash = `(() => {
        const s = document.getElementById('animSvg').innerHTML;
        let h = s.length;
        for (let i = 0; i < s.length; i += 7) h = (h * 31 + s.charCodeAt(i)) % 1000000007;
        return h;
    })()`;
    const snap1 = await cdp.eval(svgHash);
    await sleep(350);
    const snap2 = await cdp.eval(svgHash);
    check(snap1 !== snap2, 'scene keeps updating while animation is playing (' + snap1 + ' -> ' + snap2 + ')');

    // 发音 + 音频文件
    await cdp.eval(`document.getElementById('animSpeakBtn').click()`);
    await sleep(100);
    const audioSrc = await cdp.eval(`WordAnimations.audioEl ? WordAnimations.audioEl.src : ''`);
    check(/audio\/anims\/in\.mp3$/.test(audioSrc || ''), 'speaker button plays animation audio: ' + audioSrc);
    const audioStatuses = await cdp.eval(`Promise.all([...WORD_ANIMATION_DATA.prep, ...WORD_ANIMATION_DATA.verb].map(item =>
        fetch('audio/anims/' + item.id + '.mp3').then(r => r.status).catch(() => 0)
    ))`);
    check(audioStatuses.length === 68 && audioStatuses.every(s => s === 200), 'all 68 animation audio files are served');

    // 重播
    await cdp.eval(`replayWordAnimation()`);
    await sleep(150);
    check(await cdp.eval(`document.getElementById('animStage').dataset.anim === 'in'`), 'replay keeps current word');

    // ---------- 逐个切换所有介词 ----------
    const prepSwitch = await cdp.eval(`(async () => {
        const ids = WORD_ANIMATION_DATA.prep.map(x => x.id);
        for (const id of ids) {
            WordAnimations.selectWord(id, { playSound: false });
            await new Promise(r => setTimeout(r, 40));
            if (document.getElementById('animStage').dataset.anim !== id) return 'stage:' + id;
            if (WordAnimations.state.currentId !== id) return 'state:' + id;
            if (document.getElementById('animWord').textContent !== WORD_ANIMATION_DATA.prep.find(x => x.id === id).en) return 'word:' + id;
            if (!document.querySelector('.anim-word-card.active')) return 'active:' + id;
        }
        return 'ok';
    })()`);
    check(prepSwitch === 'ok', 'all 17 preposition words can be selected and rendered');

    // ---------- 搜索：中文、英文高亮、模糊、空结果 ----------
    await typeSearch(cdp, '上面');
    const searchZh = await cdp.eval(`({
        n: document.querySelectorAll('.anim-word-card').length,
        summary: document.getElementById('animSearchSummary').textContent,
        hasQuery: document.getElementById('animSearchBox').classList.contains('has-query')
    })`);
    check(searchZh.n === 2 && /找到 2 个/.test(searchZh.summary) && searchZh.hasQuery,
        'Chinese search 上面 returns 2 results: ' + JSON.stringify(searchZh));

    await typeSearch(cdp, 'front');
    const searchEn = await cdp.eval(`({
        first: document.querySelector('.anim-word-card')?.dataset.id,
        mark: document.querySelectorAll('.anim-word-card mark').length
    })`);
    check(searchEn.first === 'in-front-of' && searchEn.mark >= 1,
        'English search highlights matched letters: ' + JSON.stringify(searchEn));

    await typeSearch(cdp, 'throuh');   // 打错一个字母
    const fuzzy = await cdp.eval(`({ first: document.querySelector('.anim-word-card')?.dataset.id, summary: document.getElementById('animSearchSummary').textContent })`);
    check(fuzzy.first === 'through', 'fuzzy typo search finds through: ' + JSON.stringify(fuzzy));

    await typeSearch(cdp, '中间');
    const kwSearch = await cdp.eval(`({ first: document.querySelector('.anim-word-card')?.dataset.id, tag: document.querySelector('.anim-word-card .anim-card-tag')?.textContent })`);
    check(kwSearch.first === 'between', 'keyword search 中间 finds between: ' + JSON.stringify(kwSearch));

    await typeSearch(cdp, 'read');
    const crossCat = await cdp.eval(`({
        first: document.querySelector('.anim-word-card')?.dataset.id,
        tag: document.querySelector('.anim-word-card .anim-card-tag')?.textContent
    })`);
    check(crossCat.first === 'read' && crossCat.tag === '动作', 'cross-category search shows category tag: ' + JSON.stringify(crossCat));
    await cdp.eval(`document.querySelector('.anim-word-card[data-id="read"]').click()`);
    await sleep(250);
    check(await cdp.eval(`WordAnimations.state.cat === 'verb' && document.querySelector('.anim-tab[data-cat="verb"]').classList.contains('active')`), 'clicking cross-category result switches tab');

    await typeSearch(cdp, 'zzzzzz');
    check(await cdp.eval(`!!document.querySelector('.anim-empty')`), 'no-result state shown');
    check(await cdp.eval(`document.querySelectorAll('.anim-word-card').length === 0`), 'no word cards for empty search');

    await cdp.eval(`document.getElementById('animSearchClear').click()`);
    await sleep(250);
    check(await cdp.eval(`document.getElementById('animSearch').value === ''`), 'clear button empties search input');
    check(await cdp.eval(`document.querySelectorAll('.anim-word-card').length === 51`), 'clearing search restores the verb list');
    check(await cdp.eval(`document.getElementById('animSearchSummary').textContent === ''`), 'search summary cleared');

    // 键盘：Enter 选中第一个结果，Escape 清除
    await typeSearch(cdp, 'jump');
    await cdp.eval(`document.getElementById('animSearch').dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }))`);
    await sleep(250);
    check(await cdp.eval(`WordAnimations.state.currentId === 'jump'`), 'Enter selects first search result');
    await cdp.eval(`document.getElementById('animSearch').dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))`);
    await sleep(200);
    check(await cdp.eval(`document.getElementById('animSearch').value === ''`), 'Escape clears search');

    // ---------- 动作分类 + 逐个切换 ----------
    await cdp.eval(`document.querySelector('.anim-tab[data-cat="verb"]').click()`);
    await sleep(400);
    check(await cdp.eval(`document.querySelectorAll('.anim-word-card').length === 51`), 'verb grid has 51 cards');
    check(await cdp.eval(`document.getElementById('animWord').textContent === 'push'`), 'verb category starts with push');
    check(await cdp.eval(`document.getElementById('animStage').dataset.cat === 'verb'`), 'stage switches to verb category');
    check(await cdp.eval(`document.getElementById('animStage').dataset.anim === 'push'`), 'stage data-anim = push');
    const verbSwitch = await cdp.eval(`(async () => {
        const ids = WORD_ANIMATION_DATA.verb.map(x => x.id);
        for (const id of ids) {
            WordAnimations.selectWord(id, { playSound: false });
            await new Promise(r => setTimeout(r, 40));
            if (document.getElementById('animStage').dataset.anim !== id) return 'stage:' + id;
            if (WordAnimations.state.currentId !== id) return 'state:' + id;
        }
        return 'ok';
    })()`);
    check(verbSwitch === 'ok', 'all 51 action words can be selected and rendered');
    await cdp.eval(`WordAnimations.selectWord('push', { playSound: false })`);
    await sleep(300);
    await cdp.screenshot('61-anim-verb.png');

    // ---------- 返回背单词 / 再次进入 ----------
    await cdp.eval(`backToWordSetup()`);
    await sleep(300);
    check(await cdp.eval(`document.getElementById('wordGameStartScreen').style.display === 'flex'`), 'back to word setup');
    check(await cdp.eval(`document.getElementById('wordAnimScreen').style.display === 'none'`), 'animation screen hidden after back');
    await cdp.eval(`openWordAnimations()`);
    await sleep(400);
    check(await cdp.eval(`document.getElementById('wordAnimScreen').style.display === 'flex'`), 'animation screen can be reopened');
    check(await cdp.eval(`document.getElementById('animWord').textContent === 'in'`), 'reopening resets to the first preposition');

    // ---------- 移动端 ----------
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
    await sleep(500);
    await cdp.screenshot('62-anim-mobile.png');
    const overflow = await cdp.eval(`(() => {
        const c = document.querySelector('.game-container');
        return { scrollWidth: c.scrollWidth, clientWidth: c.clientWidth };
    })()`);
    check(overflow.scrollWidth <= overflow.clientWidth + 1, 'no horizontal overflow on mobile: ' + JSON.stringify(overflow));
    check(await cdp.eval(`document.querySelectorAll('.anim-word-card').length === 17`), 'mobile preposition grid rendered');
    const mobileSvg = await cdp.eval(`(() => { const s = document.querySelector('#animSvg'); return { w: s.clientWidth, h: s.clientHeight }; })()`);
    check(mobileSvg.w > 200 && mobileSvg.h > 130, 'mobile SVG scene has a usable size: ' + JSON.stringify(mobileSvg));

    // ---------- 控制台错误 ----------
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