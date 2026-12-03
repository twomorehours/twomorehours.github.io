// 动画词典：常用位置介词 + 常用动作
const WORD_ANIMATION_DATA = {
    prep: [
        { id: 'in', en: 'in', zh: '在……里面' },
        { id: 'on', en: 'on', zh: '在……上面' },
        { id: 'under', en: 'under', zh: '在……下面' },
        { id: 'behind', en: 'behind', zh: '在……后面' },
        { id: 'in-front-of', en: 'in front of', zh: '在……前面' },
        { id: 'next-to', en: 'next to', zh: '在……旁边' },
        { id: 'between', en: 'between', zh: '在……之间' },
        { id: 'over', en: 'over', zh: '在……上方' },
        { id: 'near', en: 'near', zh: '在……附近' }
    ],
    verb: [
        { id: 'push', en: 'push', zh: '推' },
        { id: 'pull', en: 'pull', zh: '拉' },
        { id: 'jump', en: 'jump', zh: '跳' },
        { id: 'run', en: 'run', zh: '跑' },
        { id: 'walk', en: 'walk', zh: '走' },
        { id: 'open', en: 'open', zh: '打开' },
        { id: 'close', en: 'close', zh: '关上' },
        { id: 'eat', en: 'eat', zh: '吃' },
        { id: 'drink', en: 'drink', zh: '喝' },
        { id: 'throw', en: 'throw', zh: '扔' },
        { id: 'catch', en: 'catch', zh: '接住' },
        { id: 'sit', en: 'sit', zh: '坐' },
        { id: 'stand', en: 'stand', zh: '站' },
        { id: 'sleep', en: 'sleep', zh: '睡觉' },
        { id: 'swim', en: 'swim', zh: '游泳' }
    ]
};

// ============================================================
//  场景引擎
//  整个画面是一个 SVG，所有东西共用一个坐标系，所以手能真正搭在箱子、
//  门把、膝盖上。每个动画都是「时间的纯函数」frame(t)：给定时刻 t 设置
//  整个画面。重播 / 循环 / 跳到某一刻，都只是换个 t 重新算一遍。
// ============================================================
const WordAnimScene = (function () {
    const NS = 'http://www.w3.org/2000/svg';
    const TAU = Math.PI * 2;
    const W = 400, H = 260;
    const GROUND = 212;              // 前景地面线
    const BACK_GROUND = 182;        // 箱子后面的地面线（更远，屏幕上更高）
    const HIP_Y = 156;               // 站立时髋关节高度（腿长 28 + 28）
    const U = 24, F = 22;            // 上臂、前臂长度
    const TH = 28, SH = 28;          // 大腿、小腿长度
    const SHOULDER_Y = -48;          // 肩关节相对髋关节的高度
    const DEPTH = 0.3;               // 斜二测投影：每 1 单位深度在屏幕上偏移 (x+0.3, y-0.3)
    const OUTLINE = '#4b3a2f';
    const SKIN = '#ffd7b5', SHIRT = '#667eea', SHIRT_DARK = '#5563c8';
    const PANTS = '#4a539e', PANTS_DARK = '#3e4688', SHOE = '#e04b4b', HAIR = '#6b4423';
    const STROKE_FACE = { stroke: OUTLINE, 'stroke-width': 2.4, fill: 'none', 'stroke-linecap': 'round' };

    // ---------- 数学工具 ----------
    const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
    const lerp = (a, b, u) => a + (b - a) * u;
    const easeInOut = u => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2);
    const easeOut = u => 1 - Math.pow(1 - u, 3);
    const easeIn = u => u * u * u;
    // 以原点旋转（角度制），与 SVG rotate() 的方向一致
    function rot(x, y, deg) {
        const r = deg * Math.PI / 180, c = Math.cos(r), s = Math.sin(r);
        return [x * c - y * s, x * s + y * c];
    }
    // 抛物线：从 (x0,y0) 到 (x1,y1)，中途比直线高出 h
    const fly = (x0, y0, x1, y1, h, u) => [lerp(x0, x1, u), lerp(y0, y1, u) - 4 * h * u * (1 - u)];

    // 标量关键帧插值 keys = [[时间, 值], ...]
    function kf(t, keys, ease = easeInOut) {
        if (t <= keys[0][0]) return keys[0][1];
        for (let i = 1; i < keys.length; i++) {
            if (t <= keys[i][0]) {
                const [t0, v0] = keys[i - 1], [t1, v1] = keys[i];
                return lerp(v0, v1, ease(clamp((t - t0) / (t1 - t0), 0, 1)));
            }
        }
        return keys[keys.length - 1][1];
    }

    const DISCRETE = { face: 1, facing: 1 };
    // 姿态关键帧插值：数值字段插值，表情/朝向这类离散字段取前一个关键帧的值
    function poseAt(t, keys, ease = easeInOut) {
        let i = 1;
        while (i < keys.length && t > keys[i][0]) i++;
        if (i >= keys.length) return { ...keys[keys.length - 1][1] };
        const [t0, p0] = keys[i - 1], [t1, p1] = keys[i];
        const u = ease(clamp((t - t0) / (t1 - t0), 0, 1));
        const out = {};
        for (const k in p0) {
            const a = p0[k], b = p1[k];
            if (Array.isArray(a)) out[k] = a.map((v, j) => lerp(v, b[j], u));
            else if (typeof a === 'number' && !DISCRETE[k]) out[k] = lerp(a, b, u);
            else out[k] = a;
        }
        return out;
    }

    // 双骨 IK：肩到手的方向 → 上臂摆角与前臂弯曲角（角度制，向前/肘部弯为正）
    function ikArm(dx, dy) {
        const d = clamp(Math.hypot(dx, dy), 2, U + F - 0.5);
        const dir = Math.atan2(-dx, dy) * 180 / Math.PI;
        const cosT = clamp((U * U + F * F - d * d) / (2 * U * F), -1, 1);
        const bend = 180 - Math.acos(cosT) * 180 / Math.PI;
        const b = bend * Math.PI / 180;
        const phi = Math.atan2(F * Math.sin(b), U + F * Math.cos(b)) * 180 / Math.PI;
        return [-(dir + phi), bend];
    }

    // 站立姿态（朝右）。角度约定：向前摆为正，肘/膝弯曲为正
    const STAND = (x = 120, facing = 1) => ({
        x, y: HIP_Y, rot: 0, facing, lean: 0, head: 0,
        aF: [10, 8], aB: [-10, 8], lF: [3, 0], lB: [-3, 0], face: 'open'
    });

    // 步态：两腿反相，手臂与同侧腿反向。t 为时间，period 为一个步态周期
    function gait(p, t, period, A, B, armA, armBend, bob) {
        const ph = (((t / period) % 1) + 1) % 1, a = ph * TAU;
        const s = Math.sin(a), c = Math.cos(a);
        p.lF = [A * s, B * Math.max(0, c)];
        p.lB = [-A * s, B * Math.max(0, -c)];
        p.aF = [-armA * s, armBend];
        p.aB = [armA * s, armBend];
        p.y -= bob * Math.abs(c);
    }

    // ---------- DOM 构建 ----------
    const R = {};                     // 元素引用
    const PARTS = {};                 // 可按动画显隐的部件
    let built = false;

    function el(tag, attrs, parent) {
        const n = document.createElementNS(NS, tag);
        if (attrs) for (const k in attrs) {
            if (k === 'text') n.textContent = attrs[k];
            else n.setAttribute(k, attrs[k]);
        }
        if (parent) parent.appendChild(n);
        return n;
    }
    const g = (parent, attrs) => el('g', attrs, parent);
    const set = (n, k, v) => n.setAttribute(k, v);
    const show = (n, on) => n.setAttribute('display', on ? 'inline' : 'none');
    const grad = (id, stops, vertical = true) => {
        const lg = el('linearGradient', { id, x1: 0, y1: 0, x2: vertical ? 0 : 1, y2: vertical ? 1 : 0 }, R.defs);
        stops.forEach((c, i) => el('stop', { offset: i / (stops.length - 1), 'stop-color': c }, lg));
    };
    const wood = { fill: 'url(#gBoxTop)', stroke: OUTLINE, 'stroke-width': 3, 'stroke-linejoin': 'round' };

    function build(svg) {
        svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
        svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');
        R.svg = svg;
        R.defs = el('defs', {}, svg);
        grad('gGround', ['#e9f5dd', '#cfe6c6']);
        grad('gBoxFront', ['#f3d9a8', '#dba96c']);
        grad('gBoxTop', ['#f9e3bb', '#f0d3a2']);
        grad('gBoxInside', ['#8a5a33', '#3d2611']);   // 开口箱子的内壁(上亮)到箱底(下暗)
        grad('gDoor', ['#c98d4f', '#a96a33']);
        const rg = el('radialGradient', { id: 'gBall', cx: '34%', cy: '30%', r: '75%' }, R.defs);
        ['#ff9b9b', '#e04b4b', '#b52f2f'].forEach((c, i) => el('stop', { offset: i / 2, 'stop-color': c }, rg));

        // 绘制顺序（后 → 前）：天空、地面、影子、球在箱后、箱后片、球在箱内、箱前片、
        // 球在桌下、桌前腿、道具(后)、小人、道具(前)、特效
        R.sky = g(svg);
        R.ground = g(svg);
        R.scroll = g(R.ground);
        R.shadows = g(svg);
        R.behind = g(svg);
        R.boxBack = g(svg);
        R.inside = g(svg);
        R.boxFront = g(svg);
        R.under = g(svg);
        R.boxLegs = g(svg);
        R.propsBack = g(svg);
        R.char = g(svg);
        R.propsFront = g(svg);
        R.fx = g(svg);

        buildBackdrop();
        buildBox();
        buildTable();
        buildDoor();
        buildChair();
        buildBed();
        buildWater();
        buildCrate();
        buildChar();
        buildBall();
        buildApple();
        buildCup();
        buildFx();
        built = true;
    }

    function shadow(parent, cx, rx, ry, op = 0.18) {
        return el('ellipse', { cx, cy: GROUND, rx, ry, fill: `rgba(50,70,40,${op})` }, parent);
    }

    // 天空、远山、地面
    function buildBackdrop() {
        el('circle', { cx: 46, cy: 40, r: 27, fill: '#ffe08a', opacity: 0.35 }, R.sky);
        el('circle', { cx: 46, cy: 40, r: 16, fill: '#ffd66b' }, R.sky);
        R.cloudBase = [[150, 36, 1], [318, 60, 0.8], [236, 22, 0.6]];
        R.clouds = R.cloudBase.map(([x, y, s]) => {
            const c = g(R.sky);
            [[0, 0, 14], [17, -7, 18], [36, 0, 13]].forEach(([cx, cy, r]) => el('circle', { cx, cy, r, fill: '#fff', opacity: 0.92 }, c));
            el('rect', { x: -13, y: -2, width: 62, height: 14, rx: 7, fill: '#fff', opacity: 0.92 }, c);
            return { node: c, x, y, s };
        });
        el('path', { d: 'M0 130 Q 75 98 160 130 Z', fill: '#cfe6c0' }, R.sky);
        el('path', { d: 'M110 130 Q 235 86 400 130 Z', fill: '#d9eccd' }, R.sky);
        el('rect', { x: 0, y: 128, width: W, height: H - 128, fill: 'url(#gGround)' }, R.ground);
        el('line', { x1: 0, y1: 128, x2: W, y2: 128, stroke: '#b7d4aa', 'stroke-width': 1.5 }, R.ground);
        // 草丛铺两份（宽 800），跑/走时整体向左滚动，首尾相接
        const pts = [[30, 160], [96, 232], [150, 180], [206, 248], [262, 160], [322, 224], [372, 192], [62, 252], [252, 206], [332, 252], [182, 142], [384, 236]];
        R.scrollMarks = g(R.scroll);
        pts.forEach(([x, y]) => {
            [x, x + W].forEach(px => set(tuft(R.scrollMarks, px, y), 'opacity', 0.9));
        });
    }
    function tuft(parent, x, y) {
        return el('path', { d: `M${x} ${y} l3 -8 l3 8 M${x + 7} ${y} l3 -6 l3 6`, stroke: '#9cc48a', 'stroke-width': 2, fill: 'none', 'stroke-linecap': 'round' }, parent);
    }

    // ---------- 位置介词的参照物 ----------
    const BOX = { x0: 150, y0: 152, w: 100, h: 60, d: 60 };     // 前面左上角 / 宽 / 高 / 深度
    // 木箱的三个面。back / front 分属两个图层，球可以夹在中间；open = 敞口（能看见箱子里面）
    function boxFaces(backParent, frontParent) {
        const { x0, y0, w, h, d } = BOX, x1 = x0 + w, y1 = y0 + h, ox = d * DEPTH, oy = -d * DEPTH;
        const back = g(backParent), front = g(frontParent);
        const top = el('polygon', { points: `${x0},${y0} ${x1},${y0} ${x1 + ox},${y0 + oy} ${x0 + ox},${y0 + oy}`,
            fill: 'url(#gBoxTop)', stroke: OUTLINE, 'stroke-width': 3, 'stroke-linejoin': 'round' }, back);
        el('polygon', { points: `${x1},${y0} ${x1 + ox},${y0 + oy} ${x1 + ox},${y1 + oy} ${x1},${y1}`, fill: '#c9955a', ...wood }, back);
        el('rect', { x: x0, y: y0, width: w, height: h, fill: 'url(#gBoxFront)', stroke: OUTLINE, 'stroke-width': 3 }, front);
        el('rect', { x: x0 + 9, y: y0 + 9, width: w - 18, height: h - 18, fill: 'none', stroke: '#c9955a', 'stroke-width': 2.5, opacity: 0.8 }, front);
        return { back, front, top };
    }
    function buildBox() {
        R.boxWrap = [g(R.boxBack), g(R.boxFront)];          // 主木箱
        R.box = boxFaces(R.boxWrap[0], R.boxWrap[1]);
        R.boxShadow = shadow(R.shadows, 209, 62, 7, 0.14);
        PARTS.box = [...R.boxWrap, R.boxShadow];
        R.box2Wrap = [g(R.behind), g(R.behind)];            // between 用的第二只箱子，整体在球后面
        R.box2 = boxFaces(R.box2Wrap[0], R.box2Wrap[1]);
        R.box2Shadow = shadow(R.shadows, 209, 62, 7, 0.14);
        PARTS.box2 = [...R.box2Wrap, R.box2Shadow];
    }
    function boxOpen(open) {
        set(R.box.top, 'fill', open ? 'url(#gBoxInside)' : 'url(#gBoxTop)');
        set(R.box.top, 'stroke', open ? '#b8864f' : OUTLINE);
        set(R.box.top, 'stroke-width', open ? 5 : 3);
    }
    function shift(nodes, dx) { nodes.forEach(n => set(n, 'transform', `translate(${dx.toFixed(1)} 0)`)); }
    function boxAt(dx) { shift([...R.boxWrap, R.boxShadow], dx); }
    function box2At(dx) { shift([...R.box2Wrap, R.box2Shadow], dx); }

    // 桌子（under 用）：桌面 + 四条腿。球夹在「桌面之后、前腿之前」
    function buildTable() {
        const root = g(R.boxBack), legs = g(R.boxLegs);
        const legAttrs = { fill: '#b8864f', stroke: OUTLINE, 'stroke-width': 2.5 };
        el('rect', { x: 160, y: 124, width: 10, height: 74, ...legAttrs }, root);
        el('rect', { x: 292, y: 124, width: 10, height: 74, ...legAttrs }, root);
        el('polygon', { points: '130,128 290,128 304,114 144,114', ...wood }, root);
        el('polygon', { points: '290,128 304,114 304,124 290,138', fill: '#c9955a', ...wood }, root);
        el('rect', { x: 130, y: 128, width: 160, height: 10, fill: '#e6bb80', stroke: OUTLINE, 'stroke-width': 3 }, root);
        el('rect', { x: 140, y: 138, width: 10, height: 74, fill: '#c9955a', stroke: OUTLINE, 'stroke-width': 2.5 }, legs);
        el('rect', { x: 270, y: 138, width: 10, height: 74, fill: '#c9955a', stroke: OUTLINE, 'stroke-width': 2.5 }, legs);
        PARTS.table = [root, legs, shadow(R.shadows, 217, 88, 7, 0.12)];
    }

    // 门：门框 + 门洞(屋内) + 门板。门板向屋内开，用门洞裁切
    const DOOR = { hx: 319, top: 63, bottom: 212, w: 66, k: 0.86 };
    function buildDoor() {
        const root = g(R.propsBack);
        el('rect', { x: 246, y: 56, width: 80, height: 156, rx: 4, fill: '#8a5a33', stroke: OUTLINE, 'stroke-width': 3 }, root);
        el('rect', { x: 253, y: 63, width: 66, height: 149, fill: '#3b2f3f' }, root);
        const clip = el('clipPath', { id: 'waDoorClip' }, R.defs);
        el('rect', { x: 253, y: 63, width: 66, height: 149 }, clip);
        const panelWrap = g(root, { 'clip-path': 'url(#waDoorClip)' });
        R.doorPanel = el('polygon', { fill: 'url(#gDoor)', stroke: '#7a4a1f', 'stroke-width': 2.5, 'stroke-linejoin': 'round' }, panelWrap);
        R.doorHandle = el('circle', { r: 3.8, fill: '#ffe08a', stroke: '#7a4a1f', 'stroke-width': 2 }, panelWrap);
        PARTS.door = [root];
    }
    // 门板开到 theta 度：返回把手位置
    function setDoor(theta) {
        const r = theta * Math.PI / 180, c = Math.cos(r), s = Math.sin(r);
        const reach = DOOR.w * c - DOOR.w * DEPTH * s, drop = DOOR.w * DEPTH * s;
        const mid = (DOOR.top + DOOR.bottom) / 2;
        const fx = DOOR.hx - reach;
        set(R.doorPanel, 'points', `${DOOR.hx},${DOOR.top} ${fx},${DOOR.top - drop} ${fx},${DOOR.bottom - drop} ${DOOR.hx},${DOOR.bottom}`);
        const hxp = DOOR.hx - DOOR.k * reach, hyp = mid - DOOR.k * drop;
        set(R.doorHandle, 'cx', hxp.toFixed(1));
        set(R.doorHandle, 'cy', hyp.toFixed(1));
        return { hxp, hyp };
    }

    function buildChair() {
        const root = g(R.propsBack);
        const attrs = { fill: '#c98d4f', stroke: OUTLINE, 'stroke-width': 2.5 };
        el('rect', { x: 258, y: 116, width: 8, height: 80, rx: 3, ...attrs }, root);
        el('rect', { x: 250, y: 110, width: 22, height: 8, rx: 4, fill: '#e6bb80', stroke: OUTLINE, 'stroke-width': 2.5 }, root);
        el('rect', { x: 200, y: 184, width: 64, height: 9, rx: 2, fill: '#e6bb80', stroke: OUTLINE, 'stroke-width': 2.5 }, root);
        el('rect', { x: 204, y: 193, width: 6, height: 19, ...attrs }, root);
        el('rect', { x: 254, y: 193, width: 6, height: 19, ...attrs }, root);
        PARTS.chair = [root, shadow(R.shadows, 232, 40, 6, 0.14)];
    }

    function buildBed() {
        const root = g(R.propsBack);
        el('rect', { x: 110, y: 204, width: 190, height: 9, rx: 4, fill: '#fff', stroke: OUTLINE, 'stroke-width': 2.5 }, root);
        el('rect', { x: 114, y: 196, width: 42, height: 11, rx: 5, fill: '#fff', stroke: OUTLINE, 'stroke-width': 2.5 }, root);
        el('rect', { x: 114, y: 213, width: 6, height: 5, fill: '#8a5a33' }, root);
        el('rect', { x: 290, y: 213, width: 6, height: 5, fill: '#8a5a33' }, root);
        R.blanket = el('rect', { x: 196, y: 176, width: 58, height: 30, rx: 7, fill: '#9fb4f5', stroke: OUTLINE, 'stroke-width': 2.5 }, R.propsFront);
        PARTS.bed = [root];
        PARTS.blanket = [R.blanket];
    }

    function buildWater() {
        R.waterBack = el('rect', { x: 0, y: 170, width: W, height: GROUND - 170, fill: '#7cc4f5' }, R.propsBack);
        R.waterFront = el('path', { fill: 'rgba(86,160,240,0.5)' }, R.propsFront);
        R.waterLine = el('path', { fill: 'none', stroke: '#fff', 'stroke-width': 2, opacity: 0.75, 'stroke-linecap': 'round' }, R.propsFront);
        PARTS.water = [R.waterBack, R.waterFront, R.waterLine];
    }
    function setWater(tc) {
        let d = 'M0 170', l = 'M0 170';
        for (let x = 0; x <= W; x += 10) {
            const y = (170 + Math.sin(x / 24 + tc * 3) * 2.5 + Math.sin(x / 9 - tc * 2.2) * 1.2).toFixed(1);
            d += ` L${x} ${y}`;
            l += ` L${x} ${y}`;
        }
        set(R.waterFront, 'd', `${d} L${W} ${GROUND} L0 ${GROUND} Z`);
        set(R.waterLine, 'd', l);
    }

    // 大木箱（推 / 拉用），局部原点 = 前面左上角。绳子画在世界坐标里，不能放进带位移的箱子分组
    function buildCrate() {
        R.rope = el('path', { fill: 'none', stroke: '#b5834a', 'stroke-width': 3, 'stroke-linecap': 'round' }, R.propsBack);
        const c = g(R.propsBack), w = 64, h = 80, ox = 26 * DEPTH, oy = -26 * DEPTH;
        el('polygon', { points: `0,0 ${w},0 ${w + ox},${oy} ${ox},${oy}`, ...wood }, c);
        el('polygon', { points: `${w},0 ${w + ox},${oy} ${w + ox},${h + oy} ${w},${h}`, fill: '#c9955a', ...wood }, c);
        el('rect', { x: 0, y: 0, width: w, height: h, fill: 'url(#gBoxFront)', stroke: OUTLINE, 'stroke-width': 3 }, c);
        el('rect', { x: 8, y: 8, width: w - 16, height: h - 16, fill: 'none', stroke: '#c9955a', 'stroke-width': 2.5 }, c);
        el('line', { x1: 8, y1: h - 8, x2: w - 8, y2: 8, stroke: '#c9955a', 'stroke-width': 2.5 }, c);
        PARTS.crate = [c, R.crateShadow = shadow(R.shadows, 298, 40, 7, 0.16), R.rope];
    }
    function setCrate(x) {
        set(PARTS.crate[0], 'transform', `translate(${x.toFixed(1)} ${GROUND - 80})`);
        set(R.crateShadow, 'transform', `translate(${(x - 262).toFixed(1)} 0)`);
    }

    // ---------- 小人（髋关节为原点，关节逐级嵌套） ----------
    function seg(parent, len, w, color) {
        const joint = g(parent);
        el('line', { x1: 0, y1: 0, x2: 0, y2: len, stroke: OUTLINE, 'stroke-width': w + 3, 'stroke-linecap': 'round' }, joint);
        el('line', { x1: 0, y1: 0, x2: 0, y2: len, stroke: color, 'stroke-width': w, 'stroke-linecap': 'round' }, joint);
        return { joint, next: g(joint, { transform: `translate(0 ${len})` }) };
    }
    const eyes = f => {
        el('circle', { cx: 7, cy: -18, r: 2.6, fill: '#3d425f' }, f);
        el('circle', { cx: -3, cy: -18, r: 2.3, fill: '#3d425f' }, f);
        el('circle', { cx: 12, cy: -11.5, r: 3, fill: '#ff9b9b', opacity: 0.45 }, f);
    };
    const eyeArcs = (f, up) => el('path', { ...STROKE_FACE, d: up
        ? 'M4 -17.5 Q7 -21.5 10 -17.5 M-6 -17.5 Q-3 -21.5 0 -17.5'
        : 'M4 -18.5 Q7 -15.5 10 -18.5 M-6 -18.5 Q-3 -15.5 0 -18.5' }, f);

    function buildChar() {
        const root = g(R.char);
        R.body = root;
        // 鞋子以脚踝为原点：脚底贴地，脚尖朝前
        const shoe = (p, fill) => el('ellipse', { cx: 3, cy: -3, rx: 8.5, ry: 4.5, fill, stroke: OUTLINE, 'stroke-width': 2.2 }, p);
        const hand = p => el('circle', { cx: 0, cy: 1, r: 5, fill: SKIN, stroke: OUTLINE, 'stroke-width': 2.2 }, p);
        // 后腿
        const legB = seg(root, TH, 8, PANTS_DARK), shinB = seg(legB.next, SH, 7, PANTS_DARK);
        shoe(shinB.next, '#b53d3d');
        // 躯干：后臂 → 身体 → 头 → 前臂
        R.torso = g(root);
        const armB = seg(R.torso, U, 6, SHIRT_DARK), foreB = seg(armB.next, F, 5.5, SKIN);
        hand(foreB.next);
        el('rect', { x: -13.5, y: -54, width: 27, height: 58, rx: 11, fill: SHIRT, stroke: OUTLINE, 'stroke-width': 3 }, R.torso);
        R.head = g(R.torso);
        el('circle', { cx: -15, cy: -13, r: 4, fill: SKIN, stroke: OUTLINE, 'stroke-width': 2.2 }, R.head);
        el('circle', { cx: 0, cy: -17, r: 17, fill: SKIN, stroke: OUTLINE, 'stroke-width': 3 }, R.head);
        el('path', { d: 'M-16.6 -21 Q-17.5 -35.5 0 -35 Q17.5 -35.5 16.6 -21 Q9 -28 2 -26.5 Q-7 -25 -16.6 -21 Z',
            fill: HAIR, stroke: OUTLINE, 'stroke-width': 2.5, 'stroke-linejoin': 'round' }, R.head);
        R.faces = {};
        const face = name => (R.faces[name] = g(R.head));
        eyes(face('open'));
        el('path', { ...STROKE_FACE, d: 'M0 -11 Q5 -7 10 -11' }, R.faces.open);
        eyeArcs(face('happy'), true);
        el('path', { d: 'M0 -12 Q5.5 -4.5 11 -12 Z', fill: '#d64545', stroke: OUTLINE, 'stroke-width': 2, 'stroke-linejoin': 'round' }, R.faces.happy);
        eyeArcs(face('closed'), false);
        el('path', { ...STROKE_FACE, d: 'M3 -9 Q6 -7.5 9 -9' }, R.faces.closed);
        eyes(face('o'));
        el('ellipse', { cx: 6, cy: -8.5, rx: 3, ry: 3.6, fill: '#d64545', stroke: OUTLINE, 'stroke-width': 2 }, R.faces.o);
        eyes(face('chew'));
        R.mouth = el('ellipse', { cx: 6, cy: -8.5, rx: 4, ry: 2.6, fill: '#d64545', stroke: OUTLINE, 'stroke-width': 2 }, R.faces.chew);
        el('path', { ...STROKE_FACE, 'stroke-width': 2.6, d: 'M3 -19.5 L10.5 -17.5 M-6.5 -17.5 L-1 -19.5' }, face('effort'));
        el('ellipse', { cx: 6, cy: -8, rx: 3.6, ry: 2.6, fill: '#d64545', stroke: OUTLINE, 'stroke-width': 2 }, R.faces.effort);
        const armF = seg(R.torso, U, 6, SHIRT), foreF = seg(armF.next, F, 5.5, SKIN);
        hand(foreF.next);
        // 前腿
        const legF = seg(root, TH, 8, PANTS), shinF = seg(legF.next, SH, 7, PANTS);
        shoe(shinF.next, SHOE);
        Object.assign(R, { armB: armB.joint, foreB: foreB.joint, armF: armF.joint, foreF: foreF.joint,
            legB: legB.joint, shinB: shinB.joint, legF: legF.joint, shinF: shinF.joint });
        R.charShadow = shadow(R.shadows, 0, 22, 5.5, 0.2);
        PARTS.char = [root, R.charShadow];
    }

    // 把姿态写到 SVG 上
    function setPose(p) {
        const f = v => v.toFixed(1);
        set(R.body, 'transform', `translate(${f(p.x)} ${f(p.y)}) rotate(${f(p.rot || 0)}) scale(${(p.facing * (p.sx || 1)).toFixed(3)} ${(p.sy || 1).toFixed(3)})`);
        set(R.torso, 'transform', `rotate(${f(p.lean)})`);
        set(R.head, 'transform', `translate(0 -54) rotate(${f(p.head || 0)})`);
        set(R.armF, 'transform', `translate(0 ${SHOULDER_Y}) rotate(${f(-p.aF[0])})`);
        set(R.foreF, 'transform', `rotate(${f(-p.aF[1])})`);
        set(R.armB, 'transform', `translate(0 ${SHOULDER_Y}) rotate(${f(-p.aB[0])})`);
        set(R.foreB, 'transform', `rotate(${f(-p.aB[1])})`);
        set(R.legF, 'transform', `rotate(${f(-p.lF[0])})`);
        set(R.shinF, 'transform', `rotate(${f(p.lF[1])})`);
        set(R.legB, 'transform', `rotate(${f(-p.lB[0])})`);
        set(R.shinB, 'transform', `rotate(${f(p.lB[1])})`);
        let hit = false;
        for (const k in R.faces) { const on = k === p.face; hit = hit || on; show(R.faces[k], on); }
        if (!hit) show(R.faces.open, true);
        // 跳起来时影子变小变淡
        const air = Math.max(0, HIP_Y - p.y);
        set(R.charShadow, 'transform', `translate(${f(p.x + (p.rot ? 28 : 0))} ${GROUND}) scale(${Math.max(0.35, 1 - air / 160).toFixed(2)} 1)`);
        set(R.charShadow, 'opacity', (Math.max(0.25, 1 - air / 130) * (p.shadow == null ? 1 : p.shadow)).toFixed(2));
    }

    // 手掌位置（髋坐标系）
    function handLocal(p, front) {
        const a = front ? p.aF : p.aB;
        const e = rot(0, U, -a[0]), w = rot(0, F, -(a[0] + a[1]));
        return rot(e[0] + w[0], SHOULDER_Y + e[1] + w[1], p.lean);
    }
    // 手掌位置（世界坐标）
    function handWorld(p, front) {
        let [lx, ly] = handLocal(p, front);
        lx *= p.facing;
        if (p.rot) [lx, ly] = rot(lx, ly, p.rot);
        return [p.x + lx, p.y + ly];
    }
    // 让手臂伸向髋坐标系里的某个点（u = 从当前手臂角度过渡到目标角度的比例）
    function aim(p, front, tx, ty, u = 1) {
        const t = rot(tx, ty, -p.lean);
        const ang = ikArm(t[0], t[1] - SHOULDER_Y);
        const cur = front ? p.aF : p.aB;
        const next = [lerp(cur[0], ang[0], u), lerp(cur[1], ang[1], u)];
        if (front) p.aF = next; else p.aB = next;
    }
    function aimWorld(p, front, wx, wy, u = 1) {
        let lx = wx - p.x, ly = wy - p.y;
        if (p.rot) [lx, ly] = rot(lx, ly, -p.rot);
        aim(p, front, lx * p.facing, ly, u);
    }

    // ---------- 球 ----------
    function buildBall() {
        R.ball = g(R.propsFront);
        R.ballSpin = g(R.ball);
        el('circle', { r: 14, fill: 'url(#gBall)', stroke: '#8f1f1f', 'stroke-width': 2 }, R.ballSpin);
        ['M-14 0 A14 14 0 0 1 14 0', 'M-14 0 A14 14 0 0 0 14 0'].forEach(d =>
            el('path', { d, fill: 'none', stroke: '#fff', 'stroke-width': 3, opacity: 0.35 }, R.ballSpin));
        R.ballShadow = shadow(R.shadows, 0, 14, 4.5, 0.22);
        PARTS.ball = [R.ballShadow];
    }
    // 把球放到 (x, y)：scale 大小、layer 所在层、spin 滚动角度、gy 影子所在地面、sx/sy 挤压
    function ballAt(x, y, o = {}) {
        const s = o.scale || 1;
        const layer = R[o.layer || 'propsFront'];
        if (R.ball.parentNode !== layer) layer.appendChild(R.ball);
        set(R.ball, 'transform', `translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${(s * (o.sx || 1)).toFixed(3)} ${(s * (o.sy || 1)).toFixed(3)})`);
        set(R.ballSpin, 'transform', `rotate(${(o.spin || 0).toFixed(0)})`);
        const gy = o.gy == null ? GROUND : o.gy, h = Math.max(0, gy - y);
        set(R.ballShadow, 'transform', `translate(${x.toFixed(1)} ${gy.toFixed(1)}) scale(${(s * (1 - Math.min(h / 220, 0.5))).toFixed(3)} 1)`);
        set(R.ballShadow, 'opacity', ((o.shadow == null ? 1 : o.shadow) * Math.max(0.2, 1 - h / 150)).toFixed(2));
    }

    // ---------- 苹果 / 杯子 ----------
    const BITES = [[8, -6, 6], [3, -10, 5.5], [10, 1, 5]];           // 三口咬在不同的位置
    function buildApple() {
        const mask = el('mask', { id: 'waAppleMask', maskUnits: 'userSpaceOnUse', x: -20, y: -20, width: 40, height: 40 }, R.defs);
        el('rect', { x: -20, y: -20, width: 40, height: 40, fill: '#fff' }, mask);
        R.bites = BITES.map(([cx, cy]) => el('circle', { cx, cy, r: 0, fill: '#000' }, mask));
        const a = g(R.propsFront, { mask: 'url(#waAppleMask)' });
        el('circle', { r: 11, fill: '#e04b4b', stroke: OUTLINE, 'stroke-width': 2.5 }, a);
        el('ellipse', { cx: -4, cy: -4, rx: 3.5, ry: 2.2, fill: '#fff', opacity: 0.55, transform: 'rotate(-30 -4 -4)' }, a);
        el('path', { d: 'M0 -10 Q-1 -15 2 -17', ...STROKE_FACE }, a);
        el('path', { d: 'M2 -14 Q8 -20 13 -15 Q8 -11 2 -14 Z', fill: '#6cc06a', stroke: OUTLINE, 'stroke-width': 1.8 }, a);
        R.apple = a;
        PARTS.apple = [a];
    }
    function buildCup() {
        const clip = el('clipPath', { id: 'waCupClip' }, R.defs);
        el('rect', { x: -9, y: -15, width: 18, height: 17, rx: 3 }, clip);
        const c = g(R.propsFront);
        R.liquid = el('rect', { x: -9, y: -12, width: 18, height: 14, fill: '#f59e0b', 'clip-path': 'url(#waCupClip)' }, c);
        el('line', { x1: 2, y1: -15, x2: 7, y2: -27, stroke: '#ff7eb6', 'stroke-width': 3, 'stroke-linecap': 'round' }, c);
        el('rect', { x: -9, y: -15, width: 18, height: 17, rx: 3, fill: 'rgba(255,255,255,0.4)', stroke: OUTLINE, 'stroke-width': 2.5 }, c);
        el('path', { d: 'M9 -11 Q17 -10 16 -4 Q15 0 9 -1', ...STROKE_FACE }, c);
        R.cup = c;
        PARTS.cup = [c];
    }

    // ---------- 特效：速度线 / Zzz / 尘土 / 球的轨迹 / 虚线提示 / 水花 ----------
    function buildFx() {
        R.speedLines = [0, 1, 2].map(() => el('line', { stroke: '#667eea', 'stroke-width': 3, 'stroke-linecap': 'round', opacity: 0 }, R.fx));
        R.zzz = [0, 1, 2].map(i => el('text', { 'font-size': 13 + i * 4, 'font-weight': 700, fill: '#667eea',
            'font-family': '-apple-system, sans-serif', 'text-anchor': 'middle', text: 'z' }, R.fx));
        R.dust = [0, 1, 2, 3].map(() => el('circle', { r: 3, fill: '#e8dcc8', opacity: 0 }, R.fx));
        R.trail = [0, 1, 2, 3, 4, 5].map(() => el('circle', { r: 2.2, fill: '#e04b4b', opacity: 0 }, R.fx));
        R.splash = [0, 1, 2, 3].map(() => el('circle', { r: 2.2, fill: '#fff', opacity: 0 }, R.fx));
        R.guide = el('line', { stroke: '#7a80a8', 'stroke-width': 1.5, 'stroke-dasharray': '4 4', opacity: 0, 'stroke-linecap': 'round' }, R.fx);
    }
    const fade = (n, o) => set(n, 'opacity', Math.max(0, o).toFixed(2));
    // t0 时刻在 (x,y) 扬起一圈尘土
    function dust(t, t0, x, y) {
        const v = (t - t0) / 0.45;
        R.dust.forEach((c, i) => {
            const dir = i < 2 ? -1 : 1, k = (i % 2) + 1;
            set(c, 'cx', (x + dir * k * 9 * easeOut(clamp(v, 0, 1))).toFixed(1));
            set(c, 'cy', (y - 5 * v - k * 2).toFixed(1));
            set(c, 'r', (2 + 3 * clamp(v, 0, 1)).toFixed(1));
            fade(c, v >= 0 && v <= 1 ? 0.75 * (1 - v) : 0);
        });
    }
    // 从 (x1,y1) 到 (x2,y2) 的虚线，t0 之后淡入——提示「正上方 / 正下方」
    function guide(t, t0, x1, y1, x2, y2) {
        [x1, y1, x2, y2].forEach((v, i) => set(R.guide, ['x1', 'y1', 'x2', 'y2'][i], v.toFixed(1)));
        fade(R.guide, easeInOut(clamp((t - t0) / 0.4, 0, 1)));
    }
    function zzz(t, t0) {
        R.zzz.forEach((z, i) => {
            const on = t >= t0;
            const ph = on ? ((t - t0) * 0.4 + i / 3) % 1 : 0;
            set(z, 'x', (130 + ph * 18 + i * 3).toFixed(1));
            set(z, 'y', (166 - ph * 48).toFixed(1));
            fade(z, on ? Math.sin(ph * Math.PI) : 0);
        });
    }
    // 频率都取成「一个循环内转整数圈」，这样循环播放时不会跳帧
    function speedLines(t, x, y) {
        R.speedLines.forEach((l, i) => {
            const ph = (t * 2.5 + i / 3) % 1, lx = x - 50 - ph * 36;
            set(l, 'x1', lx.toFixed(1)); set(l, 'x2', (lx - 24).toFixed(1));
            set(l, 'y1', y + i * 18); set(l, 'y2', y + i * 18);
            fade(l, 0.6 * (1 - ph));
        });
    }
    function splash(t, x, y) {
        R.splash.forEach((c, i) => {
            const ph = (t * 2.5 + i / 4) % 1;
            set(c, 'cx', (x - 10 - ph * 30 - i * 6).toFixed(1));
            set(c, 'cy', (y - Math.sin(ph * Math.PI) * (8 + i * 3)).toFixed(1));
            set(c, 'r', (1.6 + i * 0.5).toFixed(1));
            fade(c, Math.sin(ph * Math.PI) * 0.9);
        });
    }
    // 云朵按真实时间慢漂，不随动画循环重置
    function clouds(tc) {
        R.clouds.forEach((c, i) => set(c.node, 'transform',
            `translate(${(c.x + Math.sin(tc * 0.12 + i * 2) * 14).toFixed(1)} ${c.y}) scale(${c.s})`));
    }
    // 地面向左滚动（跑 / 走时用），v 为速度
    function scroll(v, t) { set(R.scroll, 'transform', `translate(${(-((v * t) % W)).toFixed(1)} 0)`); }

    // ============================================================
    //  动画定义
    // ============================================================
    const BOX_CENTER = 209;                       // 木箱顶面中心

    // 开门 / 关门共用：人跟着把手走，手始终搭在把手上
    function doorFrame(t, opening) {
        const k = easeInOut(clamp((t - 0.6) / 1.4, 0, 1));
        const d = setDoor(50 * (opening ? k : 1 - k));
        const p = STAND();
        const dy = d.hyp - (HIP_Y + SHOULDER_Y);                 // 把手比肩高多少
        p.x = d.hxp - (Math.sqrt(Math.max(0, 46 * 46 - dy * dy)) - 2);
        if (t > 0.6 && t < 2.0) gait(p, t, 0.5, 20, 34, 0, 10, 2);
        p.face = t > 2.0 ? 'happy' : 'open';
        setPose(p);
        aimWorld(p, true, d.hxp, d.hyp);
        setPose(p);
    }

    const ANIMS = {
        // ---------- 位置介词：一个球和一只木箱 ----------
        'in': { dur: 2.6, hold: 1.2, parts: ['box'], setup() { boxOpen(true); boxAt(0); }, frame(t) {
            // 球从左边飞过来，掉进敞口的箱子里，箱壁挡住下半个球
            const u = clamp(t / 1.25, 0, 1);
            let [x, y] = fly(-30, 196, BOX_CENTER, 150, 80, u);
            if (t > 1.25) y += 5 * Math.sin(clamp((t - 1.25) / 0.3, 0, 1) * Math.PI);   // 落底后轻轻一弹
            const inside = y > 140;
            ballAt(x, y, { scale: lerp(1, 0.92, u), spin: u * 520, layer: inside ? 'inside' : 'propsFront', shadow: inside ? 0 : 1 });
            dust(t, 1.25, BOX_CENTER, 158);
        } },
        'on': { dur: 2.6, hold: 1.2, parts: ['box'], setup() { boxOpen(false); boxAt(0); }, frame(t) {
            // 球飞过来落在箱顶，压扁一下再弹起
            const u = clamp(t / 1.2, 0, 1);
            const [x, y] = fly(-30, 196, BOX_CENTER, 129, 90, u);
            const v = clamp((t - 1.2) / 0.35, 0, 1);
            ballAt(x, y, { spin: u * 480, sy: t > 1.2 ? 1 - 0.25 * Math.sin(v * Math.PI) : 1,
                gy: kf(t, [[0.85, GROUND], [1.1, 143]]), shadow: 0.85 });
            dust(t, 1.2, BOX_CENTER, 140);
        } },
        'under': { dur: 2.6, hold: 1.2, parts: ['table'], frame(t) {
            // 球从右边滚到桌子底下，被桌面盖住
            const u = easeOut(clamp(t / 1.5, 0, 1)), s = 0.96, x = lerp(440, 217, u), y = 206 - 14 * s;
            ballAt(x, y, { scale: s, spin: -u * 560, layer: 'under', gy: 206 });
            guide(t, 1.5, x, y - 14 * s, x, 138);
        } },
        'behind': { dur: 3.2, hold: 1.2, parts: ['box'], setup() { boxOpen(false); boxAt(0); }, frame(t) {
            // 三段路：地面滚过来 → 斜着走到箱子后面(远处) → 沿箱后地面滚到右侧，从箱子后面探出来
            const p1 = [60, GROUND - 14], p2 = [104, BACK_GROUND - 12], p3 = [276, BACK_GROUND - 12];
            let x, y, s, layer, gy;
            if (t < 0.7) {
                const u = t / 0.7;
                [x, y] = [lerp(-30, p1[0], u), p1[1]]; s = 1; layer = 'propsFront'; gy = GROUND;
            } else if (t < 1.3) {
                const u = easeInOut((t - 0.7) / 0.6);
                [x, y] = [lerp(p1[0], p2[0], u), lerp(p1[1], p2[1], u)]; s = lerp(1, 0.86, u);
                layer = u > 0.45 ? 'behind' : 'propsFront'; gy = lerp(GROUND, BACK_GROUND, u);
            } else {
                const u = easeOut(clamp((t - 1.3) / 1.4, 0, 1));
                [x, y] = [lerp(p2[0], p3[0], u), p3[1]]; s = 0.86; layer = 'behind'; gy = BACK_GROUND;
            }
            ballAt(x, y, { scale: s, spin: t * 330, layer, gy });
        } },
        'in-front-of': { dur: 2.6, hold: 1.2, parts: ['box'], setup() { boxOpen(false); boxAt(0); }, frame(t) {
            // 球在更靠前的地面上滚到箱子正前方，挡住箱子下沿，并且比箱子里的一切都大
            const u = easeOut(clamp(t / 1.5, 0, 1)), s = 1.14, x = lerp(-40, 205, u), y = 227 - 14 * s;
            ballAt(x, y, { scale: s, spin: u * 540, gy: 227 });
        } },
        'next-to': { dur: 2.6, hold: 1.2, parts: ['box'], setup() { boxOpen(false); boxAt(0); }, frame(t) {
            // 球滚过去贴住箱子右侧，撞得箱子晃一下
            let x = lerp(-30, 283, clamp(t / 1.4, 0, 1));
            const bump = clamp((t - 1.4) / 0.35, 0, 1);
            x -= 7 * Math.sin(bump * Math.PI);
            ballAt(x, GROUND - 14, { spin: clamp(t / 1.4, 0, 1) * 500 });
            boxAt(-3 * Math.sin(clamp((t - 1.4) / 0.4, 0, 1) * Math.PI));
            dust(t, 1.4, 270, 208);
        } },
        'between': { dur: 3.2, hold: 1.2, parts: ['box', 'box2'], setup() { boxOpen(false); boxAt(-260); box2At(260); }, frame(t) {
            // 球先滚到中间，两只箱子再从左右两边滑过来，把球夹在中间
            const u = easeOut(clamp(t / 1.0, 0, 1));
            ballAt(lerp(-30, 212, u), GROUND - 14, { spin: u * 480 });
            const v = easeInOut(clamp((t - 1.2) / 1.0, 0, 1));
            boxAt(lerp(-260, -90, v));
            box2At(lerp(260, 100, v));
            dust(t, 2.2, 178, 208); dust(t, 2.2, 246, 208);
        } },
        'over': { dur: 3.2, hold: 1.2, parts: ['box'], setup() { boxOpen(false); boxAt(0); }, frame(t) {
            // 球滚到箱子跟前，再直升到箱子正上方悬停，和箱顶留出明显空隙
            const u = easeOut(clamp(t / 0.9, 0, 1));
            let y = lerp(GROUND - 14, 96, easeInOut(clamp((t - 1.0) / 1.0, 0, 1)));
            if (t > 2.0) y += 3 * Math.sin((t - 2.0) * 4);
            ballAt(lerp(-30, BOX_CENTER, u), y, { spin: u * 400, gy: t > 0.9 ? 143 : GROUND, shadow: 0.9 });
            guide(t, 1.6, BOX_CENTER, y + 14, BOX_CENTER, 143);
        } },
        'near': { dur: 2.4, hold: 1.2, parts: ['box'], setup() { boxOpen(false); boxAt(0); }, frame(t) {
            // 球从远处滚过来，越滚越慢，在离箱子不远处停下（没碰到）
            const u = easeOut(clamp(t / 1.6, 0, 1));
            ballAt(lerp(-40, 108, u), GROUND - 14, { spin: u * 420 });
        } },

        // ---------- 动作：小人真的碰到东西 ----------
        'push': { dur: 3.8, hold: 1.0, parts: ['char', 'crate'], frame(t) {
            // 走到箱前 → 俯身搭手 → 人和箱子一起往前挪 → 直起身
            const p = STAND();
            let cx = 262;
            const ready = easeInOut(clamp((t - 1.3) / 0.5, 0, 1)), push = easeInOut(clamp((t - 1.8) / 1.2, 0, 1)), relax = easeInOut(clamp((t - 3.1) / 0.6, 0, 1));
            if (t < 1.3) {
                p.x = lerp(110, 202, t / 1.3);
                gait(p, t, 0.5, 24, 40, 16, 12, 2.5);
            } else {
                cx += 54 * push; p.x = 202 + 54 * push;
                const k = ready * (1 - relax);
                p.lean = 24 * k; p.y = HIP_Y + 10 * k;
                p.lF = [lerp(3, 34, k), 6 * k]; p.lB = [lerp(-3, -30, k), 10 * k];
                p.face = relax > 0.5 ? 'happy' : 'effort';
                if (t > 1.8 && t < 3.0) { const s = Math.sin((t - 1.8) * 9); p.lF[0] += 8 * s; p.lB[0] -= 6 * s; }
                setPose(p);
                aimWorld(p, true, cx - 5, 146, k); aimWorld(p, false, cx - 3, 161, k);
            }
            setPose(p); setCrate(cx);
            dust(t, 1.8, 300, 208);
        } },
        'pull': { dur: 3.8, hold: 1.0, parts: ['char', 'crate'], frame(t) {
            // 背对箱子 → 反手抓住绳子 → 身体前倾蹬地 → 把箱子拖过来
            const p = STAND(200, -1);
            const grab = easeInOut(clamp(t / 0.6, 0, 1)), brace = easeInOut(clamp((t - 0.6) / 0.4, 0, 1));
            const pull = easeInOut(clamp((t - 1.0) / 1.3, 0, 1)), relax = easeInOut(clamp((t - 2.6) / 0.7, 0, 1));
            const cx = 262 - 56 * pull, k = brace * (1 - relax);
            p.x = 200 - 56 * pull; p.lean = 22 * k;
            p.lF = [lerp(3, 28, k), 4 * k]; p.lB = [lerp(-3, -24, k), 28 * k];
            p.face = relax > 0.5 ? 'happy' : 'effort';
            if (t > 1.0 && t < 2.3) { const s = Math.sin((t - 1.0) * 8); p.lF[0] += 8 * s; p.lB[0] -= 8 * s; }
            setPose(p);
            // 手伸向身后的绳端（拉紧后绳端贴着箱子左侧）
            aimWorld(p, true, p.x + 24, 120, grab); aimWorld(p, false, p.x + 28, 126, grab);
            setPose(p); setCrate(cx);
            const h = handWorld(p, true), sag = t < 1.0 ? 16 * (1 - brace) : 2;
            set(R.rope, 'd', `M${cx} 150 Q${((cx + h[0]) / 2).toFixed(1)} ${((150 + h[1]) / 2 + sag).toFixed(1)} ${h[0].toFixed(1)} ${h[1].toFixed(1)}`);
        } },
        'jump': { dur: 2.6, hold: 0.8, parts: ['char'], frame(t) {
            // 下蹲 → 起跳 → 空中收腿 → 落地缓冲 → 站直
            const x = 160;
            const CROUCH = { ...STAND(x), lean: 16, aF: [-38, 22], aB: [-38, 22], lF: [42, 76], lB: [-8, 84] };
            const UP = { ...STAND(x), lean: -4, aF: [165, 6], aB: [150, 6], lF: [-4, 0], lB: [6, 0], face: 'o' };
            const TUCK = { ...STAND(x), lean: 4, aF: [172, 0], aB: [165, 4], lF: [52, 62], lB: [40, 70], face: 'happy' };
            const LAND = { ...STAND(x), lean: 10, aF: [80, 10], aB: [70, 10], lF: [2, 0], lB: [-2, 0], face: 'o' };
            const SOFT = { ...CROUCH, lean: 10, aF: [40, 20], aB: [34, 20] };
            const p = poseAt(t, [[0, STAND(x)], [0.45, CROUCH], [0.62, UP], [0.95, TUCK], [1.3, LAND], [1.47, SOFT], [1.9, { ...STAND(x), face: 'happy' }]]);
            if (t > 0.55 && t < 1.3) { const u = (t - 0.55) / 0.75; p.y = HIP_Y - 4 * 48 * u * (1 - u); }
            setPose(p); dust(t, 1.3, x, 208);
        } },
        'run': { dur: 1.6, hold: 0, parts: ['char'], frame(t) {
            // 身体前倾、大步快频，地面向后滚动
            const p = STAND(150);
            p.lean = 15; p.y = HIP_Y + 3; p.face = 'happy';
            gait(p, t, 0.4, 42, 80, 40, 90, 4);
            setPose(p); scroll(250, t); speedLines(t, p.x, 106);
        } },
        'walk': { dur: 4.0, hold: 0, parts: ['char'], frame(t) {
            // 身体直立、小步慢频
            const p = STAND(150);
            p.lean = 3; p.face = 'happy';
            gait(p, t, 0.8, 24, 40, 16, 12, 2.5);
            setPose(p); scroll(100, t);
        } },
        'open': { dur: 3.2, hold: 1.0, parts: ['char', 'door'], frame(t) { doorFrame(t, true); } },
        'close': { dur: 3.2, hold: 1.0, parts: ['char', 'door'], frame(t) { doorFrame(t, false); } },
        'eat': { dur: 3.6, hold: 0.8, parts: ['char', 'apple'], frame(t) {
            // 手里的苹果举到嘴边，咬三口，每口都少一块
            const p = STAND(150);
            const lift = easeInOut(clamp(t / 0.5, 0, 1)), down = easeInOut(clamp((t - 2.9) / 0.5, 0, 1)), u = lift * (1 - down);
            const BITES_TIMES = [0.65, 1.25, 1.85];
            let nod = 0, chewing = false, biteOff = 0;
            BITES_TIMES.forEach(b => {
                if (t >= b && t < b + 0.5) { nod = Math.max(nod, 7 * Math.sin(clamp((t - b) / 0.25, 0, 1) * Math.PI)); chewing = true; }
                if (t >= b && t < b + 0.4) biteOff = Math.max(biteOff, 9 * Math.sin((t - b) / 0.4 * Math.PI));
            });
            p.head = 6 * u + nod;
            p.face = chewing ? 'chew' : (t > 2.4 ? 'happy' : 'open');
            const rest = handLocal(p, true);
            aim(p, true, lerp(rest[0], 11 + biteOff, u), lerp(rest[1], -62 + biteOff * 0.5, u));
            setPose(p);
            const h = handWorld(p, true), n = BITES_TIMES.filter(b => t >= b).length;
            R.bites.forEach((c, i) => set(c, 'r', (BITES[i][2] * clamp((t - BITES_TIMES[i]) / 0.15, 0, 1)).toFixed(1)));
            set(R.apple, 'transform', `translate(${(h[0] + 4).toFixed(1)} ${(h[1] - 7).toFixed(1)}) scale(${[1, 0.8, 0.6, 0.42][n]}) rotate(${(-20 * u).toFixed(0)})`);
            if (chewing) set(R.mouth, 'ry', (2.6 * (1 + 0.5 * Math.sin(t * 25))).toFixed(2));
        } },
        'drink': { dur: 3.4, hold: 0.8, parts: ['char', 'cup'], frame(t) {
            // 杯子举到嘴边、倾斜，头往后仰，果汁一点点变少
            const p = STAND(150);
            const lift = easeInOut(clamp(t / 0.5, 0, 1)), down = easeInOut(clamp((t - 2.6) / 0.5, 0, 1)), u = lift * (1 - down);
            const tilt = easeInOut(clamp((t - 0.7) / 0.3, 0, 1)) * (1 - easeInOut(clamp((t - 2.1) / 0.3, 0, 1)));
            const gulp = clamp((t - 1.0) / 1.1, 0, 1);
            p.head = -9 * tilt;
            p.face = t > 2.4 ? 'happy' : 'open';
            const rest = handLocal(p, true);
            aim(p, true, lerp(rest[0], 9, u), lerp(rest[1], -64, u));
            setPose(p);
            const h = handWorld(p, true);
            set(R.cup, 'transform', `translate(${(h[0] + 2).toFixed(1)} ${(h[1] + 2).toFixed(1)}) rotate(${(-38 * tilt).toFixed(1)})`);
            set(R.liquid, 'y', (-12 + 12 * gulp).toFixed(1)); set(R.liquid, 'height', (14 - 12 * gulp).toFixed(1));
        } },
        'throw': { dur: 3.0, hold: 0.8, parts: ['char', 'ball'], frame(t) {
            // 手里拿着球 → 引臂 → 挥臂出手，球沿抛物线飞出去落地弹一下
            const x = 150, TR = 0.62;
            const WIND = { ...STAND(x), lean: -12, aF: [-128, 82], aB: [26, 30], lF: [-16, 0], lB: [14, 6], head: -6 };
            const RELEASE = { ...STAND(x), lean: 18, aF: [118, 12], aB: [-30, 30], lF: [30, 2], lB: [-22, 22], head: -4, face: 'effort' };
            const FOLLOW = { ...STAND(x), lean: 12, aF: [60, 20], aB: [-20, 20], lF: [30, 2], lB: [-22, 22] };
            const keys = [[0, STAND(x)], [0.45, WIND], [TR, RELEASE], [1.1, FOLLOW], [1.8, { ...STAND(x), face: 'happy' }]];
            const p = poseAt(t, keys);
            setPose(p);
            if (t < TR) {
                const h = handWorld(p, true);
                ballAt(h[0] + 7, h[1] - 7, { shadow: 0.25, gy: GROUND });
            } else {
                const h = handWorld(poseAt(TR, keys), true), r0 = [h[0] + 7, h[1] - 7];   // 出手点
                const path = u => {
                    if (u < 0.62) return fly(r0[0], r0[1], 372, GROUND - 14, 30, u / 0.62);
                    if (u < 0.82) { const v = (u - 0.62) / 0.2; return [lerp(372, 400, v), GROUND - 14 - 4 * 16 * v * (1 - v)]; }
                    return [lerp(400, 440, (u - 0.82) / 0.18), GROUND - 14];
                };
                const pos = path(clamp((t - TR) / 1.1, 0, 1));
                ballAt(pos[0], pos[1], { spin: (t - TR) * 900 });
                R.trail.forEach((c, i) => {
                    const ti = t - 0.045 * (i + 1), on = ti > TR;
                    const q2 = on ? path(clamp((ti - TR) / 1.1, 0, 1)) : pos;
                    set(c, 'cx', q2[0].toFixed(1)); set(c, 'cy', q2[1].toFixed(1));
                    fade(c, on ? 0.7 * (1 - i / 6) : 0);
                });
                dust(t, TR + 0.68, 372, 208);
            }
        } },
        'catch': { dur: 3.0, hold: 0.8, parts: ['char', 'ball'], frame(t) {
            // 球从右边飞过来 → 双手迎上去 → 接住时往后一缓冲 → 抱到胸前
            const TC = 1.05, p = STAND(170);
            const reach = easeOut(clamp(t / 0.7, 0, 1)), caught = t >= TC;
            const recoil = caught ? Math.sin(clamp((t - TC) / 0.25, 0, 1) * Math.PI) : 0;
            const gather = easeInOut(clamp((t - 1.6) / 0.7, 0, 1));
            const path = u => fly(440, 150, p.x + 34, HIP_Y - 52, 55, u);
            const bp = path(clamp(t / TC, 0, 1));
            p.face = caught ? 'happy' : 'o';
            p.head = caught ? 4 : clamp(-(bp[1] - 100) / 6, -12, 6);
            setPose(p);
            const cx = lerp(p.x + 34, p.x + 16, gather) - 10 * recoil, cy = lerp(HIP_Y - 52, HIP_Y - 36, gather) + 6 * recoil;
            aimWorld(p, true, cx - 5, cy + 5, reach); aimWorld(p, false, cx + 5, cy + 7, reach);
            setPose(p);
            if (!caught) ballAt(bp[0], bp[1], { spin: t * 700, shadow: 0.5 });
            else {
                const h1 = handWorld(p, true), h2 = handWorld(p, false);
                ballAt((h1[0] + h2[0]) / 2 + 2, (h1[1] + h2[1]) / 2 - 6, { shadow: 0.25 });
            }
        } },
        'sit': { dur: 2.8, hold: 1.0, parts: ['char', 'chair'], frame(t) {
            // 背对椅子站稳 → 屈膝下坐 → 大腿放平、小腿垂下，稳稳坐在座面上
            const S = STAND(244, -1);
            const SEAT = { ...S, y: 181, lean: 6, lF: [90, 90], lB: [82, 98], face: 'happy' };
            const p = poseAt(t, [[0, S], [0.35, { ...S, lean: 12, lF: [20, 30], lB: [-10, 20] }], [1.3, SEAT], [1.5, { ...SEAT, y: 184 }], [1.7, SEAT]]);
            setPose(p);
            // 双手先向前找平衡，再落到膝盖上
            const rest = handLocal(S, true);
            const tx = kf(t, [[0, rest[0]], [0.35, 30], [1.3, 26]]), ty = kf(t, [[0, rest[1]], [0.35, -6], [1.3, -4]]);
            aim(p, true, tx, ty); aim(p, false, tx - 4, ty + 2);
            setPose(p);
        } },
        'stand': { dur: 2.8, hold: 1.0, parts: ['char', 'chair'], frame(t) {
            // 坐着 → 手撑膝盖身体前倾 → 腿伸直站起来 → 举起双臂伸个懒腰
            const S = STAND(244, -1);
            const SEAT = { ...S, y: 181, lean: 6, lF: [90, 90], lB: [82, 98], face: 'happy' };
            const p = poseAt(t, [[0, SEAT], [0.4, { ...SEAT, lean: 30, face: 'open' }], [1.2, { ...S, lean: 8 }],
                [1.5, S], [2.0, { ...S, aF: [175, 0], aB: [175, 0], face: 'happy' }], [2.6, { ...S, face: 'happy' }]]);
            setPose(p);
            const u = kf(t, [[0, 1], [1.4, 1], [1.6, 0]]);
            aim(p, true, kf(t, [[0, 26], [1.0, 32], [1.4, 20]]), kf(t, [[0, -4], [1.0, 0], [1.4, -10]]), u);
            aim(p, false, 22, -2, u);
            setPose(p);
        } },
        'sleep': { dur: 4.6, hold: 1.0, parts: ['char', 'bed', 'blanket'], frame(t) {
            // 走到床边 → 打个哈欠 → 躺下 → 闭眼，胸口随呼吸起伏，Zzz
            let p;
            if (t < 1.1) {
                p = STAND();
                p.x = lerp(40, 190, t / 1.1);
                gait(p, t, 0.5, 24, 40, 16, 12, 2.5);
            } else {
                const YAWN = { ...STAND(190), head: -10, face: 'o' };
                const LIE = { ...STAND(190), y: 191, rot: -90, face: 'closed' };
                p = poseAt(t, [[1.1, STAND(190)], [1.5, YAWN], [1.9, YAWN], [2.6, LIE], [4.6, LIE]]);
                if (t > 1.9 && t < 2.6) { const v = Math.sin((t - 1.9) / 0.7 * Math.PI); p.lF = [50 * v, 60 * v]; p.lB = [40 * v, 70 * v]; }
                if (t > 2.6) p.sy = 1 + 0.04 * Math.sin((t - 2.6) * 3);     // 呼吸
            }
            setPose(p);
            if (t > 1.1 && t < 2.3) aim(p, true, 11, -60, kf(t, [[1.1, 0], [1.45, 1], [1.9, 1], [2.3, 0]]));
            setPose(p);
            fade(R.blanket, easeInOut(clamp((t - 2.4) / 0.5, 0, 1)));
            zzz(t, 2.7);
        } },
        'swim': { dur: 3.2, hold: 0, parts: ['char', 'water'], frame(t, tc) {
            // 身体放平，上半身露出水面、下半身沉在水里；两臂轮流划水，两腿上下打水
            const D = 3.2, crawl = ph => [180 - 360 * ph, ph > 0.55 ? 45 * Math.sin((ph - 0.55) / 0.45 * Math.PI) : 0];
            const p = { ...STAND(150), y: 171 + 1.5 * Math.sin(t / D * TAU * 6), rot: 90, head: -62, face: 'happy' };
            const ph = (t / (D / 4)) % 1;
            p.aF = crawl(ph); p.aB = crawl((ph + 0.5) % 1);
            const k = Math.sin(t / D * TAU * 20);
            p.lF = [16 * k, 0]; p.lB = [-16 * k, 0];
            setPose(p); setWater(tc); splash(t, 100, 168);
        } }
    };

    // ============================================================
    //  播放控制
    // ============================================================
    let cur = null, raf = 0, t0 = 0;
    const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    function resetDynamic() {
        scroll(0, 0);
        [R.guide, ...R.zzz, ...R.speedLines, ...R.dust, ...R.trail, ...R.splash].forEach(n => fade(n, 0));
        set(R.mouth, 'ry', 2.6);
        fade(R.blanket, 0);
        set(R.rope, 'd', '');
        set(R.apple, 'transform', 'translate(-999 -999)');
        set(R.cup, 'transform', 'translate(-999 -999)');
        R.ball.setAttribute('transform', 'translate(-999 -999)');
        fade(R.ballShadow, 0);
        boxAt(0); box2At(0); setDoor(0); setCrate(262);
    }
    function prepare(id) {
        const def = ANIMS[id];
        if (!def) return null;
        for (const k in PARTS) PARTS[k].forEach(n => show(n, false));
        (def.parts || []).forEach(k => PARTS[k] && PARTS[k].forEach(n => show(n, true)));
        resetDynamic();
        if (def.setup) def.setup();
        return def;
    }
    function mount() {
        if (built) return true;
        const svg = document.getElementById('animSvg');
        if (!svg) return false;
        build(svg);
        return true;
    }
    function play(id) {
        if (!mount()) return;
        stop();
        const def = prepare(id);
        if (!def) return;
        const loop = !reduced, total = def.dur + (def.hold == null ? 1 : def.hold);
        t0 = performance.now();
        cur = def;
        const step = now => {
            if (cur !== def) return;
            let t = (now - t0) / 1000;
            if (t > total) {
                if (!loop) t = def.dur;
                else { t0 = now; t = 0; }
            }
            const tc = now / 1000;
            clouds(tc);
            def.frame(Math.min(t, def.dur), tc);
            if (loop || t < def.dur) raf = requestAnimationFrame(step);
        };
        raf = requestAnimationFrame(step);
    }
    function stop() {
        if (raf) cancelAnimationFrame(raf);
        raf = 0; cur = null;
    }
    // 定格显示某个动画第 t 秒的画面
    function render(id, t) {
        if (!mount()) return;
        stop();
        const def = prepare(id);
        if (!def) return;
        clouds(t);
        def.frame(Math.min(t, def.dur), t);
    }

    return { play, stop, render, mount };
})();

const WordAnimations = {
    data: WORD_ANIMATION_DATA,
    state: { cat: 'prep', currentId: null },
    audioEl: null,
    _tabsBound: false,
    _gridBound: false,

    show() {
        this.hideWordScreens();
        const screen = document.getElementById('wordAnimScreen');
        if (screen) screen.style.display = 'flex';
        this.bindTabs();
        this.selectCategory('prep', { silent: true });
        this.bindSpeak();
    },

    hideWordScreens() {
        ['wordGameStartScreen', 'wordListViewScreen', 'wordGameScreen', 'wordGameResultScreen'].forEach(id => {
            const el = document.getElementById(id);
            if (el) el.style.display = 'none';
        });
    },

    bindTabs() {
        if (this._tabsBound) return;
        this._tabsBound = true;
        document.querySelectorAll('.anim-tab').forEach(tab => {
            tab.addEventListener('click', () => {
                this.selectCategory(tab.dataset.cat || 'prep');
            });
        });
    },

    bindSpeak() {
        const btn = document.getElementById('animSpeakBtn');
        if (btn && !btn.dataset.bound) {
            btn.dataset.bound = '1';
            btn.addEventListener('click', () => this.playSound());
        }
    },

    items(cat) {
        return this.data[cat || this.state.cat] || [];
    },

    currentItem() {
        return this.items().find(item => item.id === this.state.currentId) || null;
    },

    selectCategory(cat, opts = {}) {
        const list = this.data[cat] ? cat : 'prep';
        this.state.cat = list;
        const stage = document.getElementById('animStage');
        if (stage) stage.dataset.cat = list;
        document.querySelectorAll('.anim-tab').forEach(tab => {
            tab.classList.toggle('active', tab.dataset.cat === list);
        });
        this.renderGrid();
        const first = this.items()[0];
        if (first) this.selectWord(first.id, { playSound: !opts.silent });
    },

    renderGrid() {
        const grid = document.getElementById('animWordGrid');
        if (!grid) return;
        grid.innerHTML = this.items().map(item => `
            <button class="anim-word-card${item.id === this.state.currentId ? ' active' : ''}" data-id="${this.escapeAttr(item.id)}">
                <span class="anim-card-en">${this.escapeHtml(item.en)}</span>
                <span class="anim-card-zh">${this.escapeHtml(item.zh)}</span>
            </button>
        `).join('');
        if (!this._gridBound) {
            this._gridBound = true;
            grid.addEventListener('click', e => {
                const card = e.target && e.target.closest ? e.target.closest('.anim-word-card') : null;
                if (!card) return;
                this.selectWord(card.dataset.id);
            });
        }
    },

    updateActiveCard() {
        const grid = document.getElementById('animWordGrid');
        if (!grid) return;
        grid.querySelectorAll('.anim-word-card').forEach(card => {
            card.classList.toggle('active', card.dataset.id === this.state.currentId);
        });
    },

    selectWord(id, opts = {}) {
        const item = this.items().find(entry => entry.id === id);
        if (!item) return;
        this.state.currentId = item.id;
        const wordEl = document.getElementById('animWord');
        const zhEl = document.getElementById('animZh');
        const stage = document.getElementById('animStage');
        if (wordEl) wordEl.textContent = item.en;
        if (zhEl) zhEl.textContent = item.zh;
        if (stage) stage.dataset.anim = item.id;
        this.updateActiveCard();
        this.playAnimation();
        if (opts.playSound !== false) this.playSound();
    },

    playAnimation() {
        WordAnimScene.play(this.state.currentId);
    },

    replay() {
        if (!this.currentItem()) return;
        this.playAnimation();
        this.playSound();
    },

    playSound() {
        const item = this.currentItem();
        if (!item) return;
        const src = `audio/anims/${item.id}.mp3`;
        try {
            if (!this.audioEl) this.audioEl = new Audio();
            const el = this.audioEl;
            el.onerror = () => this.fallbackSpeak(item.en);
            el.pause();
            el.currentTime = 0;
            el.src = src;
            const p = el.play();
            if (p && typeof p.catch === 'function') {
                p.catch(() => this.fallbackSpeak(item.en));
            }
        } catch (e) {
            this.fallbackSpeak(item.en);
        }
    },

    fallbackSpeak(text) {
        try {
            if (!window.speechSynthesis || !text) return;
            window.speechSynthesis.cancel();
            const utterance = new SpeechSynthesisUtterance(text);
            utterance.lang = 'en-GB';
            utterance.rate = 0.85;
            window.speechSynthesis.speak(utterance);
        } catch (e) { /* ignore */ }
    },

    stop() {
        WordAnimScene.stop();
        if (this.audioEl) {
            try {
                this.audioEl.pause();
                this.audioEl.currentTime = 0;
            } catch (e) { /* ignore */ }
        }
        if (window.speechSynthesis) {
            try { window.speechSynthesis.cancel(); } catch (e) { /* ignore */ }
        }
    },

    escapeHtml(s) {
        return String(s).replace(/[&<>"']/g, c => ({
            '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
        }[c]));
    },

    escapeAttr(s) {
        return this.escapeHtml(s);
    }
};

function openWordAnimations() {
    WordAnimations.show();
}

function replayWordAnimation() {
    WordAnimations.replay();
}
