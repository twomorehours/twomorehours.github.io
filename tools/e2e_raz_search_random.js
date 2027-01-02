// End-to-end test for the two new RAZ book-list tools: fuzzy search + random pick with animation.
// Usage: node tools/e2e_raz_search_random.js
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
        await sleep(80);
    }
    throw new Error('waitFor timeout: ' + label);
}

// Set the search box value the way a user typing would: native setter + input event.
function setQuery(cdp, q) {
    return cdp.eval(`(() => {
        const i = document.getElementById('razSearchInput');
        const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
        set.call(i, ${JSON.stringify(q)});
        i.dispatchEvent(new Event('input', { bubbles: true }));
        return i.value;
    })()`);
}

const VISIBLE = `document.querySelectorAll('#razApp .raz-book-card:not([hidden])')`;
const VISIBLE_IDS = `[...document.querySelectorAll('#razApp .raz-book-card:not([hidden])')].map(c => c.getAttribute('data-book'))`;
const PICKED = `document.querySelector('#razApp .raz-book-card.is-picked')`;
const ROLLING_DONE = `!RazReading.state.rolling && !!document.querySelector('#razApp .raz-book-card.is-picked')`;
const IN_VIEW = `(() => { const c = document.querySelector('#razApp .raz-book-card.is-picked'); if (!c) return false; const r = c.getBoundingClientRect(); return r.top >= 0 && r.bottom <= window.innerHeight; })()`;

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

    // ---------- 1. open RAZ → C level (102 books) ----------
    await cdp.eval(`selectGame('raz-reading')`);
    await waitFor(cdp, `document.querySelectorAll('#razApp [data-raz=level]').length === 11`, 15000, 'RAZ index load');
    await cdp.eval(`[...document.querySelectorAll('#razApp [data-raz=level]')].find(el => el.getAttribute('data-level') === 'C').click()`);
    await waitFor(cdp, `document.querySelectorAll('#razApp .raz-book-card').length === 102`, 15000, 'C level lazy load');
    check(await cdp.eval(`document.querySelector('#razApp h1').textContent.includes('C 级书单')`), 'C 级书单 heading');
    check(await cdp.eval(`${VISIBLE}.length === 102`), '102 C books visible initially');
    check(await cdp.eval(`!!document.getElementById('razSearchInput')`), 'search input exists');
    check(await cdp.eval(`!!document.getElementById('razRandomBtn')`), 'random button exists');
    check(await cdp.eval(`document.getElementById('razSearchEmpty').hidden === true`), 'empty state hidden initially');
    check(await cdp.eval(`document.getElementById('razSearchClear').hidden === true`), 'clear button hidden initially');
    check(await cdp.eval(`document.getElementById('razRandomStatus').hidden === true`), 'random status hidden initially');

    // ---------- 2. fuzzy search ----------
    await setQuery(cdp, 'zoo');
    await sleep(120);
    check(await cdp.eval(`${VISIBLE}.length === 1`), 'search zoo -> 1 book');
    check(await cdp.eval(`${VISIBLE_IDS}[0] === 'C01'`), 'search zoo -> C01 What Is at the Zoo?');
    check(await cdp.eval(`document.getElementById('razSearchInput').value === 'zoo'`), 'input keeps the query');
    check(await cdp.eval(`document.getElementById('razListSub').textContent.includes('找到 1 本')`), 'list subtitle shows 找到 1 本');
    check(await cdp.eval(`document.getElementById('razSearchClear').hidden === false`), 'clear button shown while searching');
    check(await cdp.eval(`document.getElementById('razSearchEmpty').hidden === true`), 'empty state stays hidden on a hit');

    await setQuery(cdp, '树');
    await sleep(120);
    check(await cdp.eval(`${VISIBLE}.length === 2`), 'search 树 -> 2 books');
    check(await cdp.eval(`JSON.stringify(${VISIBLE_IDS}.sort()) === JSON.stringify(['C05','C102'])`), 'search 树 -> C05 + C102');

    await setQuery(cdp, 'treehouse');
    await sleep(120);
    check(await cdp.eval(`${VISIBLE}.length === 2`), 'fuzzy search treehouse (space-insensitive) -> C89 + C102');
    check(await cdp.eval(`JSON.stringify(${VISIBLE_IDS}.sort()) === JSON.stringify(['C102','C89'])`), 'treehouse -> C89 + C102');

    await setQuery(cdp, 'tree');
    await sleep(120);
    check(await cdp.eval(`${VISIBLE}.length === 3`), 'search tree -> 3 books');
    check(await cdp.eval(`JSON.stringify(${VISIBLE_IDS}.sort()) === JSON.stringify(['C05','C102','C89'])`), 'search tree -> C05, C89, C102');
    await cdp.screenshot('99-raz-c-search.png');

    await setQuery(cdp, '动物园');
    await sleep(120);
    check(await cdp.eval(`${VISIBLE}.length === 1 && ${VISIBLE_IDS}[0] === 'C01'`), 'search 动物园 (Chinese title) -> C01');

    await setQuery(cdp, 'zzzz');
    await sleep(120);
    check(await cdp.eval(`${VISIBLE}.length === 0`), 'search zzzz -> 0 books');
    check(await cdp.eval(`document.getElementById('razSearchEmpty').hidden === false`), 'empty state shown when nothing matches');
    check(await cdp.eval(`document.getElementById('razSearchEmptyText').textContent.includes('zzzz')`), 'empty text mentions the query');
    check(await cdp.eval(`document.getElementById('razListSub').textContent.includes('找到 0 本')`), 'subtitle shows 找到 0 本');

    // clear via the ✕ button
    await cdp.eval(`document.getElementById('razSearchClear').click()`);
    await sleep(120);
    check(await cdp.eval(`${VISIBLE}.length === 102`), 'clear search restores all 102 books');
    check(await cdp.eval(`document.getElementById('razSearchInput').value === ''`), 'clear resets the input value');
    check(await cdp.eval(`document.getElementById('razSearchEmpty').hidden === true`), 'empty state hidden after clear');
    check(await cdp.eval(`document.getElementById('razListSub').textContent === document.getElementById('razListSub').getAttribute('data-default')`), 'subtitle restored after clear');

    // real typed input: focus + Input.insertText
    await cdp.eval(`document.getElementById('razSearchInput').focus()`);
    await cdp.send('Input.insertText', { text: 'frog' });
    await sleep(150);
    check(await cdp.eval(`document.getElementById('razSearchInput').value === 'frog'`), 'typing into the input works');
    check(await cdp.eval(`${VISIBLE}.length === 1 && ${VISIBLE_IDS}[0] === 'C06'`), 'typed frog -> C06');
    await setQuery(cdp, '');
    await sleep(100);

    // ---------- 3. random pick: floating draw overlay; the book list must not scroll ----------
    await cdp.eval(`(() => { document.querySelector('.game-container').scrollTop = 350; return true; })()`);
    await sleep(80);
    const scrollBefore = await cdp.eval(`Math.round(document.querySelector('.game-container').scrollTop)`);
    await cdp.eval(`document.getElementById('razRandomBtn').click()`);
    const during = await cdp.eval(`({
        rolling: RazReading.state.rolling,
        disabled: document.getElementById('razRandomBtn').disabled,
        btnText: document.getElementById('razRandomBtn').textContent,
        overlayHidden: document.getElementById('razRollOverlay').hidden,
        slotRolling: document.getElementById('razRollSlot').classList.contains('is-rolling'),
        actionsHidden: document.getElementById('razRollActions').hidden,
        rollId: document.getElementById('razRollId').textContent,
        rollTitle: document.getElementById('razRollTitle').textContent,
        rollingCards: document.querySelectorAll('#razApp .raz-book-card.is-rolling').length,
        pickedCards: document.querySelectorAll('#razApp .raz-book-card.is-picked').length,
        statusHidden: document.getElementById('razRandomStatus').hidden,
        statusText: document.getElementById('razRandomStatus').textContent
    })`);
    check(during.rolling === true, 'rolling state begins immediately after click');
    check(during.disabled === true, 'random button disabled while rolling');
    check(during.btnText.includes('正在挑选'), 'random button text shows 正在挑选');
    check(during.overlayHidden === false, 'random draw opens a fixed overlay');
    check(during.slotRolling === true, 'overlay slot rolls candidates');
    check(during.actionsHidden === true, 'overlay actions hidden during the roll');
    check(during.rollId.length > 0 && during.rollTitle.length > 0, 'overlay slot shows a candidate book');
    check(during.rollingCards === 0 && during.pickedCards === 0, 'no book card is highlighted while the overlay rolls');
    check(during.statusHidden === false && during.statusText.includes('正在挑选'), 'status line shows 正在挑选 during the roll');
    await cdp.screenshot('100-raz-random-rolling.png');

    // clicking a card while rolling must be ignored (no navigation into a reader)
    await cdp.eval(`(() => { const c = document.querySelector('#razApp .raz-book-card'); if (c) c.click(); return true; })()`);
    await sleep(60);
    check(await cdp.eval(`!RazReading.state.bookId`), 'clicking a card while rolling does not open the reader');

    // the book list must not scroll at all while the overlay rolls; the overlay itself must be in view
    const rollSamples = [];
    const rollStart = Date.now();
    while (Date.now() - rollStart < 8000) {
        const s = await cdp.eval(`(() => {
            const o = document.getElementById('razRollOverlay');
            if (!o || o.hidden) return null;
            const p = document.querySelector('.raz-roll-panel').getBoundingClientRect();
            return { scrollTop: Math.round(document.querySelector('.game-container').scrollTop),
                     inView: p.top >= 0 && p.bottom <= window.innerHeight,
                     title: document.getElementById('razRollTitle').textContent };
        })()`);
        if (s) rollSamples.push(s);
        if (await cdp.eval(ROLLING_DONE)) break;
        await sleep(40);
    }
    check(rollSamples.length >= 3, 'sampled draw frames during the roll: ' + rollSamples.length);
    check(rollSamples.every(s => s.scrollTop === scrollBefore), `book list does not scroll during the roll (scrollTop stays ${scrollBefore})`);
    check(rollSamples.every(s => s.inView), 'the draw overlay stays in view while rolling');
    check(new Set(rollSamples.map(s => s.title)).size >= 3, 'overlay title changes while rolling');

    await waitFor(cdp, ROLLING_DONE, 12000, 'random pick finishes');
    await sleep(350); // let the border-color/box-shadow transition settle before reading styles
    const picked1 = await cdp.eval(`(() => {
        const c = document.querySelector('#razApp .raz-book-card.is-picked');
        return {
            id: c.getAttribute('data-book'),
            state: RazReading.state.pickedId,
            border: getComputedStyle(c).borderTopColor,
            badgeDisplay: getComputedStyle(c.querySelector('.raz-pick-badge')).display,
            rollingLeft: document.querySelectorAll('#razApp .raz-book-card.is-rolling').length,
            btnText: document.getElementById('razRandomBtn').textContent,
            btnDisabled: document.getElementById('razRandomBtn').disabled,
            overlayHidden: document.getElementById('razRollOverlay').hidden,
            actionsHidden: document.getElementById('razRollActions').hidden,
            tip: document.getElementById('razRollTip').textContent,
            rollId: document.getElementById('razRollId').textContent,
            rollTitle: document.getElementById('razRollTitle').textContent,
            focusId: document.activeElement ? document.activeElement.id : '',
            statusText: document.getElementById('razRandomStatus').textContent,
            statusHidden: document.getElementById('razRandomStatus').hidden,
            scrollTop: Math.round(document.querySelector('.game-container').scrollTop)
        };
    })()`);
    check(picked1.id === picked1.state, 'picked book id matches state.pickedId');
    check(picked1.rollId === picked1.id, 'overlay result shows the picked book id');
    check(picked1.rollingLeft === 0, 'is-rolling removed when the pick settles');
    check(picked1.btnText.includes('再抽一本') && picked1.btnDisabled === false, 'random button becomes 再抽一本 and re-enables');
    check(picked1.badgeDisplay !== 'none', 'picked card shows the 🎯 随机选中 badge');
    check(picked1.border === 'rgb(246, 161, 60)', 'picked card gets the orange highlight border: ' + picked1.border);
    check(picked1.overlayHidden === false && picked1.actionsHidden === false, 'overlay stays open with action buttons after the pick');
    check(picked1.tip.includes('就选这本'), 'overlay announces the pick: ' + picked1.tip);
    check(picked1.focusId === 'razRollStart', 'focus moves to 开始阅读 in the overlay');
    check(picked1.statusText.includes(picked1.id) && picked1.statusText.includes('就选这本'), 'status line names the picked book: ' + picked1.statusText);
    check(picked1.statusHidden === false, 'status line visible after the pick');
    check(picked1.scrollTop === scrollBefore, 'book list still has not scrolled after the pick settles');
    await cdp.screenshot('101-raz-random-picked.png');
    check(await cdp.eval(`${VISIBLE}.length === 102`), 'all 102 cards remain visible after random pick');

    // 开始阅读 → directly enters the reader, no scroll-back to the list
    await cdp.eval(`document.getElementById('razRollStart').click()`);
    await sleep(300);
    check(await cdp.eval(`RazReading.state.bookId === ${JSON.stringify(picked1.id)}`), 'clicking 开始阅读 opens the picked book');
    check(await cdp.eval(`!document.getElementById('razRollOverlay') || document.getElementById('razRollOverlay').hidden === true`), 'overlay closes when reading starts');
    check(await cdp.eval(`document.querySelector('#razApp .raz-book-title').textContent === ${JSON.stringify(picked1.rollTitle)}`), 'reader shows the picked book title');
    await cdp.eval(`document.querySelector('#razApp [data-raz=books]').click()`);
    await sleep(300);
    check(await cdp.eval(`!!document.querySelector('#razApp .raz-book-card.is-picked')`), 'picked highlight persists after returning to the list');
    check(await cdp.eval(`document.querySelector('#razApp .raz-book-card.is-picked').getAttribute('data-book') === ${JSON.stringify(picked1.id)}`), 'same card stays selected after returning');
    check(await cdp.eval(`document.getElementById('razRandomStatus').textContent.includes(${JSON.stringify(picked1.id)})`), 'status line still names the picked book after returning');
    check(await cdp.eval(`RazReading.state.query === ''`), 'returning from reader keeps the (empty) query');

    // ---------- 4. random pick within search results ----------
    await setQuery(cdp, 'tree');
    await sleep(150);
    check(await cdp.eval(`${VISIBLE}.length === 3`), '3 filtered cards before filtered random');
    await cdp.eval(`document.getElementById('razRandomBtn').click()`);
    await waitFor(cdp, ROLLING_DONE, 12000, 'filtered random pick finishes');
    const picked2 = await cdp.eval(`(() => {
        const c = document.querySelector('#razApp .raz-book-card.is-picked');
        return { id: c.getAttribute('data-book'), hidden: c.hidden, visibleCount: document.querySelectorAll('#razApp .raz-book-card:not([hidden])').length,
                 isMatch: RazReading.bookMatches(RazReading.level().books.find(b => b.id === c.getAttribute('data-book')), 'tree'),
                 state: RazReading.state.pickedId, query: RazReading.state.query,
                 inputValue: document.getElementById('razSearchInput').value };
    })()`);
    check(['C05', 'C89', 'C102'].includes(picked2.id), 'filtered random picked a search hit: ' + picked2.id);
    check(picked2.hidden === false, 'filtered random picked a visible card');
    check(picked2.isMatch === true, 'picked book matches the active query');
    check(picked2.visibleCount === 3, 'search filter stays in effect after random pick');
    check(picked2.state === picked2.id, 'state.pickedId is the filtered pick');
    check(picked2.query === 'tree' && picked2.inputValue === 'tree', 'search query survives the random pick');
    await sleep(800);
    await cdp.screenshot('102-raz-search-random-picked.png');

    // Esc closes the overlay; only then does the list scroll to reveal the picked card
    await cdp.eval(`document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))`);
    await sleep(350);
    check(await cdp.eval(`document.getElementById('razRollOverlay').hidden === true`), 'Escape closes the draw overlay');
    await waitFor(cdp, IN_VIEW, 4000, 'picked card is in view after closing the overlay');
    check(await cdp.eval(`!!document.querySelector('#razApp .raz-book-card.is-picked')`), 'picked card stays highlighted after closing the overlay');

    // next draw must avoid the same book while other candidates remain
    await cdp.eval(`document.getElementById('razRandomBtn').click()`);
    await waitFor(cdp, ROLLING_DONE, 12000, 'second filtered random pick finishes');
    const picked3 = await cdp.eval(`document.querySelector('#razApp .raz-book-card.is-picked').getAttribute('data-book')`);
    check(['C05', 'C89', 'C102'].includes(picked3) && picked3 !== picked2.id, 'next draw avoids the previous pick: ' + picked3);
    check(await cdp.eval(`${VISIBLE}.length === 3`), 'filter still shows 3 after the second draw');

    // backdrop click closes the overlay too
    await cdp.eval(`document.getElementById('razRollOverlay').click()`);
    await sleep(350);
    check(await cdp.eval(`document.getElementById('razRollOverlay').hidden === true`), 'clicking the overlay backdrop closes it');
    await sleep(500);

    // clearing the search keeps the picked highlight + all books return
    await cdp.eval(`document.getElementById('razSearchClear').click()`);
    await sleep(150);
    check(await cdp.eval(`${VISIBLE}.length === 102`), 'clear after filtered pick restores 102 books');
    check(await cdp.eval(`!!document.querySelector('#razApp .raz-book-card.is-picked')`), 'picked highlight survives clearing the search');

    // ---------- 5. level switch resets search + picked ----------
    await cdp.eval(`document.querySelector('#razApp [data-raz=levels]').click()`);
    await sleep(250);
    await cdp.eval(`[...document.querySelectorAll('#razApp [data-raz=level]')].find(el => el.getAttribute('data-level') === 'B').click()`);
    await sleep(250);
    check(await cdp.eval(`${VISIBLE}.length === 99`), 'B level shows 99 books');
    check(await cdp.eval(`!document.querySelector('#razApp .raz-book-card.is-picked')`), 'level switch clears the picked card');
    check(await cdp.eval(`document.getElementById('razSearchInput').value === ''`), 'level switch clears the search box');
    check(await cdp.eval(`document.getElementById('razRandomBtn').textContent.includes('随机选一本')`), 'level switch resets the random button label');
    check(await cdp.eval(`document.getElementById('razRandomStatus').hidden === true`), 'level switch hides the random status');

    // B-level search: English title match for turtle -> B99
    await setQuery(cdp, 'turtle');
    await sleep(120);
    check(await cdp.eval(`${VISIBLE}.length === 1 && ${VISIBLE_IDS}[0] === 'B99'`), 'B level search turtle -> B99 This Turtle');
    await setQuery(cdp, '');
    await sleep(100);

    // ---------- 6. mobile ----------
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
    await sleep(350);
    const over = await cdp.eval(`(() => { const c = document.querySelector('.game-container'); return { sw: c.scrollWidth, cw: c.clientWidth }; })()`);
    check(over.sw <= over.cw + 1, 'no horizontal overflow on the mobile book list with tools: ' + JSON.stringify(over));
    const mobileCfg = await cdp.eval(`(() => {
        const i = document.getElementById('razSearchInput');
        const r = i.getBoundingClientRect();
        const b = document.getElementById('razRandomBtn').getBoundingClientRect();
        return { inputW: Math.round(r.width), btnW: Math.round(b.width), font: getComputedStyle(i).fontSize, visible: r.width > 100 };
    })()`);
    check(mobileCfg.visible && mobileCfg.inputW >= 180, 'mobile search input is usable width: ' + JSON.stringify(mobileCfg));
    check(mobileCfg.font === '16px', 'mobile search input font-size 16px (no iOS zoom)');
    await setQuery(cdp, 'animal');
    await sleep(150);
    check(await cdp.eval(`${VISIBLE}.length === 7`), 'mobile search animal -> 7 books');
    await sleep(300);
    await cdp.screenshot('103-raz-mobile-search.png');
    await cdp.eval(`document.getElementById('razRandomBtn').click()`);
    await waitFor(cdp, ROLLING_DONE, 12000, 'mobile random pick finishes');
    await sleep(300);
    await cdp.screenshot('104-raz-mobile-random-picked.png');
    const mobileRoll = await cdp.eval(`(() => {
        const p = document.querySelector('.raz-roll-panel').getBoundingClientRect();
        const o = document.getElementById('razRollOverlay');
        return { overlayHidden: o.hidden, panelW: Math.round(p.width), top: Math.round(p.top), bottom: Math.round(p.bottom),
                 vw: window.innerWidth, vh: window.innerHeight,
                 actionsVisible: !document.getElementById('razRollActions').hidden,
                 picked: document.querySelectorAll('#razApp .raz-book-card.is-picked').length };
    })()`);
    check(mobileRoll.overlayHidden === false && mobileRoll.actionsVisible === true, 'mobile draw overlay shows its result + actions');
    check(mobileRoll.panelW <= mobileRoll.vw && mobileRoll.top >= 0 && mobileRoll.bottom <= mobileRoll.vh, 'mobile draw panel fits in the viewport: ' + JSON.stringify(mobileRoll));
    check(mobileRoll.picked === 1, 'mobile pick highlights one random card in the list');
    const over2 = await cdp.eval(`(() => { const c = document.querySelector('.game-container'); return { sw: c.scrollWidth, cw: c.clientWidth }; })()`);
    check(over2.sw <= over2.cw + 1, 'no horizontal overflow after mobile pick: ' + JSON.stringify(over2));
    await cdp.eval(`document.getElementById('razRollOverlay').click()`);
    await sleep(300);
    check(await cdp.eval(`document.getElementById('razRollOverlay').hidden === true`), 'tapping the backdrop closes the mobile draw overlay');
    await setQuery(cdp, '');
    await sleep(100);

    // reset viewport
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });
    await sleep(200);

    // ---------- 7. word game unaffected ----------
    await cdp.eval(`backToGamesCollection()`);
    await sleep(250);
    await cdp.eval(`document.querySelectorAll('.game-card')[0].click()`);
    await sleep(300);
    check(await cdp.eval(`document.getElementById('wordGameStartScreen').style.display === 'flex'`), 'word game still opens from collection');
    check(await cdp.eval(`document.getElementById('razScreen').style.display === 'none'`), 'RAZ is hidden when entering word game');

    // ---------- 8. console ----------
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
    console.log('ALL RAZ SEARCH / RANDOM E2E CHECKS PASSED');
}

main().catch(err => {
    console.error('E2E crashed:', err);
    process.exit(1);
});
