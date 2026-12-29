// End-to-end test for the synonyms / antonyms table (Chrome DevTools Protocol).
// Usage: node tools/e2e_word_relations.js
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

async function typeSearch(cdp, text) {
    await cdp.eval(`(() => {
        const input = document.getElementById('relSearch');
        input.value = ${JSON.stringify(text)};
        input.dispatchEvent(new Event('input', { bubbles: true }));
    })()`);
    await sleep(200);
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

    // ---------- 数据完整性 ----------
    check(await cdp.eval(`typeof WordRelations === 'object'`), 'WordRelations module available');
    check(await cdp.eval(`typeof WORD_RELATION_DATA === 'object'`), 'relation data available');
    const missing = await cdp.eval(`WordRelations.missingWords()`);
    check(Array.isArray(missing) && missing.length === 0, 'all relation words exist in the vocabulary: ' + JSON.stringify(missing));
    const stats = await cdp.eval(`WordRelations.stats()`);
    check(stats.synonyms === 19, '19 synonym groups: ' + stats.synonyms);
    check(stats.antonyms === 31, '31 antonym pairs: ' + stats.antonyms);
    check(stats.words === 92, '92 distinct words involved: ' + stats.words);
    const invalid = await cdp.eval(`(() => {
        const out = [];
        ['synonyms','antonyms'].forEach(k => WordRelations.data[k].forEach(g => {
            if (!Array.isArray(g.words) || g.words.length < 2) out.push(k + ':' + JSON.stringify(g));
        }));
        return out;
    })()`);
    check(invalid.length === 0, 'every relation has at least 2 words');

    // ---------- 打开页面 ----------
    await cdp.eval(`(async () => { await selectGame('word-game'); openWordRelations(); })()`);
    await sleep(450);
    check(await cdp.eval(`document.getElementById('wordRelationsScreen').style.display === 'flex'`), 'relations screen visible');
    check(await cdp.eval(`document.getElementById('wordGameStartScreen').style.display === 'none'`), 'setup hidden while relations open');
    check(await cdp.eval(`document.querySelectorAll('.rel-tab').length === 3`), '3 filter tabs (all / synonyms / antonyms)');
    check(await cdp.eval(`document.getElementById('relSynCount').textContent === '19'`), 'synonym tab count = 19');
    check(await cdp.eval(`document.getElementById('relAntCount').textContent === '31'`), 'antonym tab count = 31');
    check(await cdp.eval(`document.querySelectorAll('.rel-card').length === 50`), 'all tab renders 50 relations');
    check(await cdp.eval(`document.querySelectorAll('.rel-word').length > 100`), 'relation words rendered');
    const firstCard = await cdp.eval(`(() => {
        const c = document.querySelector('.rel-card');
        return { kind: c.querySelector('.rel-kind')?.textContent, words: [...c.querySelectorAll('.rel-en')].map(e => e.textContent) };
    })()`);
    check(firstCard.kind === '同义词' && firstCard.words.includes('dad') && firstCard.words.includes('father'), 'first card is dad / father: ' + JSON.stringify(firstCard));
    await cdp.screenshot('70-relations.png');

    // 中文释义与发音路径
    const wordInfo = await cdp.eval(`(() => {
        const btn = document.querySelector('.rel-word');
        const item = WordRelations.resolve(btn.dataset.en);
        btn.click();
        return { en: item.en, zh: item.zh, audio: item.audio, playing: WordRelations.audioEl ? WordRelations.audioEl.src : '' };
    })()`);
    check(wordInfo.zh && wordInfo.audio, 'relation word resolves Chinese meaning and audio: ' + JSON.stringify(wordInfo));
    check(/audio\/words\/.+\.mp3$/.test(wordInfo.playing || ''), 'clicking a relation word plays recorded audio');
    const audioStatus = await cdp.eval(`Promise.all([...new Set(['synonyms','antonyms'].flatMap(k =>
        WORD_RELATION_DATA[k].flatMap(g => g.words)
    ))].map(en => {
        const item = WordRelations.resolve(en);
        return item && item.audio ? fetch(item.audio).then(r => r.status).catch(() => 0) : 0;
    }))`);
    check(audioStatus.length > 50 && audioStatus.every(s => s === 200), 'all relation word audio files are served (' + audioStatus.length + ')');

    // ---------- 筛选 tabs ----------
    await cdp.eval(`document.querySelector('.rel-tab[data-type="synonyms"]').click()`);
    await sleep(200);
    check(await cdp.eval(`document.querySelectorAll('.rel-card').length === 19`), 'synonyms tab shows 19 cards');
    check(await cdp.eval(`document.querySelectorAll('.rel-kind.syn').length === 19`), 'synonym cards all tagged 同义词');
    await cdp.eval(`document.querySelector('.rel-tab[data-type="antonyms"]').click()`);
    await sleep(200);
    check(await cdp.eval(`document.querySelectorAll('.rel-card').length === 31`), 'antonyms tab shows 31 cards');
    check(await cdp.eval(`document.querySelectorAll('.rel-kind.ant').length === 31`), 'antonym cards all tagged 反义词');
    const antonymWords = await cdp.eval(`[...document.querySelectorAll('.rel-card.rel-ant .rel-word')].map(b => b.dataset.en)`);
    check(!['boy', 'girl', 'brother', 'sister', 'dad', 'mum', 'father', 'mother'].some(en => antonymWords.includes(en)),
        'family/gender pairs are not listed as antonyms: ' + JSON.stringify(antonymWords.slice(0, 10)));
    check(!antonymWords.includes('sister') && !antonymWords.includes('brother'), 'brother / sister removed from antonyms');
    check(await cdp.eval(`!!document.querySelector('.rel-sep.is-ant')`), 'antonym separator rendered');

    // ---------- 搜索 ----------
    await cdp.eval(`document.querySelector('.rel-tab[data-type="all"]').click()`);
    await sleep(150);
    await typeSearch(cdp, 'big');
    const searchBig = await cdp.eval(`({
        n: document.querySelectorAll('.rel-card').length,
        words: [...document.querySelectorAll('.rel-card .rel-en')].map(e => e.textContent),
        summary: document.getElementById('relSummary').textContent
    })`);
    check(searchBig.n === 1 && searchBig.words.includes('big') && searchBig.words.includes('small'), 'search big finds big / small: ' + JSON.stringify(searchBig));
    check(/找到 1 组/.test(searchBig.summary), 'search summary shows result count: ' + searchBig.summary);

    await typeSearch(cdp, 'happy');
    const searchHappy = await cdp.eval(`({ n: document.querySelectorAll('.rel-card').length, summary: document.getElementById('relSummary').textContent })`);
    check(searchHappy.n >= 2, 'search happy finds happy/unhappy relations: ' + JSON.stringify(searchHappy));

    await typeSearch(cdp, '大');
    const searchZh = await cdp.eval(`({ n: document.querySelectorAll('.rel-card').length, hasBig: [...document.querySelectorAll('.rel-card .rel-en')].some(e => e.textContent === 'big') })`);
    check(searchZh.n >= 1 && searchZh.hasBig, 'Chinese search 大 finds big: ' + JSON.stringify(searchZh));

    await typeSearch(cdp, 'zzzzzz');
    check(await cdp.eval(`!!document.querySelector('.rel-empty')`), 'empty state for no matches');
    check(await cdp.eval(`document.querySelectorAll('.rel-card').length === 0`), 'no cards for empty search');

    await cdp.eval(`document.getElementById('relSearchClear').click()`);
    await sleep(200);
    check(await cdp.eval(`document.getElementById('relSearch').value === ''`), 'clear button empties search');
    check(await cdp.eval(`document.querySelectorAll('.rel-card').length === 50`), 'clearing restores all relations');
    check(await cdp.eval(`document.getElementById('relSearchBox').classList.contains('has-query') === false`), 'search box clear state reset');

    // 键盘 Escape 清空
    await typeSearch(cdp, 'dad');
    await cdp.eval(`document.getElementById('relSearch').dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))`);
    await sleep(150);
    check(await cdp.eval(`document.getElementById('relSearch').value === ''`), 'Escape clears search');

    // ---------- 返回 / 再次进入 ----------
    await cdp.eval(`backToWordSetup()`);
    await sleep(300);
    check(await cdp.eval(`document.getElementById('wordGameStartScreen').style.display === 'flex'`), 'back to word setup');
    check(await cdp.eval(`document.getElementById('wordRelationsScreen').style.display === 'none'`), 'relations screen hidden after back');
    await cdp.eval(`openWordRelations()`);
    await sleep(300);
    check(await cdp.eval(`document.getElementById('wordRelationsScreen').style.display === 'flex'`), 'relations screen can be reopened');

    // ---------- 移动端 ----------
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
    await sleep(400);
    await cdp.screenshot('71-relations-mobile.png');
    const overflow = await cdp.eval(`(() => {
        const c = document.querySelector('.game-container');
        return { scrollWidth: c.scrollWidth, clientWidth: c.clientWidth };
    })()`);
    check(overflow.scrollWidth <= overflow.clientWidth + 1, 'no horizontal overflow on mobile: ' + JSON.stringify(overflow));
    check(await cdp.eval(`document.querySelectorAll('.rel-card').length === 50`), 'mobile relations list rendered');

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
    console.log('ALL WORD-RELATION E2E CHECKS PASSED');
}

main().catch(err => {
    console.error('E2E crashed:', err);
    process.exit(1);
});