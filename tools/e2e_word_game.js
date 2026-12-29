// End-to-end test for the word game using Chrome DevTools Protocol.
// Covers: setup UI, choice mode (auto-advance on correct), wrong answer pause,
// completion mode (inline letter slots), dictation mode, settings/restart, mobile.
// Usage: node tools/e2e_word_game.js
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
                this.exceptions.push((d.text || 'exception') + ' :: ' + String(desc || JSON.stringify(d)).slice(0, 600));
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
            throw new Error('eval failed: ' + (res.exceptionDetails.text || '') + ' ' +
                JSON.stringify(res.exceptionDetails.exception || {}).slice(0, 300));
        }
        return res.result.value;
    }
    async screenshot(name) {
        const res = await this.send('Page.captureScreenshot', { format: 'png' });
        fs.writeFileSync(path.join(SHOT_DIR, name), Buffer.from(res.data, 'base64'));
    }
}

async function waitFor(cdp, expression, timeoutMs = 30000, label = expression) {
    const start = Date.now();
    while (Date.now() - start < timeoutMs) {
        try {
            if (await cdp.eval(expression)) return true;
        } catch (e) { /* page may be busy */ }
        await sleep(120);
    }
    throw new Error('waitFor timeout: ' + label);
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
    // 屏蔽第三方 CDN（three.js），避免无网环境下页面加载过慢影响测试
    await cdp.send('Network.setBlockedURLs', { urls: ['*cdnjs.cloudflare.com*', '*cdn.jsdelivr.net*'] });
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });
    await cdp.send('Page.navigate', { url: APP_URL });
    await waitFor(cdp, `document.readyState === 'complete' && typeof selectGame === 'function'`, 45000, 'app boot');
    await cdp.eval(`localStorage.clear()`);
    await cdp.send('Page.reload', { ignoreCache: true });
    await waitFor(cdp, `document.readyState === 'complete' && typeof selectGame === 'function'`, 45000, 'app boot after reload');

    // 游戏合集：背单词游戏 + RAZ 阅读
    const cards = await cdp.eval(`[...document.querySelectorAll('.game-card-title')].map(e => e.textContent)`);
    check(cards.length === 2 && cards[0] === '背单词游戏' && cards[1] === 'RAZ 阅读', 'collection contains 背单词游戏 and RAZ 阅读: ' + JSON.stringify(cards));
    check(await cdp.eval(`!document.getElementById('startScreen') && !document.getElementById('threeViewStartScreen')`), 'removed games are not in the page');

    // 无头 Chrome 没有音频设备，屏蔽音效/朗读避免卡顿（不影响功能验证）
    await cdp.eval(`(async () => { await selectGame('word-game'); WordGame.speak = () => {}; WordGame.playTone = () => {}; return true; })()`);
    await sleep(250);

    // ---------- 1. collection & setup UI ----------
    check(await cdp.eval(`typeof WordGame === 'object'`), 'WordGame global available');
    check(await cdp.eval(`WORD_BOOKS.length === 10`), 'WORD_BOOKS data available (10 books)');
    check(await cdp.eval(`document.getElementById('wordGameStartScreen').style.display === 'flex'`), 'setup screen visible');
    check(await cdp.eval(`document.querySelectorAll('#wordGradeOptions .word-chip').length === 5`), '5 grade chips');
    check(await cdp.eval(`document.querySelectorAll('#wordSemesterOptions .word-chip').length === 2`), '2 semester chips');
    check(await cdp.eval(`document.querySelectorAll('#wordModeOptions .word-mode-card').length === 3`), '3 mode cards');
    check(await cdp.eval(`document.getElementById('wordDifficultyBlock').style.display === 'none'`), 'difficulty hidden in choice mode');
    await cdp.screenshot('01-setup-choice.png');

    // ---------- 1b. word list browsing ----------
    await cdp.eval(`openWordList()`);
    await sleep(350);
    check(await cdp.eval(`document.getElementById('wordListViewScreen').style.display === 'flex'`), 'word list screen visible');
    check(await cdp.eval(`document.getElementById('wordGameStartScreen').style.display === 'none'`), 'setup hidden when word list open');
    check(await cdp.eval(`document.querySelectorAll('#wordListGradeOptions .word-chip').length === 5`), 'word list: 5 grade chips');
    check(await cdp.eval(`document.querySelectorAll('#wordListSemesterOptions .word-chip').length === 2`), 'word list: 2 semester chips');
    const listInfo = await cdp.eval(`(() => ({
        meta: document.getElementById('wordListMeta').textContent,
        rows: document.querySelectorAll('#wordListBody .word-list-row').length,
        units: document.querySelectorAll('#wordListBody .word-list-unit').length,
        playBtns: document.querySelectorAll('#wordListBody .word-list-play').length
    }))()`);
    check(/三年级上册/.test(listInfo.meta) && /共 165 条/.test(listInfo.meta), 'word list meta shows book + total: ' + listInfo.meta);
    check(listInfo.rows === 165, 'word list renders all 165 entries of 3a, got ' + listInfo.rows);
    check(listInfo.units === 9, 'word list groups by 9 units (incl. appendix), got ' + listInfo.units);
    check(listInfo.playBtns === 330, 'word list has play buttons (normal+slow): ' + listInfo.playBtns);
    await cdp.screenshot('16-word-list.png');

    // 发音按钮
    await cdp.eval(`document.querySelector('#wordListBody .word-list-play').click()`);
    await sleep(150);
    const listAudio = await cdp.eval(`WordGame._audioEl ? { src: WordGame._audioEl.src, rate: WordGame._audioEl.playbackRate } : null`);
    check(listAudio && /audio\/words\/.+\.mp3$/.test(listAudio.src), 'word list play button plays recorded audio');
    await cdp.eval(`document.querySelector('#wordListBody .word-list-play[data-slow="1"]').click()`);
    await sleep(120);
    check(await cdp.eval(`WordGame._audioEl.playbackRate === 0.75`), 'word list slow button plays at 0.75x');

    // 搜索
    await cdp.eval(`(() => {
        const input = document.getElementById('wordListSearchInput');
        input.value = 'happy';
        input.dispatchEvent(new Event('input', { bubbles: true }));
    })()`);
    await sleep(200);
    const searchInfo = await cdp.eval(`(() => ({
        rows: document.querySelectorAll('#wordListBody .word-list-row').length,
        meta: document.getElementById('wordListMeta').textContent,
        first: document.querySelector('#wordListBody .word-list-en')?.textContent || ''
    }))()`);
    check(searchInfo.rows >= 1 && /happy/i.test(searchInfo.first), 'word list search filters entries: ' + JSON.stringify(searchInfo));
    check(/搜索到/.test(searchInfo.meta), 'word list meta shows search result count: ' + searchInfo.meta);

    // 切换年级/册/范围
    await cdp.eval(`(() => {
        const input = document.getElementById('wordListSearchInput');
        input.value = '';
        input.dispatchEvent(new Event('input', { bubbles: true }));
    })()`);
    await sleep(120);
    await cdp.eval(`(() => {
        const g = [...document.querySelectorAll('#wordListGradeOptions .word-chip')].find(b => b.dataset.grade === '4');
        g.click();
    })()`);
    await sleep(200);
    await cdp.eval(`(() => {
        const scope = [...document.querySelectorAll('#wordListUnitOptions .word-chip')].find(b => b.dataset.scope === 'proper');
        scope.click();
    })()`);
    await sleep(200);
    const appendixList = await cdp.eval(`(() => ({
        meta: document.getElementById('wordListMeta').textContent,
        rows: document.querySelectorAll('#wordListBody .word-list-row').length,
        title: document.querySelector('#wordListBody .word-list-unit-title span')?.textContent
    }))()`);
    check(/附录·专有名词/.test(appendixList.meta) && appendixList.rows === 6, 'word list appendix scope: ' + JSON.stringify(appendixList));
    void appendixList;

    // 七年级下册单词表
    await cdp.eval(`(() => {
        const g = [...document.querySelectorAll('#wordListGradeOptions .word-chip')].find(b => b.dataset.grade === '7');
        g.click();
    })()`);
    await sleep(200);
    await cdp.eval(`(() => {
        const s = [...document.querySelectorAll('#wordListSemesterOptions .word-chip')].find(b => b.dataset.sem === '下');
        s.click();
    })()`);
    await sleep(200);
    const grade7List = await cdp.eval(`(() => ({
        meta: document.getElementById('wordListMeta').textContent,
        rows: document.querySelectorAll('#wordListBody .word-list-row').length,
        units: document.querySelectorAll('#wordListBody .word-list-unit').length,
        hasDolphin: [...document.querySelectorAll('#wordListBody .word-list-en')].some(e => e.textContent === 'dolphin')
    }))()`);
    check(/七年级下册/.test(grade7List.meta) && /共 299 条/.test(grade7List.meta), '7b word list meta: ' + grade7List.meta);
    check(grade7List.rows === 299 && grade7List.units === 8, '7b word list renders 299 entries in 8 units: ' + JSON.stringify(grade7List));
    check(grade7List.hasDolphin, '7b word list includes new words (dolphin)');

    // 返回背单词设置
    await cdp.eval(`backToWordSetup()`);
    await sleep(250);
    check(await cdp.eval(`document.getElementById('wordGameStartScreen').style.display === 'flex'`), 'back to setup from word list');
    check(await cdp.eval(`document.getElementById('wordListViewScreen').style.display === 'none'`), 'word list hidden after back');

    // ---------- 2. choice mode: correct answers auto-advance ----------
    await cdp.eval(`startWordGame()`);
    await sleep(350);
    check(await cdp.eval(`document.getElementById('wordGameScreen').style.display === 'block'`), 'game screen visible');
    check(await cdp.eval(`document.querySelectorAll('#wordOptions .word-option').length === 4`), '4 options rendered');
    check(await cdp.eval(`document.getElementById('wordSpellArea').style.display === 'none'`), 'spell area hidden in choice mode');
    // 题目出现后应自动播放该单词
    await sleep(260);
    const autoPlay = await cdp.eval(`(() => {
        const q = WordGame.state.questions[WordGame.state.index];
        const el = WordGame._audioEl;
        return { expected: q.entry.audio, src: el ? el.src : '', rate: el ? el.playbackRate : 0 };
    })()`);
    check(autoPlay.src.endsWith(autoPlay.expected), 'question auto-plays pronunciation: ' + JSON.stringify(autoPlay));
    check(autoPlay.rate === 1, 'auto pronunciation uses normal speed');
    await cdp.screenshot('02-choice-question.png');

    // 发音：预生成神经语音 + 慢速按钮 + 数据覆盖
    const audioInfo = await cdp.eval(`(() => {
        const q = WordGame.state.questions[WordGame.state.index];
        return {
            entryAudio: q.entry.audio,
            speakVisible: document.getElementById('wordSpeakBtn').style.display !== 'none',
            slowVisible: document.getElementById('wordSpeakSlowBtn').style.display !== 'none',
            preloaded: (WordGame._preloadedAudio || []).length,
            dataCoverage: WORD_BOOKS.every(b => b.units.every(u => u.words.every(w => typeof w[2] === 'string' && w[2].length > 0)))
        };
    })()`);
    check(/^audio\/words\/.+\.mp3$/.test(audioInfo.entryAudio || ''), 'question entry has pre-generated audio: ' + audioInfo.entryAudio);
    check(audioInfo.speakVisible && audioInfo.slowVisible, 'normal + slow pronunciation buttons visible');
    check(audioInfo.preloaded > 0, 'round audio preloaded: ' + audioInfo.preloaded);
    check(audioInfo.dataCoverage, 'all vocabulary entries carry audio paths');
    await cdp.eval(`document.getElementById('wordSpeakBtn').click()`);
    await sleep(120);
    const normalPlay = await cdp.eval(`WordGame._audioEl ? { src: WordGame._audioEl.src, rate: WordGame._audioEl.playbackRate } : null`);
    check(normalPlay && /audio\/words\/.+\.mp3$/.test(normalPlay.src), 'normal button plays recorded mp3');
    check(normalPlay && normalPlay.rate === 1, 'normal playback rate is 1x');
    await cdp.eval(`document.getElementById('wordSpeakSlowBtn').click()`);
    await sleep(120);
    check(await cdp.eval(`WordGame._audioEl.playbackRate === 0.75`), 'slow button plays at 0.75x');
    const audioStatus = await cdp.eval(`fetch(WordGame.state.questions[WordGame.state.index].entry.audio).then(r => r.status).catch(() => 0)`);
    check(audioStatus === 200, 'audio asset is served (HTTP ' + audioStatus + ')');

    let qTotal = await cdp.eval(`Number(document.getElementById('wordQTotal').textContent)`);
    check(qTotal === 10, 'choice round has 10 questions, got ' + qTotal);
    for (let i = 0; i < 10; i++) {
        await cdp.eval(`(() => {
            const zh = WordGame.state.questions[WordGame.state.index].entry.zh;
            const btn = [...document.querySelectorAll('#wordOptions .word-option')].find(b => b.dataset.zh === zh);
            if (!btn) throw new Error('correct option missing');
            btn.click();
        })()`);
        await sleep(120);
        check(await cdp.eval(`document.getElementById('wordFeedback').className.includes('ok')`), `choice Q${i + 1}: correct feedback`);
        check(await cdp.eval(`document.getElementById('wordAnswerActions').style.display === 'none'`), `choice Q${i + 1}: no manual next button on correct`);
        // 自动跳题（最后一题跳结果页）
        await waitFor(cdp, `document.getElementById('wordGameResultScreen').style.display === 'flex' || (WordGame.state && WordGame.state.index === ${i + 1})`,
            4000, `auto advance after choice Q${i + 1}`);
        if (i === 0) {
            await sleep(300);
            const nextAuto = await cdp.eval(`(() => {
                if (!WordGame.state) return null;
                const q = WordGame.state.questions[WordGame.state.index];
                return { expected: q.entry.audio, src: WordGame._audioEl ? WordGame._audioEl.src : '' };
            })()`);
            check(nextAuto && nextAuto.src.endsWith(nextAuto.expected), 'next question auto-plays its pronunciation');
        }
    }
    await sleep(300);
    check(await cdp.eval(`document.getElementById('wordGameResultScreen').style.display === 'flex'`), 'result screen visible after auto-advance');
    const result = await cdp.eval(`({
        rate: document.getElementById('wordResultRate').textContent,
        correct: document.getElementById('wordResultCorrect').textContent,
        total: document.getElementById('wordResultTotal').textContent,
        reviewItems: document.querySelectorAll('#wordResultDetails .word-review-item').length
    })`);
    check(result.correct === '10' && result.rate === '100%', 'choice round scored 10/10: ' + JSON.stringify(result));
    check(result.reviewItems === 10, 'review list has 10 items');
    check(await cdp.eval(`document.getElementById('wordGameResultScreen').classList.contains('is-perfect')`), 'perfect round marks result screen');
    await sleep(900);
    const confetti = await cdp.eval(`(() => {
        const canvas = document.querySelector('.confetti-canvas');
        const stats = typeof Confetti !== 'undefined' ? Confetti.stats() : null;
        return {
            hasCanvas: !!canvas,
            visible: !!canvas && canvas.style.display !== 'none',
            active: typeof Confetti !== 'undefined' ? Confetti.active() : false,
            count: stats ? stats.count : 0
        };
    })()`);
    check(confetti.hasCanvas && confetti.visible && confetti.active, 'perfect round fires confetti cannons');
    check(confetti.count > 100, 'confetti emits a large burst: ' + confetti.count);
    await cdp.screenshot('18-perfect-confetti.png');
    // 等礼花播放完，避免影响后续局
    await waitFor(cdp, `typeof Confetti === 'undefined' || !Confetti.active()`, 9000, 'confetti finishes');
    await cdp.screenshot('03-result-choice.png');

    // ---------- 3. wrong answer pauses (no auto-advance) ----------
    await cdp.eval(`backToWordSetup()`);
    await sleep(250);
    await cdp.eval(`(() => {
        const g = [...document.querySelectorAll('#wordGradeOptions .word-chip')].find(b => b.dataset.grade === '3');
        g.click();
    })()`);
    await sleep(120);
    await cdp.eval(`startWordGame()`);
    await sleep(350);
    const wrongQ = await cdp.eval(`(() => {
        const st = WordGame.state;
        const q = st.questions[st.index];
        const wrongZh = q.options.find(zh => zh !== q.entry.zh);
        return { en: q.entry.en, zh: q.entry.zh, wrongZh, index: st.index };
    })()`);
    await cdp.eval(`(() => {
        const st = WordGame.state;
        const q = st.questions[st.index];
        const wrongZh = q.options.find(zh => zh !== q.entry.zh);
        [...document.querySelectorAll('#wordOptions .word-option')].find(b => b.dataset.zh === wrongZh).click();
    })()`);
    await sleep(150);
    check(await cdp.eval(`document.getElementById('wordFeedback').className.includes('bad')`), 'wrong answer feedback style');
    check(await cdp.eval(`document.getElementById('wordAnswerActions').style.display !== 'none'`), 'wrong answer shows manual next button');
    await sleep(1400);
    check(await cdp.eval(`WordGame.state && WordGame.state.index === ${wrongQ.index}`), 'wrong answer does NOT auto-advance');
    await cdp.screenshot('03b-choice-wrong.png');
    await cdp.eval(`nextWordQuestion()`);
    await sleep(250);
    check(await cdp.eval(`WordGame.state && WordGame.state.index === ${wrongQ.index + 1}`), 'manual next works after wrong answer');
    await cdp.eval(`quitWordGame()`);
    await sleep(250);
    await cdp.eval(`backToGamesCollection()`);
    await sleep(200);

    // ---------- 4. completion mode: inline letter slots ----------
    await cdp.eval(`selectGame('word-game')`);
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
        const m = [...document.querySelectorAll('#wordModeOptions .word-mode-card')].find(b => b.dataset.mode === 'completion');
        m.click();
    })()`);
    await sleep(200);
    check(await cdp.eval(`getComputedStyle(document.getElementById('wordDifficultyBlock')).display === 'flex'`), 'difficulty shown for completion mode');
    check(await cdp.eval(`document.querySelectorAll('#wordDifficultyOptions .word-chip').length === 2`), 'completion has 30%/60% two difficulty chips');
    await cdp.eval(`(() => {
        const d = [...document.querySelectorAll('#wordDifficultyOptions .word-chip')].find(b => b.dataset.diff === 'low');
        d.click();
    })()`);
    await sleep(150);
    await cdp.screenshot('04-setup-completion.png');
    await cdp.eval(`startWordGame()`);
    await sleep(400);
    check(await cdp.eval(`document.getElementById('wordCompletionArea').style.display === 'block'`), 'completion area visible');
    check(await cdp.eval(`document.getElementById('wordDictationArea').style.display === 'none'`), 'dictation area hidden');
    check(await cdp.eval(`document.querySelectorAll('#wordOptions .word-option').length === 0`), 'no choice options in completion mode');

    const firstCompletion = await cdp.eval(`(() => {
        const q = WordGame.state.questions[WordGame.state.index];
        const inputs = [...document.querySelectorAll('#wordLetterRow .word-letter-input')];
        const visibles = [...document.querySelectorAll('#wordLetterRow .word-letter-visible')].map(e => e.textContent);
        return {
            en: q.entry.en,
            mask: q.maskInfo.mask,
            inputCount: inputs.length,
            visibleText: visibles.join(''),
            blankCount: (q.maskInfo.mask.match(/_/g) || []).length
        };
    })()`);
    check(firstCompletion.inputCount === firstCompletion.blankCount,
        'one inline input per blank: ' + JSON.stringify(firstCompletion));
    check(firstCompletion.visibleText === firstCompletion.mask.replace(/_/g, ''),
        'visible letters rendered from mask: ' + firstCompletion.visibleText);
    await cdp.screenshot('05-completion-question.png');

    // 故意填错：每个空都填 z（若书上该位是 z 则填 y，保证错误）
    await cdp.eval(`(() => {
        const q = WordGame.state.questions[WordGame.state.index];
        const inputs = [...document.querySelectorAll('#wordLetterRow .word-letter-input')];
        let k = 0;
        for (let i = 0; i < q.entry.en.length; i++) {
            if (q.maskInfo.mask[i] === '_') {
                const wrong = q.entry.en[i].toLowerCase() === 'z' ? 'y' : 'z';
                inputs[k].value = wrong;
                inputs[k].dispatchEvent(new Event('input', { bubbles: true }));
                k++;
            }
        }
    })()`);
    // 填满后应自动判题（无需点确认按钮）
    await waitFor(cdp, `document.getElementById('wordFeedback').classList.contains('bad')`, 3000, 'completion auto submit after filling all blanks');
    check(true, 'completion auto-judges after all blanks filled (no confirm button)');
    check(await cdp.eval(`document.getElementById('wordFeedback').className.includes('bad')`), 'completion wrong answer feedback');
    check(await cdp.eval(`document.getElementById('wordFeedback').textContent.includes('正确拼写')`), 'completion wrong answer shows correct spelling');
    check(await cdp.eval(`document.getElementById('wordAnswerActions').style.display !== 'none'`), 'completion wrong answer shows next button');
    check(await cdp.eval(`document.querySelectorAll('#wordLetterRow .word-letter-input.is-wrong').length >= 1`), 'wrong letter slots highlighted');
    await cdp.screenshot('06-completion-wrong.png');
    await cdp.eval(`nextWordQuestion()`);
    await sleep(300);

    // 其余 9 题填对字母，应自动判题并自动跳题
    for (let i = 1; i < 10; i++) {
        await cdp.eval(`(() => {
            const q = WordGame.state.questions[WordGame.state.index];
            const inputs = [...document.querySelectorAll('#wordLetterRow .word-letter-input')];
            let k = 0;
            for (let idx = 0; idx < q.entry.en.length; idx++) {
                if (q.maskInfo.mask[idx] === '_') {
                    inputs[k].value = q.entry.en[idx];
                    inputs[k].dispatchEvent(new Event('input', { bubbles: true }));
                    k++;
                }
            }
        })()`);
        // 等自动判题 + 自动跳题
        await waitFor(cdp, `document.getElementById('wordGameResultScreen').style.display === 'flex' || (WordGame.state && WordGame.state.index === ${i + 1})`,
            5000, `completion auto advance Q${i + 1}`);
        await sleep(120);
    }
    await sleep(300);
    const completionResult = await cdp.eval(`({
        correct: document.getElementById('wordResultCorrect').textContent,
        total: document.getElementById('wordResultTotal').textContent,
        reviewItems: document.querySelectorAll('#wordResultDetails .word-review-item').length,
        maskShown: document.querySelectorAll('#wordResultDetails .word-review-mask').length
    })`);
    check(completionResult.correct === '9' && completionResult.total === '10', 'completion round scored 9/10: ' + JSON.stringify(completionResult));
    check(completionResult.reviewItems === 10 && completionResult.maskShown > 0, 'completion review shows masks');
    await sleep(600);
    check(await cdp.eval(`typeof Confetti === 'undefined' || !Confetti.active()`), 'non-perfect round does not fire confetti');
    check(await cdp.eval(`!document.getElementById('wordGameResultScreen').classList.contains('is-perfect')`), 'non-perfect round has no is-perfect class');
    await cdp.screenshot('07-result-completion.png');

    // ---------- 5. dictation mode: no blank hints, whole-word input ----------
    await cdp.eval(`backToWordSetup()`);
    await sleep(250);
    await cdp.eval(`(() => {
        const m = [...document.querySelectorAll('#wordModeOptions .word-mode-card')].find(b => b.dataset.mode === 'dictation');
        m.click();
    })()`);
    await sleep(200);
    check(await cdp.eval(`document.getElementById('wordDifficultyBlock').style.display === 'none'`), 'no difficulty picker in dictation mode');
    await cdp.screenshot('08-setup-dictation.png');
    await cdp.eval(`startWordGame()`);
    await sleep(400);
    check(await cdp.eval(`document.getElementById('wordDictationArea').style.display === 'block'`), 'dictation area visible');
    check(await cdp.eval(`document.getElementById('wordCompletionArea').style.display === 'none'`), 'completion area hidden in dictation');
    check(await cdp.eval(`document.querySelectorAll('#wordLetterRow .word-letter-input').length === 0`), 'dictation shows no blank placeholders');
    const firstDict = await cdp.eval(`(() => {
        const q = WordGame.state.questions[WordGame.state.index];
        return {
            en: q.entry.en,
            meta: document.getElementById('wordDictationMeta').textContent,
            inputMax: document.getElementById('wordDictationInput').getAttribute('maxlength')
        };
    })()`);
    check(new RegExp('共 ' + firstDict.en.length + ' 个字母').test(firstDict.meta), 'dictation meta shows letter count: ' + firstDict.meta);
    check(firstDict.inputMax === '60', 'dictation input maxlength set');
    await cdp.screenshot('09-dictation-question.png');

    // 第一题故意写错
    await cdp.eval(`(() => {
        const input = document.getElementById('wordDictationInput');
        input.value = 'zzzz';
        document.getElementById('wordDictationSubmitBtn').click();
    })()`);
    await sleep(250);
    check(await cdp.eval(`document.getElementById('wordFeedback').className.includes('bad')`), 'dictation wrong answer feedback');
    check(await cdp.eval(`document.getElementById('wordAnswerActions').style.display !== 'none'`), 'dictation wrong answer shows next button');
    await cdp.eval(`nextWordQuestion()`);
    await sleep(300);
    // 其余 9 题写对，自动跳题
    for (let i = 1; i < 10; i++) {
        await cdp.eval(`(() => {
            const en = WordGame.state.questions[WordGame.state.index].entry.en;
            const input = document.getElementById('wordDictationInput');
            input.value = en;
            document.getElementById('wordDictationSubmitBtn').click();
        })()`);
        await waitFor(cdp, `document.getElementById('wordGameResultScreen').style.display === 'flex' || (WordGame.state && WordGame.state.index === ${i + 1})`,
            5000, `dictation auto advance Q${i + 1}`);
        await sleep(120);
    }
    await sleep(300);
    const dictResult = await cdp.eval(`({
        correct: document.getElementById('wordResultCorrect').textContent,
        total: document.getElementById('wordResultTotal').textContent
    })`);
    check(dictResult.correct === '9' && dictResult.total === '10', 'dictation round scored 9/10: ' + JSON.stringify(dictResult));

    // ---------- 6. settings persistence & restart ----------
    await cdp.eval(`backToWordSetup()`);
    await sleep(250);
    const restored = await cdp.eval(`(() => ({
        grade: document.querySelector('#wordGradeOptions .word-chip.active')?.textContent,
        sem: document.querySelector('#wordSemesterOptions .word-chip.active')?.textContent,
        mode: document.querySelector('#wordModeOptions .word-mode-card.active')?.dataset.mode
    }))()`);
    check(restored.grade === '六年级' && restored.sem === '下册' && restored.mode === 'dictation',
        'settings restored on re-entry: ' + JSON.stringify(restored));
    await cdp.eval(`startWordGame()`);
    await sleep(400);
    const dictIndexBefore = await cdp.eval(`WordGame.state.index`);
    await cdp.eval(`(() => {
        const en = WordGame.state.questions[WordGame.state.index].entry.en;
        const input = document.getElementById('wordDictationInput');
        input.value = en;
        document.getElementById('wordDictationSubmitBtn').click();
    })()`);
    await sleep(200);
    await cdp.eval(`quitWordGame()`);
    await sleep(250);
    check(await cdp.eval(`document.getElementById('wordResultTitle').textContent.includes('提前结束')`), 'early quit shows 提前结束 title');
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
    void dictIndexBefore;

    // ---------- 7. appendix scope (choice) ----------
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
    await sleep(120);
    await cdp.eval(`(() => {
        const scope = [...document.querySelectorAll('#wordUnitOptions .word-chip')].find(b => b.dataset.scope === 'proper');
        scope.click();
    })()`);
    await sleep(180);
    const appendixSummary = await cdp.eval(`document.getElementById('wordSetupSummary').textContent`);
    check(/6 个词条/.test(appendixSummary), 'appendix choice scope summary: ' + appendixSummary);
    await cdp.eval(`startWordGame()`);
    await sleep(350);
    const scopeText = await cdp.eval(`document.getElementById('wordGameScope').textContent`);
    check(/附录·专有名词/.test(scopeText), 'answer header shows appendix prefix: ' + scopeText);
    check(await cdp.eval(`Number(document.getElementById('wordQTotal').textContent) === 6`), 'small appendix scope gives 6 questions');
    await cdp.eval(`quitWordGame()`);
    await sleep(250);

    // ---------- 7b. grade 7 term 2 selectable and playable ----------
    await cdp.eval(`backToWordSetup()`);
    await sleep(250);
    await cdp.eval(`(() => {
        const g = [...document.querySelectorAll('#wordGradeOptions .word-chip')].find(b => b.dataset.grade === '7');
        g.click();
    })()`);
    await sleep(120);
    await cdp.eval(`(() => {
        const s = [...document.querySelectorAll('#wordSemesterOptions .word-chip')].find(b => b.dataset.sem === '下');
        s.click();
    })()`);
    await sleep(150);
    await cdp.eval(`(() => {
        const scope = [...document.querySelectorAll('#wordUnitOptions .word-chip')].find(b => b.dataset.scope === 'all');
        scope.click();
    })()`);
    await sleep(150);
    const setup7 = await cdp.eval(`(() => ({
        book: WordGame.currentBook().id,
        unitChips: document.querySelectorAll('#wordUnitOptions .word-chip').length,
        allText: (document.querySelector('#wordUnitOptions [data-scope="all"]') || {}).textContent || '',
        summary: document.getElementById('wordSetupSummary').textContent
    }))()`);
    check(setup7.book === '7b' && setup7.unitChips === 9 && /299/.test(setup7.allText), 'grade 7 term 2 selectable in setup: ' + JSON.stringify(setup7));
    await cdp.eval(`startWordGame()`);
    await sleep(400);
    const grade7Round = await cdp.eval(`(() => ({
        total: Number(document.getElementById('wordQTotal').textContent),
        scope: document.getElementById('wordGameScope').textContent,
        all7b: WordGame.state.questions.every(q => q.entry.bookId === '7b')
    }))()`);
    check(grade7Round.total === 10 && grade7Round.all7b, '7b round draws 10 questions from 7b: ' + JSON.stringify(grade7Round));
    check(/七年级下册/.test(grade7Round.scope), '7b round header shows 七年级下册: ' + grade7Round.scope);
    await cdp.eval(`quitWordGame()`);
    await sleep(250);
    await cdp.eval(`backToGamesCollection()`);
    await sleep(200);

    // ---------- 8. mobile layout ----------
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
    await cdp.eval(`selectGame('word-game')`);
    await sleep(300);
    await cdp.screenshot('10-mobile-setup.png');
    // 移动端展示「单词补全」的就地填空布局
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
        const m = [...document.querySelectorAll('#wordModeOptions .word-mode-card')].find(b => b.dataset.mode === 'completion');
        m.click();
    })()`);
    await sleep(150);
    await cdp.eval(`startWordGame()`);
    await sleep(400);
    check(await cdp.eval(`document.getElementById('wordCompletionArea').style.display === 'block'`), 'mobile completion layout rendered');
    await cdp.screenshot('11-mobile-completion.png');
    const overflow = await cdp.eval(`(() => {
        const c = document.querySelector('.game-container');
        return { scrollWidth: c.scrollWidth, clientWidth: c.clientWidth };
    })()`);
    check(overflow.scrollWidth <= overflow.clientWidth + 1, 'no horizontal overflow on mobile: ' + JSON.stringify(overflow));

    // 移动端单词表
    await cdp.eval(`openWordList()`);
    await sleep(350);
    check(await cdp.eval(`document.getElementById('wordListViewScreen').style.display === 'flex'`), 'mobile word list renders');
    check(await cdp.eval(`document.querySelectorAll('#wordListBody .word-list-row').length > 0`), 'mobile word list has entries');
    const listOverflow = await cdp.eval(`(() => {
        const c = document.querySelector('.game-container');
        return { scrollWidth: c.scrollWidth, clientWidth: c.clientWidth };
    })()`);
    check(listOverflow.scrollWidth <= listOverflow.clientWidth + 1, 'word list no horizontal overflow on mobile: ' + JSON.stringify(listOverflow));
    await cdp.screenshot('17-mobile-word-list.png');
    await cdp.eval(`backToWordSetup()`);
    await sleep(200);

    // ---------- 9. console errors ----------
    const pageErrors = cdp.exceptions.concat(cdp.consoleLogs.filter(l => /error/i.test(l)));
    const relevantErrors = pageErrors.filter(e => !/three|orbit|cdn|net::|Failed to load/i.test(e));
    check(relevantErrors.length === 0, 'no JS errors in console: ' + JSON.stringify(relevantErrors.slice(0, 5)));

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
