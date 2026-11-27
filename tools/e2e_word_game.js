// End-to-end test for the word game using Chrome DevTools Protocol.
// Usage: node tools/e2e_word_game.js [port]
const fs = require('fs');
const path = require('path');
const http = require('http');

const CDP_PORT = process.env.CDP_PORT || 9333;
const APP_URL = process.env.APP_URL || 'http://127.0.0.1:8123/index.html';
const SHOT_DIR = path.resolve(__dirname, 'screenshots');
fs.mkdirSync(SHOT_DIR, { recursive: true });

const failures = [];
const notes = [];
function check(cond, msg) {
    if (!cond) { failures.push(msg); console.error('FAIL:', msg); }
    else console.log('ok  -', msg);
}
function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

async function waitFor(cdp, expression, timeoutMs = 30000, label = expression) {
    const start = Date.now();
    while (Date.now() - start < timeoutMs) {
        try {
            if (await cdp.eval(expression)) return true;
        } catch (e) { /* page may still be loading */ }
        await sleep(150);
    }
    throw new Error('waitFor timeout: ' + label);
}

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
        this.events = [];
        this.consoleLogs = [];
        this.exceptions = [];
        ws.addEventListener('close', () => {
            for (const [, p] of this.pending) {
                try { p.reject(new Error('CDP websocket closed')); } catch (e) {}
            }
            this.pending.clear();
        });
        ws.addEventListener('message', ev => {
            const msg = JSON.parse(ev.data);
            if (msg.id && this.pending.has(msg.id)) {
                const { resolve, reject } = this.pending.get(msg.id);
                this.pending.delete(msg.id);
                if (msg.error) reject(new Error(JSON.stringify(msg.error)));
                else resolve(msg.result);
            } else if (msg.method) {
                this.events.push(msg);
                if (msg.method === 'Runtime.consoleAPICalled') {
                    this.consoleLogs.push((msg.params.args || []).map(a => a.value !== undefined ? a.value : a.description).join(' '));
                } else if (msg.method === 'Runtime.exceptionThrown') {
                    const details = msg.params.exceptionDetails || {};
                    const desc = details.exception && (details.exception.description || details.exception.value);
                    this.exceptions.push((details.text || 'exception') + ' :: ' + (desc || JSON.stringify(details)).slice(0, 600));
                }
            }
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
            try {
                this.ws.send(JSON.stringify({ id, method, params }));
            } catch (e) {
                clearTimeout(timer);
                this.pending.delete(id);
                reject(e);
            }
        });
    }
    async eval(expression) {
        const res = await this.send('Runtime.evaluate', {
            expression,
            awaitPromise: true,
            returnByValue: true,
            userGesture: true
        });
        if (res.exceptionDetails) {
            throw new Error('eval failed: ' + (res.exceptionDetails.text || '') + ' ' + JSON.stringify(res.exceptionDetails.exception || {}).slice(0, 300));
        }
        return res.result.value;
    }
    async screenshot(name) {
        const res = await this.send('Page.captureScreenshot', { format: 'png' });
        const p = path.join(SHOT_DIR, name);
        fs.writeFileSync(p, Buffer.from(res.data, 'base64'));
        return p;
    }
}

async function main() {
    const targets = await httpJson(`http://127.0.0.1:${CDP_PORT}/json/list`);
    const page = targets.find(t => t.type === 'page');
    if (!page) throw new Error('no page target found');
    const ws = new WebSocket(page.webSocketDebuggerUrl);
    await new Promise((resolve, reject) => {
        ws.addEventListener('open', resolve, { once: true });
        ws.addEventListener('error', reject, { once: true });
    });
    const cdp = new CDP(ws);
    await cdp.send('Page.enable');
    await cdp.send('Runtime.enable');
    await cdp.send('Log.enable').catch(() => {});
    await cdp.send('Network.enable');
    await cdp.send('Network.setBlockedURLs', { urls: ['*cdnjs.cloudflare.com*', '*cdn.jsdelivr.net*'] });
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });

    await cdp.send('Page.navigate', { url: APP_URL });
    await waitFor(cdp, `document.readyState === 'complete' && typeof selectGame === 'function'`, 45000, 'app boot');
    // 清掉上一次运行留下的设置，保证从默认状态开始
    await cdp.eval(`localStorage.clear()`);
    await cdp.send('Page.reload', { ignoreCache: true });
    await waitFor(cdp, `document.readyState === 'complete' && typeof selectGame === 'function'`, 45000, 'app boot after reload');

    // ---------- 1. collection page ----------
    const cardTitles = await cdp.eval(`[...document.querySelectorAll('.game-card-title')].map(e => e.textContent.trim())`);
    check(Array.isArray(cardTitles) && cardTitles.length >= 3, 'games collection shows >=3 cards: ' + JSON.stringify(cardTitles));
    check(cardTitles.includes('背单词游戏'), 'collection contains 背单词游戏 card');
    check(await cdp.eval(`typeof WordGame === 'object'`), 'WordGame global available');
    check(await cdp.eval(`typeof WORD_BOOKS !== 'undefined' && WORD_BOOKS.length === 8`), 'WORD_BOOKS data available (8 books)');

    await cdp.eval(`selectGame('word-game')`);
    await sleep(300);
    // headless Chrome 没有音频设备，屏蔽音效/朗读避免 CDP 卡顿（不影响产品功能验证）
    await cdp.eval(`WordGame.speak = () => {}; WordGame.playTone = () => {}; true`);
    check(await cdp.eval(`document.getElementById('wordGameStartScreen').style.display === 'flex'`), 'setup screen visible after selecting game');
    check(await cdp.eval(`document.getElementById('gamesCollectionScreen').style.display === 'none'`), 'collection screen hidden');
    check(await cdp.eval(`document.querySelectorAll('#wordGradeOptions .word-chip').length === 4`), '4 grade chips');
    check(await cdp.eval(`document.querySelectorAll('#wordSemesterOptions .word-chip').length === 2`), '2 semester chips');
    check(await cdp.eval(`document.querySelectorAll('#wordUnitOptions .word-chip').length >= 9`), 'scope chips include all units');
    check(await cdp.eval(`document.getElementById('wordDifficultyBlock').style.display === 'none'`), 'difficulty hidden in choice mode');
    await cdp.screenshot('01-setup-choice.png');

    // ---------- 2. choice mode full round ----------
    await cdp.eval(`startWordGame()`);
    await sleep(400);
    check(await cdp.eval(`document.getElementById('wordGameScreen').style.display === 'block'`), 'game screen visible');
    check(await cdp.eval(`document.querySelectorAll('#wordOptions .word-option').length === 4`), '4 options rendered');
    check(await cdp.eval(`document.getElementById('wordSpellArea').style.display === 'none'`), 'spell area hidden in choice mode');
    await cdp.screenshot('02-choice-question.png');

    let questionCount = await cdp.eval(`document.getElementById('wordQTotal').textContent`);
    check(questionCount === '10', 'choice round has 10 questions, got ' + questionCount);

    for (let i = 0; i < 10; i++) {
        const info = await cdp.eval(`(() => {
            const q = WordGame.state.questions[WordGame.state.index];
            return { en: q.entry.en, zh: q.entry.zh, options: q.options };
        })()`);
        // click correct option by matching data-zh
        await cdp.eval(`(() => {
            const zh = WordGame.state.questions[WordGame.state.index].entry.zh;
            const btn = [...document.querySelectorAll('#wordOptions .word-option')].find(b => b.dataset.zh === zh);
            if (!btn) throw new Error('correct option missing for ' + zh);
            btn.click();
        })()`);
        await sleep(150);
        const feedbackOk = await cdp.eval(`document.getElementById('wordFeedback').className.includes('ok')`);
        check(feedbackOk, `Q${i + 1}: correct answer feedback (${info.en})`);
        const nextVisible = await cdp.eval(`document.getElementById('wordAnswerActions').style.display !== 'none'`);
        check(nextVisible, `Q${i + 1}: next button visible`);
        await cdp.eval(`nextWordQuestion()`);
        await sleep(200);
    }
    await sleep(400);
    check(await cdp.eval(`document.getElementById('wordGameResultScreen').style.display === 'flex'`), 'result screen visible after 10 questions');
    const result = await cdp.eval(`({
        rate: document.getElementById('wordResultRate').textContent,
        correct: document.getElementById('wordResultCorrect').textContent,
        total: document.getElementById('wordResultTotal').textContent,
        reviewItems: document.querySelectorAll('#wordResultDetails .word-review-item').length
    })`);
    check(result.correct === '10' && result.rate === '100%', 'choice round scored 10/10: ' + JSON.stringify(result));
    check(result.reviewItems === 10, 'review list has 10 items');
    await cdp.screenshot('03-result-choice.png');

    // ---------- 3. spell mode: wrong answer, then correct round ----------
    await cdp.eval(`backToWordSetup()`);
    await sleep(300);
    // choose 6 年级下册 (richer word list) + spell mode + 30%
    await cdp.eval(`(() => {
        const g = [...document.querySelectorAll('#wordGradeOptions .word-chip')].find(b => b.dataset.grade === '6');
        g.click();
    })()`);
    await sleep(150);
    await cdp.eval(`(() => {
        const s = [...document.querySelectorAll('#wordSemesterOptions .word-chip')].find(b => b.dataset.sem === '下');
        s.click();
    })()`);
    await sleep(150);
    await cdp.eval(`(() => {
        const m = [...document.querySelectorAll('#wordModeOptions .word-mode-card')].find(b => b.dataset.mode === 'spell');
        m.click();
    })()`);
    await sleep(200);
    check(await cdp.eval(`document.getElementById('wordDifficultyBlock').style.display === 'flex'`), 'difficulty visible in spell mode');
    check(await cdp.eval(`document.querySelectorAll('#wordDifficultyOptions .word-chip').length === 3`), '3 difficulty chips');
    const summary = await cdp.eval(`document.getElementById('wordSetupSummary').textContent`);
    check(/可拼写单词/.test(summary), 'spell summary mentions spellable words: ' + summary);
    await cdp.screenshot('04-setup-spell.png');

    await cdp.eval(`startWordGame()`);
    await sleep(400);
    check(await cdp.eval(`document.getElementById('wordSpellArea').style.display === 'block'`), 'spell area visible');
    check(await cdp.eval(`document.querySelectorAll('#wordOptions .word-option').length === 0`), 'no choice options in spell mode');
    const firstSpell = await cdp.eval(`(() => {
        const q = WordGame.state.questions[WordGame.state.index];
        return {
            en: q.entry.en,
            zh: q.entry.zh,
            mask: q.maskInfo.mask,
            ratio: q.maskInfo.ratio,
            hidden: q.maskInfo.hiddenLetters,
            total: q.maskInfo.totalLetters
        };
    })()`);
    check(firstSpell.mask.length === firstSpell.en.length, 'mask length equals word length: ' + JSON.stringify(firstSpell));
    check(firstSpell.mask.includes('_'), 'mask contains blanks');
    check(firstSpell.mask[0] !== '_' || firstSpell.en.length === 1, 'first letter visible at 30%: ' + firstSpell.mask);
    const hint = await cdp.eval(`document.getElementById('wordBlankHint').textContent`);
    check(hint === firstSpell.mask, 'blank hint matches question mask');
    await cdp.screenshot('05-spell-question.png');

    // submit a wrong answer first
    await cdp.eval(`(() => {
        const input = document.getElementById('wordSpellInput');
        input.value = 'zzzz';
        input.dispatchEvent(new Event('input', { bubbles: true }));
        document.getElementById('wordSpellSubmitBtn').click();
    })()`);
    await sleep(200);
    const wrongFeedback = await cdp.eval(`document.getElementById('wordFeedback').innerHTML`);
    check(/正确拼写/.test(wrongFeedback), 'wrong answer reveals correct spelling');
    check(await cdp.eval(`document.getElementById('wordFeedback').className.includes('bad')`), 'wrong answer feedback style');
    await cdp.screenshot('06-spell-wrong.png');
    await cdp.eval(`nextWordQuestion()`);
    await sleep(250);

    // remaining 9 answers correct
    for (let i = 1; i < 10; i++) {
        const en = await cdp.eval(`WordGame.state.questions[WordGame.state.index].entry.en`);
        await cdp.eval(`(() => {
            const input = document.getElementById('wordSpellInput');
            input.value = ${JSON.stringify(en)};
            document.getElementById('wordSpellSubmitBtn').click();
        })()`);
        await sleep(120);
        check(await cdp.eval(`document.getElementById('wordFeedback').className.includes('ok')`), `spell Q${i + 1}: accepted correct answer (${en})`);
        await cdp.eval(`nextWordQuestion()`);
        await sleep(180);
    }
    await sleep(400);
    const spellResult = await cdp.eval(`({
        rate: document.getElementById('wordResultRate').textContent,
        correct: document.getElementById('wordResultCorrect').textContent,
        total: document.getElementById('wordResultTotal').textContent
    })`);
    check(spellResult.correct === '9' && spellResult.rate === '90%', 'spell round scored 9/10: ' + JSON.stringify(spellResult));
    await cdp.screenshot('07-result-spell.png');

    // ---------- 4. 100% difficulty & unit scope ----------
    await cdp.eval(`backToWordSetup()`);
    await sleep(250);
    await cdp.eval(`(() => {
        const d = [...document.querySelectorAll('#wordDifficultyOptions .word-chip')].find(b => b.dataset.diff === 'high');
        d.click();
    })()`);
    await sleep(150);
    check(await cdp.eval(`(() => {
        const d = [...document.querySelectorAll('#wordDifficultyOptions .word-chip')].find(b => b.dataset.diff === 'high');
        return d.classList.contains('active');
    })()`), '100% difficulty selected');
    // scope: Unit 1
    await cdp.eval(`(() => {
        const scope = [...document.querySelectorAll('#wordUnitOptions .word-chip')].find(b => b.dataset.scope === 'u1');
        scope.click();
    })()`);
    await sleep(200);
    const unitSummary = await cdp.eval(`document.getElementById('wordSetupSummary').textContent`);
    check(/Unit 1/.test(unitSummary), 'unit scope summary: ' + unitSummary);
    await cdp.eval(`startWordGame()`);
    await sleep(400);
    const highMask = await cdp.eval(`(() => {
        const q = WordGame.state.questions[WordGame.state.index];
        return { mask: q.maskInfo.mask, en: q.entry.en, total: document.getElementById('wordQTotal').textContent };
    })()`);
    check(highMask.mask === '_'.repeat(highMask.en.length), '100% difficulty fully blank: ' + highMask.mask + ' for ' + highMask.en);
    await cdp.screenshot('08-spell-100.png');
    // answer one question then quit
    await cdp.eval(`(() => {
        const input = document.getElementById('wordSpellInput');
        input.value = WordGame.state.questions[WordGame.state.index].entry.en;
        document.getElementById('wordSpellSubmitBtn').click();
    })()`);
    await sleep(200);
    await cdp.eval(`quitWordGame()`);
    await sleep(300);
    check(await cdp.eval(`document.getElementById('wordGameResultScreen').style.display === 'flex'`), 'quit after answering shows result');

    // ---------- 5. back to collection ----------
    await cdp.eval(`backToGamesCollection()`);
    await sleep(250);
    check(await cdp.eval(`document.getElementById('gamesCollectionScreen').style.display === 'flex'`), 'back to collection visible');
    check(await cdp.eval(`document.getElementById('wordGameStartScreen').style.display === 'none'`), 'word setup screen hidden after leaving');

    // ---------- 5b. settings persistence & restart ----------
    await cdp.eval(`selectGame('word-game')`);
    await sleep(300);
    const restored = await cdp.eval(`(() => ({
        grade: document.querySelector('#wordGradeOptions .word-chip.active')?.textContent,
        sem: document.querySelector('#wordSemesterOptions .word-chip.active')?.textContent,
        mode: document.querySelector('#wordModeOptions .word-mode-card.active')?.dataset.mode,
        diff: document.querySelector('#wordDifficultyOptions .word-chip.active')?.dataset.diff
    }))()`);
    check(restored.grade === '六年级' && restored.sem === '下册' && restored.mode === 'spell' && restored.diff === 'high',
        'settings restored on re-entry: ' + JSON.stringify(restored));

    await cdp.eval(`startWordGame()`);
    await sleep(350);
    await cdp.eval(`(() => {
        const en = WordGame.state.questions[WordGame.state.index].entry.en;
        const input = document.getElementById('wordSpellInput');
        input.value = en;
        document.getElementById('wordSpellSubmitBtn').click();
    })()`);
    await sleep(200);
    await cdp.eval(`quitWordGame()`);
    await sleep(250);
    await cdp.eval(`restartWordGame()`);
    await sleep(400);
    const restarted = await cdp.eval(`({
        visible: document.getElementById('wordGameScreen').style.display === 'block',
        resultHidden: document.getElementById('wordGameResultScreen').style.display === 'none',
        score: document.getElementById('wordScore').textContent,
        index: document.getElementById('wordQIndex').textContent
    })`);
    check(restarted.visible && restarted.resultHidden, 'restart returns to game screen');
    check(restarted.score === '0' && restarted.index === '1', 'restart resets score/index: ' + JSON.stringify(restarted));

    // ---------- 5c. small scope (appendix only) ----------
    await cdp.eval(`backToWordSetup()`);
    await sleep(250);
    await cdp.eval(`(() => {
        const g = [...document.querySelectorAll('#wordGradeOptions .word-chip')].find(b => b.dataset.grade === '4');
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
    await sleep(150);
    await cdp.eval(`(() => {
        const scope = [...document.querySelectorAll('#wordUnitOptions .word-chip')].find(b => b.dataset.scope === 'proper');
        scope.click();
    })()`);
    await sleep(200);
    const appendixSummary = await cdp.eval(`document.getElementById('wordSetupSummary').textContent`);
    check(/6 个词条/.test(appendixSummary), 'appendix choice scope summary: ' + appendixSummary);
    await cdp.eval(`startWordGame()`);
    await sleep(350);
    const smallRound = await cdp.eval(`({
        total: document.getElementById('wordQTotal').textContent,
        options: document.querySelectorAll('#wordOptions .word-option').length
    })`);
    check(smallRound.total === '6' && smallRound.options === 4, 'small scope still gives 4 options: ' + JSON.stringify(smallRound));
    await cdp.eval(`quitWordGame()`);
    await sleep(250);
    await cdp.eval(`backToGamesCollection()`);
    await sleep(250);

    // ---------- 5d. QA regression checks (layout + appendix label + early quit) ----------
    await cdp.eval(`selectGame('word-game')`);
    await sleep(300);
    await cdp.eval(`(() => {
        const g = [...document.querySelectorAll('#wordGradeOptions .word-chip')].find(b => b.dataset.grade === '6');
        g.click();
    })()`);
    await sleep(120);
    await cdp.eval(`(() => {
        const s = [...document.querySelectorAll('#wordSemesterOptions .word-chip')].find(b => b.dataset.sem === '下');
        s.click();
    })()`);
    await sleep(200);
    const chips = await cdp.eval(`(() => {
        const box = document.getElementById('wordUnitOptions');
        return {
            count: box.querySelectorAll('.word-chip').length,
            clipped: box.scrollHeight > box.clientHeight + 1,
            display: getComputedStyle(document.getElementById('wordDifficultyBlock')).display
        };
    })()`);
    check(chips.count === 13, '6b scope chips include all units: ' + chips.count);
    check(!chips.clipped, 'scope chips are not clipped on desktop');
    check(chips.display === 'flex' || chips.display === 'none', 'setup row uses flex layout: ' + chips.display);
    await cdp.eval(`(() => {
        const m = [...document.querySelectorAll('#wordModeOptions .word-mode-card')].find(b => b.dataset.mode === 'spell');
        m.click();
    })()`);
    await sleep(150);
    check(await cdp.eval(`getComputedStyle(document.getElementById('wordDifficultyBlock')).display === 'flex'`), 'difficulty row is flex in spell mode');
    const maxLen = await cdp.eval(`document.getElementById('wordSpellInput').getAttribute('maxlength')`);
    check(maxLen === '60', 'spell input maxlength set: ' + maxLen);

    // appendix scope label in answer header
    await cdp.eval(`(() => {
        const g = [...document.querySelectorAll('#wordGradeOptions .word-chip')].find(b => b.dataset.grade === '4');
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
    const scopeText = await cdp.eval(`document.getElementById('wordGameScope').textContent`);
    check(/附录·专有名词/.test(scopeText), 'answer header shows appendix prefix: ' + scopeText);

    // early quit title
    await cdp.eval(`(() => {
        const zh = WordGame.state.questions[WordGame.state.index].entry.zh;
        const btn = [...document.querySelectorAll('#wordOptions .word-option')].find(b => b.dataset.zh === zh);
        btn.click();
    })()`);
    await sleep(150);
    await cdp.eval(`quitWordGame()`);
    await sleep(250);
    const quitTitle = await cdp.eval(`document.getElementById('wordResultTitle').textContent`);
    check(/提前结束/.test(quitTitle), 'early quit shows 提前结束 title: ' + quitTitle);
    await cdp.eval(`backToGamesCollection()`);
    await sleep(200);

    // ---------- 6. mobile layout ----------
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
    await cdp.eval(`selectGame('word-game')`);
    await sleep(300);
    await cdp.screenshot('09-mobile-setup.png');
    await cdp.eval(`startWordGame()`);
    await sleep(400);
    await cdp.screenshot('10-mobile-choice.png');
    const overflow = await cdp.eval(`(() => {
        const c = document.querySelector('.game-container');
        return { scrollWidth: c.scrollWidth, clientWidth: c.clientWidth };
    })()`);
    check(overflow.scrollWidth <= overflow.clientWidth + 1, 'no horizontal overflow on mobile: ' + JSON.stringify(overflow));

    // ---------- console errors ----------
    const pageErrors = cdp.exceptions.concat(cdp.consoleLogs.filter(l => /error/i.test(l)));
    const relevantErrors = pageErrors.filter(e => !/three|orbit|cdn|net::|Failed to load/i.test(e));
    check(relevantErrors.length === 0, 'no JS errors in console: ' + JSON.stringify(relevantErrors.slice(0, 5)));

    await cdp.send('Page.navigate', { url: 'about:blank' }).catch(() => {});
    ws.close();

    console.log('\n===== summary =====');
    console.log('failures:', failures.length);
    if (failures.length) {
        failures.forEach(f => console.log(' -', f));
        process.exit(1);
    }
    console.log('ALL E2E CHECKS PASSED');
}

main().catch(err => {
    console.error('E2E crashed:', err);
    process.exit(1);
});