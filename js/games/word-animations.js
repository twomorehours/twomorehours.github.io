// 动画词典：常用位置介词 + 常用动作
// kw：可选的同义/近义关键词，搜索时也能命中
const WORD_ANIMATION_DATA = {
    prep: [
        { id: 'in', en: 'in', zh: '在……里面' },
        { id: 'on', en: 'on', zh: '在……上面' },
        { id: 'under', en: 'under', zh: '在……下面', kw: ['下方', '底下'] },
        { id: 'behind', en: 'behind', zh: '在……后面' },
        { id: 'in-front-of', en: 'in front of', zh: '在……前面' },
        { id: 'next-to', en: 'next to', zh: '在……旁边', kw: ['身边'] },
        { id: 'between', en: 'between', zh: '在……之间', kw: ['中间'] },
        { id: 'over', en: 'over', zh: '在……上方', kw: ['上面', '正上方'] },
        { id: 'near', en: 'near', zh: '在……附近', kw: ['靠近', '不远处'] },
        { id: 'across', en: 'across', zh: '穿过', kw: ['横穿', '横过'] },
        { id: 'through', en: 'through', zh: '穿过', kw: ['从……穿过', '透过'] },
        { id: 'along', en: 'along', zh: '沿着；顺着', kw: ['沿', '顺着'] },
        { id: 'around', en: 'around', zh: '围绕；环绕', kw: ['绕', '环绕', '围着'] },
        { id: 'past', en: 'past', zh: '经过', kw: ['路过'] },
        { id: 'towards', en: 'towards', zh: '向；朝', kw: ['朝着', '走向'] },
        { id: 'left', en: 'left', zh: '左边', kw: ['左侧', '左面'] },
        { id: 'right', en: 'right', zh: '右边', kw: ['右侧', '右面'] }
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
        { id: 'swim', en: 'swim', zh: '游泳' },
        { id: 'read', en: 'read', zh: '阅读', kw: ['读书', '看书'] },
        { id: 'write', en: 'write', zh: '写字', kw: ['书写', '写'] },
        { id: 'sing', en: 'sing', zh: '唱歌', kw: ['唱'] },
        { id: 'dance', en: 'dance', zh: '跳舞' },
        { id: 'draw', en: 'draw', zh: '画', kw: ['画画', '绘画'] },
        { id: 'count', en: 'count', zh: '数数', kw: ['数'] },
        { id: 'clap', en: 'clap', zh: '鼓掌', kw: ['拍手'] },
        { id: 'nod', en: 'nod', zh: '点头' },
        { id: 'laugh', en: 'laugh', zh: '大笑', kw: ['笑'] },
        { id: 'cry', en: 'cry', zh: '哭泣', kw: ['哭', '流泪'] },
        { id: 'think', en: 'think', zh: '思考', kw: ['想', '动脑筋'] },
        { id: 'skip', en: 'skip', zh: '跳绳' },
        { id: 'ride-a-bike', en: 'ride a bike', zh: '骑自行车', kw: ['骑车', '单车'] },
        { id: 'fly-a-kite', en: 'fly a kite', zh: '放风筝', kw: ['风筝'] },
        { id: 'play-football', en: 'play football', zh: '踢足球', kw: ['足球'] },
        { id: 'play-basketball', en: 'play basketball', zh: '打篮球', kw: ['篮球', '投篮'] },
        { id: 'get-up', en: 'get up', zh: '起床', kw: ['起来', '醒来'] },
        { id: 'brush-my-teeth', en: 'brush my teeth', zh: '刷牙', kw: ['牙刷'] },
        { id: 'come', en: 'come', zh: '来', kw: ['过来', '到来'] },
        { id: 'put', en: 'put', zh: '放', kw: ['放下', '放进'] },
        { id: 'take-a-photo', en: 'take a photo', zh: '拍照', kw: ['照相', '照片'] },
        { id: 'look-at', en: 'look at', zh: '看；看向', kw: ['看着', '瞧'] },
        { id: 'wash-my-face', en: 'wash my face', zh: '洗脸', kw: ['洗手', '洗脸'] },
        { id: 'do-exercise', en: 'do exercise', zh: '锻炼', kw: ['做运动', '运动', '仰卧起坐'] },
        { id: 'go-out', en: 'go out', zh: '出去', kw: ['出门', '外出'] },
        { id: 'see', en: 'see', zh: '看见', kw: ['看到', '见到'] },
        { id: 'watch-tv', en: 'watch TV', zh: '看电视', kw: ['电视'] },
        { id: 'talk', en: 'talk', zh: '交谈；谈论', kw: ['聊天', '说话'] },
        { id: 'say', en: 'say', zh: '说', kw: ['说出', '讲话'] },
        { id: 'ask', en: 'ask', zh: '问', kw: ['提问', '询问'] },
        { id: 'answer', en: 'answer', zh: '回答', kw: ['答案', '答复'] },
        { id: 'row-a-boat', en: 'row a boat', zh: '划船', kw: ['划桨', '小船'] },
        { id: 'tell-a-story', en: 'tell a story', zh: '讲故事', kw: ['故事', '讲述'] },
        { id: 'look-at-the-blackboard', en: 'look at the blackboard', zh: '看黑板', kw: ['黑板', '看'] },
        { id: 'blow', en: 'blow', zh: '吹', kw: ['吹气', '吹灭', '吹蜡烛', '生日'] },
        { id: 'carry', en: 'carry', zh: '搬；提；拿', kw: ['搬', '提', '拿', '抱', '搬运', '背'] }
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
    const FINGERS = [[-40, 10], [-20, 12], [0, 12], [20, 11], [40, 9]];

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

    // 双骨 IK（腿）：髋到脚的方向 → 大腿摆角与膝盖弯曲角。膝盖朝前，所以偏转方向和手臂相反
    function ikLeg(dx, dy) {
        const d = clamp(Math.hypot(dx, dy), 2, TH + SH - 0.5);
        const dir = Math.atan2(-dx, dy) * 180 / Math.PI;
        const cosT = clamp((TH * TH + SH * SH - d * d) / (2 * TH * SH), -1, 1);
        const bend = 180 - Math.acos(cosT) * 180 / Math.PI;
        const b = bend * Math.PI / 180;
        const phi = Math.atan2(SH * Math.sin(b), TH + SH * Math.cos(b)) * 180 / Math.PI;
        return [-dir + phi, bend];
    }

    // 站立姿态（朝右）。角度约定：向前摆为正，肘/膝弯曲为正
    const STAND = (x = 120, facing = 1) => ({
        x, y: HIP_Y, rot: 0, facing, lean: 0, head: 0,
        aF: [10, 8], aB: [-10, 8], lF: [3, 0], lB: [-3, 0], face: 'open'
    });
    // 坐在椅子上的姿态：背朝右、面朝左，大腿放平、小腿垂下，屁股落在座面上、鞋底也踩到地面
    const SIT = (x = 244) => plant({ ...STAND(x, -1), lean: 6, lF: [90, 90], lB: [86, 80] });

    // 步态：两腿反相，手臂与同侧腿反向。t 为时间，period 为一个步态周期
    function gait(p, t, period, A, B, armA, armBend, bob) {
        const ph = (((t / period) % 1) + 1) % 1, a = ph * TAU;
        const s = Math.sin(a), c = Math.cos(a);
        p.lF = [A * s, B * Math.max(0, c)];
        p.lB = [-A * s, B * Math.max(0, -c)];
        p.aF = [-armA * s, armBend];
        p.aB = [armA * s, armBend];
        plant(p);          // 鞋底贴地：身体跟着腿的角度自然起伏（bob 参数已由 plant 取代）
    }

    // 鞋底（椭圆 + 描边前的中心线）到髋关节的垂直距离。腿的旋转约定同 setPose：
    // 大腿 rotate(-l[0])，小腿相对再 rotate(l[1])，鞋再随小腿旋转。
    function soleBottom(p, front) {
        const L = front ? p.lF : p.lB;
        const a = L[0] * Math.PI / 180, b = L[1] * Math.PI / 180;
        const ay = TH * Math.cos(a) + SH * Math.cos(a - b);
        const r = -a + b;
        const cy = 3 * Math.sin(r) - 3 * Math.cos(r);
        const ry = Math.sqrt(Math.pow(8.5 * Math.sin(r), 2) + Math.pow(4.5 * Math.cos(r), 2));
        return ay + cy + ry;
    }

    // 按鞋底最高（最低？取两只脚里更靠下的那只）把姿态落到地面。gy 不传时用 p.gy（路径 / 绕圈的地面线），
    // 再往下 1.5px 就是站立时的鞋底基线，与 STAND 一致。
    function plant(p, gy) {
        const floor = gy == null ? (p.gy == null ? GROUND : p.gy) + 1.5 : gy;
        p.y = floor - Math.max(soleBottom(p, true), soleBottom(p, false));
        return p;
    }

    // 在两个姿态之间按比例混合（表情、朝向这类离散字段取前一个的）
    function mixPose(a, b, u) {
        const out = {};
        for (const k in a) {
            const x = a[k], y = b[k];
            out[k] = Array.isArray(x) ? x.map((v, i) => lerp(v, y[i], u))
                : (typeof x === 'number' && !DISCRETE[k] ? lerp(x, y, u) : x);
        }
        return out;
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
        buildBook();
        buildDesk();
        buildPencil();
        buildEasel();
        buildBrush();
        buildBike();
        buildKite();
        buildBalls();
        buildHoop();
        buildToothbrush();
        buildCamera();
        buildButterfly();
        buildWashBasin();
        buildMat();
        buildTV();
        buildBoat();
        buildBlackboard();
        buildFriend();
        buildRainbow();
        buildRoad();
        buildTrail();
        buildLog();
        buildCake();
        buildParcel();
        buildFx();
        buildBubbles();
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
        // 大笑：眯眼 + 咧开的大嘴 + 舌头
        eyeArcs(face('laugh'), true);
        el('path', { d: 'M-1 -12 Q6 -1 13 -12 Z', fill: '#d64545', stroke: OUTLINE, 'stroke-width': 2, 'stroke-linejoin': 'round' }, R.faces.laugh);
        el('path', { d: 'M3 -6 Q6 -2.5 9 -6 Z', fill: '#ff9b9b' }, R.faces.laugh);
        // 哭：∩ 形的闭眼 + 八字眉 + 撇嘴 + 挂着的泪珠
        el('path', { ...STROKE_FACE, d: 'M4 -17 Q7 -20.5 10 -17 M-6 -17 Q-3 -20.5 0 -17 M2.5 -21.5 L10 -22.5 M-6.5 -22.5 L-1 -21.5' }, face('cry'));
        el('path', { ...STROKE_FACE, d: 'M1 -6.5 Q6 -11.5 11 -6.5' }, R.faces.cry);
        el('ellipse', { cx: 10.5, cy: -14.5, rx: 1.8, ry: 2.6, fill: '#7cc4f5' }, R.faces.cry);
        // 思考：眼睛往上看，嘴抿成一条线，一边眉毛挑起
        el('circle', { cx: 7, cy: -20, r: 2.4, fill: '#3d425f' }, face('think'));
        el('circle', { cx: -3, cy: -20, r: 2.2, fill: '#3d425f' }, R.faces.think);
        el('path', { ...STROKE_FACE, d: 'M4 -9 L9 -9.3 M2 -24 L11 -23' }, R.faces.think);
        // 唱歌：眯眼 + 张圆的嘴
        eyeArcs(face('sing'), true);
        el('ellipse', { cx: 6, cy: -8, rx: 3.8, ry: 4.8, fill: '#d64545', stroke: OUTLINE, 'stroke-width': 2 }, R.faces.sing);
        // 刷牙：抿着嘴，一边腮帮子鼓起来
        el('circle', { cx: 10.5, cy: -11, r: 4.2, fill: '#f8cfae', stroke: OUTLINE, 'stroke-width': 1.6 }, face('brush'));
        eyes(R.faces.brush);
        el('path', { ...STROKE_FACE, d: 'M2 -9 L9 -9' }, R.faces.brush);
        const armF = seg(R.torso, U, 6, SHIRT), foreF = seg(armF.next, F, 5.5, SKIN);
        R.handF = hand(foreF.next);
        // 数数用的手掌：平时隐藏，count 时替换掉前手的圆圈。手指以指根为轴 can fold
        R.fingers = g(foreF.next, { display: 'none' });
        el('circle', { cx: 0, cy: 1, r: 5.5, fill: SKIN, stroke: OUTLINE, 'stroke-width': 2.2 }, R.fingers);
        R.fingerNodes = FINGERS.map(([deg, len]) => {
            const f = g(R.fingers, { transform: `rotate(${deg})` });
            el('line', { x1: 0, y1: 2, x2: 0, y2: 2 + len, stroke: OUTLINE, 'stroke-width': 5.4, 'stroke-linecap': 'round' }, f);
            el('line', { x1: 0, y1: 2, x2: 0, y2: 2 + len, stroke: SKIN, 'stroke-width': 3, 'stroke-linecap': 'round' }, f);
            return f;
        });
        PARTS.fingers = [R.fingers];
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
        // 影子跟着脚下的地面线（gy：绕圈 / 沿小路走时地面线会变）；跳起来时影子变小变淡
        const gy = p.gy == null ? GROUND : p.gy;
        const air = Math.max(0, gy - (p.y + 56));
        set(R.charShadow, 'transform', `translate(${f(p.x + (p.rot ? 28 : 0))} ${f(gy)}) scale(${Math.max(0.35, 1 - air / 160).toFixed(2)} 1)`);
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
    // 头部局部坐标 → 世界坐标（考虑抬头/低头与身体前倾）
    function headWorld(p, lx, ly) {
        let [hx, hy] = rot(lx, ly, p.head || 0);
        [hx, hy] = rot(hx, hy - 54, p.lean || 0);
        hx *= p.facing;
        if (p.rot) [hx, hy] = rot(hx, hy, p.rot);
        return [p.x + hx, p.y + hy];
    }
    // 让腿部伸向世界坐标里的某个点（骑车踩踏板用）
    function aimLegWorld(p, front, wx, wy) {
        let lx = wx - p.x, ly = wy - p.y;
        if (p.rot) [lx, ly] = rot(lx, ly, -p.rot);
        const ang = ikLeg(lx * p.facing, ly);
        if (front) p.lF = ang; else p.lB = ang;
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

    // ---------- 书本（read） ----------
    // 原点在书脊底端；左右两页摊开，R.bookPage 用来表现翻页
    function buildBook() {
        const b = g(R.propsFront);
        el('path', { d: 'M0 2 L-24 -5 L-24 -29 L0 -22 L24 -29 L24 -5 Z', fill: '#4f7cac', stroke: OUTLINE, 'stroke-width': 2.5, 'stroke-linejoin': 'round' }, b);
        el('path', { d: 'M0 0 Q-11 -9 -22 -6 L-22 -30 Q-11 -33 0 -22 Z', fill: '#fffdf7', stroke: OUTLINE, 'stroke-width': 2, 'stroke-linejoin': 'round' }, b);
        el('path', { d: 'M0 0 Q11 -9 22 -6 L22 -30 Q11 -33 0 -22 Z', fill: '#fff8ea', stroke: OUTLINE, 'stroke-width': 2, 'stroke-linejoin': 'round' }, b);
        // 书页上的几行小字纹路
        [[-18, -23, -5, -21], [-18, -17, -5, -15], [-18, -11, -7, -9],
         [5, -21, 18, -23], [5, -15, 18, -17], [7, -9, 18, -11]].forEach(([x1, y1, x2, y2]) =>
            el('line', { x1, y1, x2, y2, stroke: '#b8a994', 'stroke-width': 1.5, 'stroke-linecap': 'round' }, b));
        R.bookPage = el('path', { d: '', fill: '#fffdf7', stroke: OUTLINE, 'stroke-width': 1.8, 'stroke-linejoin': 'round', opacity: 0 }, b);
        R.book = b;
        PARTS.book = [b];
    }
    // 翻页形状：phi 从 0（右页）翻到 1（左页）
    function pagePath(phi) {
        const a = phi * Math.PI, c = Math.cos(a), s = Math.sin(a);
        const ex = 22 * c, ey = -6 - 7 * s, ty = -30 - 7 * s;
        const mx = 11 * c, my = -9 - 10 * s, mty = -33 - 10 * s;
        return `M0 0 Q${mx.toFixed(1)} ${my.toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)} L${ex.toFixed(1)} ${ty.toFixed(1)} Q${mx.toFixed(1)} ${mty.toFixed(1)} 0 -22 Z`;
    }

    // ---------- 书桌与铅笔（write） ----------
    function buildDesk() {
        const d = g(R.propsBack);
        const leg = { fill: '#b8864f', stroke: OUTLINE, 'stroke-width': 2.5 };
        el('rect', { x: 242, y: 154, width: 8, height: GROUND - 154, ...leg }, d);
        el('rect', { x: 326, y: 154, width: 8, height: GROUND - 154, ...leg }, d);
        el('rect', { x: 236, y: 146, width: 104, height: 9, rx: 2, fill: '#e6bb80', stroke: OUTLINE, 'stroke-width': 2.5 }, d);
        // 摊在桌上的白纸（略微斜切显得立体）
        el('polygon', { points: '240,146 284,146 290,136 246,136', fill: '#fffdf9', stroke: OUTLINE, 'stroke-width': 2, 'stroke-linejoin': 'round' }, d);
        R.writeLines = [0, 1, 2].map(i => el('path', {
            d: `M247 ${(138.6 + i * 2.4).toFixed(1)} q3 -1.4 6 0 t6 0 t6 0 t6 0`,
            fill: 'none', stroke: '#4a539e', 'stroke-width': 1.7, 'stroke-linecap': 'round',
            pathLength: 100, 'stroke-dasharray': 100, 'stroke-dashoffset': 100
        }, d));
        PARTS.desk = [d, shadow(R.shadows, 288, 56, 6, 0.14)];
    }
    function buildPencil() {
        // 笔尖在原点 (0,0)，笔杆向左上方延伸（放 propsFront 避免写左侧时被手臂遮挡）
        const p = g(R.propsFront), inner = g(p, { transform: 'rotate(-30)' });
        el('polygon', { points: '0,0 -3.2,-7 3.2,-7', fill: '#f4d3a1', stroke: OUTLINE, 'stroke-width': 1.6, 'stroke-linejoin': 'round' }, inner);
        el('polygon', { points: '0,0 -1.3,-3 1.3,-3', fill: '#3d425f' }, inner);
        el('rect', { x: -3.2, y: -27, width: 6.4, height: 20, fill: '#f6c445', stroke: OUTLINE, 'stroke-width': 1.8 }, inner);
        el('rect', { x: -3.2, y: -31, width: 6.4, height: 4.5, rx: 1.2, fill: '#f28b82', stroke: OUTLINE, 'stroke-width': 1.6 }, inner);
        R.pencil = p;
        PARTS.pencil = [p];
    }

    // ---------- 画架与画笔（draw） ----------
    function buildEasel() {
        const e = g(R.propsBack);
        const leg = { stroke: OUTLINE, 'stroke-width': 7.5, 'stroke-linecap': 'round' };
        const legIn = { stroke: '#b8864f', 'stroke-width': 3.5, 'stroke-linecap': 'round' };
        // 三脚架
        [[276, 72, 246, GROUND], [276, 72, 306, GROUND], [276, 72, 290, 200]].forEach(([x1, y1, x2, y2]) => {
            el('line', { x1, y1, x2, y2, ...leg }, e);
            el('line', { x1, y1, x2, y2, ...legIn }, e);
        });
        // 画板与托架
        el('rect', { x: 236, y: 80, width: 80, height: 74, rx: 3, fill: '#fffdf7', stroke: OUTLINE, 'stroke-width': 3 }, e);
        el('rect', { x: 232, y: 151, width: 88, height: 7, rx: 2, fill: '#c9955a', stroke: OUTLINE, 'stroke-width': 2.5 }, e);
        // 画出来的太阳：先画圆，再一笔笔画 8 条光芒
        R.sunFill = el('circle', { cx: 276, cy: 116, r: 9.5, fill: '#ffd66b', opacity: 0 }, e);
        R.sunCircle = el('circle', { cx: 276, cy: 116, r: 10, fill: 'none', stroke: '#f59e0b', 'stroke-width': 2.8,
            transform: 'rotate(-90 276 116)',
            pathLength: 100, 'stroke-dasharray': 100, 'stroke-dashoffset': 100 }, e);
        R.sunRays = Array.from({ length: 8 }, (_, i) => {
            const a = i * Math.PI / 4, c = Math.cos(a), s = Math.sin(a);
            return el('line', {
                x1: (276 + 13.5 * c).toFixed(1), y1: (116 + 13.5 * s).toFixed(1),
                x2: (276 + 20 * c).toFixed(1), y2: (116 + 20 * s).toFixed(1),
                stroke: '#f59e0b', 'stroke-width': 2.6, 'stroke-linecap': 'round',
                pathLength: 100, 'stroke-dasharray': 100, 'stroke-dashoffset': 100
            }, e);
        });
        PARTS.easel = [e, shadow(R.shadows, 276, 42, 6, 0.14)];
    }
    function buildBrush() {
        // 笔尖在原点 (0,0)，笔杆向左下方延伸，方便从画板左侧握持作画
        const b = g(R.propsBack), inner = g(b, { transform: 'rotate(-22)' });
        el('path', { d: 'M0 0 Q-5 -3.5 -9 -2 L-9 2 Q-5 3.5 0 0 Z', fill: '#f59e0b', stroke: OUTLINE, 'stroke-width': 1.6, 'stroke-linejoin': 'round' }, inner);
        el('rect', { x: -13, y: -2.4, width: 4, height: 4.8, fill: '#cbd5e1', stroke: OUTLINE, 'stroke-width': 1.5 }, inner);
        el('rect', { x: -33, y: -2.6, width: 20, height: 5.2, rx: 2, fill: '#8a5a33', stroke: OUTLINE, 'stroke-width': 1.8 }, inner);
        R.brush = b;
        PARTS.brush = [b];
    }

    // ---------- 自行车（ride-a-bike） ----------
    // 轮半径 21.22（周长 = 400/3），2 秒滚 400px 正好转满 3 圈、无缝循环
    const BIKE_R = 21.22;
    function buildBike() {
        const b = g(R.propsBack), wy = GROUND - BIKE_R;
        const makeWheel = cx => {
            const w = g(b, { transform: `translate(${cx} ${wy.toFixed(1)})` });
            el('circle', { r: BIKE_R, fill: 'none', stroke: '#3d425f', 'stroke-width': 4.5 }, w);
            el('circle', { r: BIKE_R - 2.6, fill: 'none', stroke: '#e2e8f0', 'stroke-width': 1.4 }, w);
            const sp = g(w);
            for (let i = 0; i < 6; i++) {
                const a = i * Math.PI / 3;
                el('line', { x1: 0, y1: 0, x2: ((BIKE_R - 3) * Math.cos(a)).toFixed(1), y2: ((BIKE_R - 3) * Math.sin(a)).toFixed(1),
                    stroke: '#94a3b8', 'stroke-width': 1.4 }, sp);
            }
            el('circle', { r: 3.2, fill: '#64748b', stroke: OUTLINE, 'stroke-width': 1.5 }, w);
            return sp;
        };
        R.spokes = [makeWheel(0), makeWheel(76)];
        // 车架（亮红色，与小人蓝衣区分）
        el('path', { d: `M0 ${wy.toFixed(1)} L22 152 L62 142 L76 ${wy.toFixed(1)} M0 ${wy.toFixed(1)} L32 186 L65 154 M20 145 L32 186`,
            fill: 'none', stroke: '#e04b4b', 'stroke-width': 3.8, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, b);
        // 车把与车座
        el('path', { d: 'M62 142 L58 124 L48 124', fill: 'none', stroke: '#475569', 'stroke-width': 3.5, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, b);
        el('line', { x1: 46, y1: 124, x2: 54, y2: 124, stroke: OUTLINE, 'stroke-width': 5, 'stroke-linecap': 'round' }, b);
        el('ellipse', { cx: 18, cy: 144, rx: 9, ry: 3.4, fill: OUTLINE }, b);
        // 曲柄和双侧脚踏（后踏板在后、前踏板在前，随角度转动）
        el('circle', { cx: 32, cy: 186, r: 5.5, fill: '#cbd5e1', stroke: OUTLINE, 'stroke-width': 1.8 }, b);
        R.pedals = [0, 1].map(() => {
            const p = g(b);
            el('line', { x1: 32, y1: 186, x2: 32, y2: 186, stroke: '#475569', 'stroke-width': 2.6, 'stroke-linecap': 'round' }, p);
            el('rect', { x: 0, y: 0, width: 9, height: 3.2, rx: 1.2, fill: OUTLINE }, p);
            return p;
        });
        R.bike = b;
        R.bikeShadow = shadow(R.shadows, 38, 56, 6, 0.16);
        PARTS.bike = [b, R.bikeShadow];
    }
    function setBike(t, bx) {
        set(R.bike, 'transform', `translate(${bx.toFixed(1)} 0)`);
        set(R.bikeShadow, 'transform', `translate(${bx.toFixed(1)} 0)`);
        const deg = (200 * t / BIKE_R) * 180 / Math.PI;
        R.spokes.forEach(sp => set(sp, 'transform', `rotate(${deg.toFixed(1)})`));
        const crank = t * TAU;                        // 1 秒一圈，2 秒两整圈
        const pts = [0, Math.PI].map(off => [32 + 10 * Math.cos(crank + off), 186 + 10 * Math.sin(crank + off)]);
        pts.forEach(([px, py], i) => {
            const [arm, pad] = R.pedals[i].children;
            set(arm, 'x2', px.toFixed(1)); set(arm, 'y2', py.toFixed(1));
            set(pad, 'x', (px - 4.5).toFixed(1)); set(pad, 'y', (py - 1.6).toFixed(1));
        });
        return pts.map(([px, py]) => [bx + px, py]);
    }

    // ---------- 风筝与跳绳（fly-a-kite / skip） ----------
    function buildKite() {
        R.kiteString = el('path', { fill: 'none', stroke: '#64748b', 'stroke-width': 1.6, 'stroke-linecap': 'round' }, R.propsFront);
        const k = g(R.fx);
        el('path', { d: 'M0 24 Q-8 38 4 50 Q12 60 2 72', fill: 'none', stroke: '#f59e0b', 'stroke-width': 2.2, 'stroke-linecap': 'round' }, k);
        // 尾巴上的小蝴蝶结
        [[-3, 39], [6, 54]].forEach(([x, y]) =>
            el('polygon', { points: `${x - 4},${y - 2.5} ${x + 4},${y + 2.5} ${x + 4},${y - 2.5} ${x - 4},${y + 2.5}`, fill: '#ff7eb6', stroke: OUTLINE, 'stroke-width': 1.2 }, k));
        el('polygon', { points: '0,-22 16,0 0,25 -16,0', fill: '#ff6b6b', stroke: OUTLINE, 'stroke-width': 2.4, 'stroke-linejoin': 'round' }, k);
        el('polygon', { points: '0,-22 16,0 0,0', fill: '#ffd66b', opacity: 0.9 }, k);
        el('polygon', { points: '0,0 -16,0 0,25', fill: '#ffd66b', opacity: 0.9 }, k);
        el('line', { x1: 0, y1: -22, x2: 0, y2: 25, stroke: OUTLINE, 'stroke-width': 1.6 }, k);
        el('line', { x1: -16, y1: 0, x2: 16, y2: 0, stroke: OUTLINE, 'stroke-width': 1.6 }, k);
        R.kite = k;
        PARTS.kite = [k, R.kiteString];
        R.skipRope = el('path', { fill: 'none', stroke: '#f59e0b', 'stroke-width': 3, 'stroke-linecap': 'round' }, R.propsFront);
        PARTS.skipRope = [R.skipRope];
    }

    // ---------- 足球与篮球（play-football / play-basketball） ----------
    function makeSportBall(r, fill, stroke, drawSeams) {
        const root = g(R.propsFront), spin = g(root);
        el('circle', { r, fill, stroke, 'stroke-width': 2.2 }, spin);
        drawSeams(spin, r);
        const sh = shadow(R.shadows, 0, r * 0.95, 4, 0.22);
        return { root, spin, sh };
    }
    function buildBalls() {
        R.fball = makeSportBall(11, '#fff', OUTLINE, (sp, r) => {
            el('polygon', { points: '0,-4.5 4.3,-1.4 2.6,3.6 -2.6,3.6 -4.3,-1.4', fill: '#2d3142' }, sp);
            [[0, -4.5, 0, -r], [4.3, -1.4, r * 0.92, -3.5], [2.6, 3.6, r * 0.65, r * 0.72],
             [-2.6, 3.6, -r * 0.65, r * 0.72], [-4.3, -1.4, -r * 0.92, -3.5]].forEach(([x1, y1, x2, y2]) =>
                el('line', { x1, y1, x2, y2, stroke: '#2d3142', 'stroke-width': 1.5 }, sp));
        });
        PARTS.fball = [R.fball.root, R.fball.sh];
        R.bball = makeSportBall(12, '#ea7b29', '#7c320c', (sp, r) => {
            el('line', { x1: -r, y1: 0, x2: r, y2: 0, stroke: '#7c320c', 'stroke-width': 1.6 }, sp);
            el('line', { x1: 0, y1: -r, x2: 0, y2: r, stroke: '#7c320c', 'stroke-width': 1.6 }, sp);
            el('path', { d: `M${(-r * 0.62).toFixed(1)} ${(-r * 0.78).toFixed(1)} Q-3 0 ${(-r * 0.62).toFixed(1)} ${(r * 0.78).toFixed(1)}`,
                fill: 'none', stroke: '#7c320c', 'stroke-width': 1.5 }, sp);
            el('path', { d: `M${(r * 0.62).toFixed(1)} ${(-r * 0.78).toFixed(1)} Q3 0 ${(r * 0.62).toFixed(1)} ${(r * 0.78).toFixed(1)}`,
                fill: 'none', stroke: '#7c320c', 'stroke-width': 1.5 }, sp);
        });
        PARTS.bball = [R.bball.root, R.bball.sh];
    }
    function placeBall(b, x, y, o = {}) {
        const s = o.scale || 1;
        const layer = R[o.layer || 'propsFront'];
        if (b.root.parentNode !== layer) layer.appendChild(b.root);
        set(b.root, 'transform', `translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${(s * (o.sx || 1)).toFixed(3)} ${(s * (o.sy || 1)).toFixed(3)})`);
        set(b.spin, 'transform', `rotate(${(o.spin || 0).toFixed(0)})`);
        const gy = o.gy == null ? GROUND : o.gy, h = Math.max(0, gy - y);
        set(b.sh, 'transform', `translate(${x.toFixed(1)} ${gy.toFixed(1)}) scale(${(s * (1 - Math.min(h / 220, 0.5))).toFixed(3)} 1)`);
        set(b.sh, 'opacity', ((o.shadow == null ? 1 : o.shadow) * Math.max(0.2, 1 - h / 150)).toFixed(2));
    }

    // ---------- 篮筐（play-basketball） ----------
    // 篮板在 propsBack，篮圈与球网在 propsFront，这样球可以穿过球网落下
    function buildHoop() {
        const back = g(R.propsBack), front = g(R.propsFront);
        el('rect', { x: 352, y: 66, width: 7, height: GROUND - 66, rx: 2, fill: '#94a3b8', stroke: OUTLINE, 'stroke-width': 2.5 }, back);
        el('rect', { x: 342, y: 62, width: 10, height: 50, rx: 2, fill: '#fff', stroke: OUTLINE, 'stroke-width': 2.5 }, back);
        el('line', { x1: 342, y1: 82, x2: 342, y2: 100, stroke: '#e04b4b', 'stroke-width': 3 }, back);
        // 球网（白色斜格）+ 橙色篮圈
        const net = ['M318 104 L323 128', 'M325 104 L328 128', 'M333 104 L333 128', 'M340 104 L337 128',
            'M320 112 L339 112', 'M322 120 L338 120', 'M323 127 L337 127'];
        net.forEach(d => el('path', { d, stroke: '#fff', 'stroke-width': 1.8, 'stroke-linecap': 'round', opacity: 0.92 }, front));
        el('line', { x1: 315, y1: 104, x2: 343, y2: 104, stroke: '#e04b4b', 'stroke-width': 4, 'stroke-linecap': 'round' }, front);
        PARTS.hoop = [back, front, shadow(R.shadows, 355, 16, 4.5, 0.16)];
    }

    // ---------- 牙刷（brush-my-teeth） ----------
    // 刷毛端在原点 (0,0)，刷柄向右下方延伸
    function buildToothbrush() {
        const tb = g(R.propsFront), inner = g(tb, { transform: 'rotate(28)' });
        el('rect', { x: -3, y: -5.5, width: 8, height: 4.5, rx: 1.5, fill: '#fff', stroke: OUTLINE, 'stroke-width': 1.4 }, inner);
        el('rect', { x: -3, y: -6.5, width: 8, height: 2.2, rx: 1, fill: '#7cc4f5' }, inner);
        el('rect', { x: -3.5, y: -1.5, width: 32, height: 4.5, rx: 2, fill: '#38bdf8', stroke: OUTLINE, 'stroke-width': 1.8 }, inner);
        R.toothbrush = tb;
        PARTS.toothbrush = [tb];
    }

    // ---------- 照相机（take a photo） ----------
    function buildCamera() {
        const c = g(R.propsFront);
        el('rect', { x: -22, y: -12, width: 36, height: 24, rx: 5, fill: '#3d425f', stroke: OUTLINE, 'stroke-width': 2.2 }, c);
        el('rect', { x: -16, y: -18, width: 13, height: 6, rx: 2, fill: '#ffe08a', stroke: OUTLINE, 'stroke-width': 1.6 }, c);
        el('circle', { cx: -8, cy: -5, r: 2.4, fill: '#ef4444' }, c);
        el('rect', { x: 13, y: -9, width: 10, height: 18, rx: 3, fill: '#64748b', stroke: OUTLINE, 'stroke-width': 2 }, c);
        el('circle', { cx: 21, cy: 0, r: 7.5, fill: '#bfdbfe', stroke: OUTLINE, 'stroke-width': 2 }, c);
        el('circle', { cx: 21, cy: 0, r: 4.4, fill: '#1e3a5f' }, c);
        el('circle', { cx: 18.5, cy: -2.5, r: 1.5, fill: '#fff', opacity: 0.7 }, c);
        R.camera = c;
        PARTS.camera = [c];
    }
    function cameraAt(x, y, rot = 0) {
        set(R.camera, 'transform', `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${rot.toFixed(1)})`);
    }

    // ---------- 蝴蝶（look at） ----------
    // 原点在身体中心，翅膀分组可以沿 x 方向收缩，表现扇动
    function buildButterfly() {
        const b = g(R.propsFront);
        const wingL = g(b), wingR = g(b);
        const wing = (parent, dir) => {
            el('path', { d: `M0 -2 Q${-24 * dir} -20 ${-20 * dir} 1 Q${-17 * dir} 14 ${-2 * dir} 6 Z`,
                fill: '#f9a8d4', stroke: OUTLINE, 'stroke-width': 1.8, 'stroke-linejoin': 'round' }, parent);
            el('path', { d: `M0 3 Q${-17 * dir} 15 ${-8 * dir} 18 Q${-2 * dir} 18 ${-1 * dir} 8 Z`,
                fill: '#fbcfe8', stroke: OUTLINE, 'stroke-width': 1.6, 'stroke-linejoin': 'round' }, parent);
            el('circle', { cx: -10 * dir, cy: 2, r: 2.4, fill: '#ec4899', opacity: 0.65 }, parent);
        };
        wing(wingL, -1); wing(wingR, 1);
        el('ellipse', { cx: 0, cy: 0, rx: 2.2, ry: 8.5, fill: '#4b3a2f', stroke: OUTLINE, 'stroke-width': 1.4 }, b);
        el('path', { d: 'M0 -8 Q-4 -15 -8 -17 M0 -8 Q4 -15 8 -17', fill: 'none', stroke: OUTLINE, 'stroke-width': 1.6, 'stroke-linecap': 'round' }, b);
        el('circle', { cx: -8, cy: -17, r: 1.6, fill: '#4b3a2f' }, b);
        el('circle', { cx: 8, cy: -17, r: 1.6, fill: '#4b3a2f' }, b);
        R.butterfly = b;
        R.bfWingL = wingL;
        R.bfWingR = wingR;
        PARTS.butterfly = [b];
    }
    function butterflyAt(x, y, flap = 1, s = 1) {
        set(R.butterfly, 'transform', `translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${s.toFixed(2)})`);
        set(R.bfWingL, 'transform', `scale(${flap.toFixed(2)} 1)`);
        set(R.bfWingR, 'transform', `scale(${flap.toFixed(2)} 1)`);
    }

    // ---------- 洗脸盆（wash my face） ----------
    function buildWashBasin() {
        const back = g(R.propsBack), front = g(R.propsFront);
        // 盆架
        el('rect', { x: 254, y: 194, width: 14, height: 18, rx: 2, fill: '#b8864f', stroke: OUTLINE, 'stroke-width': 2.2 }, back);
        el('rect', { x: 244, y: 190, width: 34, height: 5, rx: 2, fill: '#c9955a', stroke: OUTLINE, 'stroke-width': 2 }, back);
        // 盆身
        el('path', { d: 'M216 178 Q218 204 260 204 Q302 204 304 178 Z', fill: '#bfdbfe', stroke: OUTLINE, 'stroke-width': 2.6, 'stroke-linejoin': 'round' }, back);
        el('ellipse', { cx: 260, cy: 178, rx: 44, ry: 16, fill: '#e0f2fe', stroke: OUTLINE, 'stroke-width': 3 }, back);
        // 水龙头
        el('path', { d: 'M300 176 L300 122 Q300 110 288 110 L278 110', fill: 'none', stroke: '#64748b', 'stroke-width': 7, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, back);
        el('path', { d: 'M300 176 L300 122 Q300 110 288 110 L278 110', fill: 'none', stroke: '#cbd5e1', 'stroke-width': 2.6, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, back);
        el('path', { d: 'M278 110 L278 120', fill: 'none', stroke: '#64748b', 'stroke-width': 6, 'stroke-linecap': 'round' }, back);
        // 水面、水流、搭在盆边的毛巾
        R.washWater = el('ellipse', { cx: 260, cy: 178, rx: 39, ry: 12, fill: '#7cc4f5', opacity: 0.85 }, front);
        R.washStream = el('path', { d: 'M278 120 Q280 150 274 176', fill: 'none', stroke: '#7cc4f5', 'stroke-width': 4, 'stroke-linecap': 'round', opacity: 0 }, front);
        const towel = g(front);
        el('path', { d: 'M214 168 L227 166 L229 202 L216 204 Z', fill: '#f9a8d4', stroke: OUTLINE, 'stroke-width': 2, 'stroke-linejoin': 'round' }, towel);
        el('path', { d: 'M219 171 L222 199 M224 170 L226 201', fill: 'none', stroke: '#f472b6', 'stroke-width': 1.4, 'stroke-linecap': 'round' }, towel);
        PARTS.washBasin = [back, front];
    }

    // ---------- 运动垫（do exercise） ----------
    function buildMat() {
        R.mat = el('rect', { x: 130, y: 205, width: 150, height: 9, rx: 4, fill: '#a7f3d0', stroke: '#34d399', 'stroke-width': 2 }, R.ground);
        PARTS.mat = [R.mat];
    }

    // ---------- 电视机（watch TV） ----------
    function buildTV() {
        const back = g(R.propsBack), front = g(R.propsFront);
        // 电视柜
        el('rect', { x: 50, y: 168, width: 122, height: 8, rx: 3, fill: '#c98d4f', stroke: OUTLINE, 'stroke-width': 2.2 }, back);
        el('rect', { x: 62, y: 176, width: 8, height: 36, fill: '#8a5a33', stroke: OUTLINE, 'stroke-width': 2 }, back);
        el('rect', { x: 152, y: 176, width: 8, height: 36, fill: '#8a5a33', stroke: OUTLINE, 'stroke-width': 2 }, back);
        // 电视外壳
        el('rect', { x: 52, y: 82, width: 118, height: 88, rx: 8, fill: '#334155', stroke: OUTLINE, 'stroke-width': 3 }, back);
        el('rect', { x: 60, y: 90, width: 96, height: 72, rx: 3, fill: '#1e293b' }, back);
        el('path', { d: 'M92 82 L80 62 M116 82 L128 62', fill: 'none', stroke: '#94a3b8', 'stroke-width': 3, 'stroke-linecap': 'round' }, back);
        el('circle', { cx: 163, cy: 108, r: 4, fill: '#94a3b8' }, back);
        el('circle', { cx: 163, cy: 126, r: 4, fill: '#94a3b8' }, back);
        // 屏幕内容
        R.tvScreen = el('rect', { x: 62, y: 92, width: 92, height: 68, rx: 2, fill: '#bae6fd' }, front);
        R.tvSun = el('circle', { cx: 84, cy: 112, r: 9, fill: '#facc15' }, front);
        R.tvHill = el('path', { d: 'M62 150 Q88 130 114 150 L114 160 L62 160 Z', fill: '#86efac' }, front);
        R.tvStar = el('path', { d: 'M122 106 L125 114 L133 114 L127 119 L129 127 L122 122 L115 127 L117 119 L111 114 L119 114 Z',
            fill: '#fde68a', stroke: '#f59e0b', 'stroke-width': 1.2, 'stroke-linejoin': 'round' }, front);
        PARTS.tv = [back, front];
    }

    // ---------- 小木船（row a boat） ----------
    function buildBoat() {
        const back = g(R.propsBack), front = g(R.propsFront);
        el('path', { d: 'M138 164 Q200 192 262 164 L252 154 L148 154 Z', fill: '#92400e', stroke: OUTLINE, 'stroke-width': 2.4, 'stroke-linejoin': 'round' }, back);
        el('rect', { x: 166, y: 154, width: 68, height: 6, rx: 2, fill: '#c98d4f', stroke: OUTLINE, 'stroke-width': 2 }, back);
        el('rect', { x: 146, y: 158, width: 9, height: 12, rx: 2, fill: '#8a5a33', stroke: OUTLINE, 'stroke-width': 1.8 }, back);
        el('rect', { x: 246, y: 158, width: 9, height: 12, rx: 2, fill: '#8a5a33', stroke: OUTLINE, 'stroke-width': 1.8 }, back);
        el('path', { d: 'M134 164 Q200 206 266 164 L254 156 Q200 186 146 156 Z', fill: '#b45309', stroke: OUTLINE, 'stroke-width': 3, 'stroke-linejoin': 'round' }, front);
        el('path', { d: 'M134 164 Q200 206 266 164', fill: 'none', stroke: '#f59e0b', 'stroke-width': 4, 'stroke-linecap': 'round' }, front);
        R.boatBack = back;
        R.boatFront = front;
        // 船桨的局部原点在桨架（支点）：handle 朝船内，blade 朝船外
        R.oarPivots = [[150, 166], [250, 166]];
        R.oarHandles = [[34, -32], [-34, -32]];
        R.oars = [-1, 1].map(side => {
            const o = g(front);
            const hx = -side * 34, hy = -32;
            const bx = side * 58, by = 24;
            el('line', { x1: hx, y1: hy, x2: bx, y2: by, stroke: '#8b5e34', 'stroke-width': 5, 'stroke-linecap': 'round' }, o);
            el('circle', { cx: hx, cy: hy, r: 4.2, fill: '#8a5a33', stroke: OUTLINE, 'stroke-width': 1.8 }, o);
            el('ellipse', { cx: bx, cy: by, rx: 12, ry: 4.8, fill: '#d97706', stroke: OUTLINE, 'stroke-width': 2 }, o);
            return o;
        });
        PARTS.boat = [back, front];
    }

    // ---------- 黑板（look at the blackboard） ----------
    function buildBlackboard() {
        const back = g(R.propsBack), front = g(R.propsFront);
        el('rect', { x: 52, y: 150, width: 8, height: 62, fill: '#8a5a33', stroke: OUTLINE, 'stroke-width': 2.4 }, back);
        el('rect', { x: 174, y: 150, width: 8, height: 62, fill: '#8a5a33', stroke: OUTLINE, 'stroke-width': 2.4 }, back);
        el('rect', { x: 36, y: 54, width: 160, height: 102, rx: 4, fill: '#8a5a33', stroke: OUTLINE, 'stroke-width': 3 }, back);
        el('rect', { x: 44, y: 62, width: 144, height: 86, rx: 2, fill: '#2f5d50' }, back);
        el('rect', { x: 40, y: 156, width: 152, height: 7, rx: 2, fill: '#c98d4f', stroke: OUTLINE, 'stroke-width': 2.2 }, back);
        R.chalk = g(front);
        R.chalkStar = el('path', { d: 'M116 78 L121 92 L136 92 L124 101 L129 115 L116 106 L103 115 L108 101 L96 92 L111 92 Z',
            fill: 'none', stroke: '#f8fafc', 'stroke-width': 3.2, 'stroke-linejoin': 'round',
            pathLength: 100, 'stroke-dasharray': 100, 'stroke-dashoffset': 100, opacity: 0 }, R.chalk);
        R.chalkText = el('text', { x: 116, y: 140, 'text-anchor': 'middle', 'font-size': 20, 'font-weight': 700,
            fill: '#f8fafc', 'font-family': '-apple-system, sans-serif', opacity: 0, text: 'A B C' }, R.chalk);
        PARTS.blackboard = [back, front];
    }

    // ---------- 对话小伙伴（talk） ----------
    function buildFriend() {
        const f = g(R.propsFront, { transform: 'translate(320 212)' });
        // 朝左的小伙伴，和主角面对面聊天
        el('circle', { r: 16, cx: 0, cy: -110, fill: '#ffd7b5', stroke: OUTLINE, 'stroke-width': 3 }, f);
        el('path', { d: 'M-16 -116 Q-17 -131 0 -131 Q17 -131 16 -116 Q8 -123 0 -122 Q-8 -123 -16 -116 Z',
            fill: '#6b4423', stroke: OUTLINE, 'stroke-width': 2.4, 'stroke-linejoin': 'round' }, f);
        el('circle', { cx: -7, cy: -111, r: 2.2, fill: '#3d425f' }, f);
        el('circle', { cx: -13, cy: -111, r: 2.1, fill: '#3d425f' }, f);
        el('path', { d: 'M-12 -103 Q-8 -99 -3 -103', fill: 'none', stroke: OUTLINE, 'stroke-width': 2.2, 'stroke-linecap': 'round' }, f);
        el('rect', { x: -14, y: -94, width: 28, height: 49, rx: 10, fill: '#f59e0b', stroke: OUTLINE, 'stroke-width': 3 }, f);
        el('line', { x1: -12, y1: -82, x2: -24, y2: -48, stroke: OUTLINE, 'stroke-width': 5.5, 'stroke-linecap': 'round' }, f);
        el('line', { x1: 12, y1: -82, x2: 24, y2: -48, stroke: OUTLINE, 'stroke-width': 5.5, 'stroke-linecap': 'round' }, f);
        el('circle', { cx: -25, cy: -46, r: 5, fill: '#ffd7b5', stroke: OUTLINE, 'stroke-width': 2 }, f);
        el('circle', { cx: 25, cy: -46, r: 5, fill: '#ffd7b5', stroke: OUTLINE, 'stroke-width': 2 }, f);
        el('line', { x1: -6, y1: -45, x2: -10, y2: -2, stroke: '#4a539e', 'stroke-width': 7, 'stroke-linecap': 'round' }, f);
        el('line', { x1: 6, y1: -45, x2: 10, y2: -2, stroke: '#4a539e', 'stroke-width': 7, 'stroke-linecap': 'round' }, f);
        el('ellipse', { cx: -12, cy: -1, rx: 8, ry: 4, fill: '#e04b4b', stroke: OUTLINE, 'stroke-width': 2 }, f);
        el('ellipse', { cx: 12, cy: -1, rx: 8, ry: 4, fill: '#e04b4b', stroke: OUTLINE, 'stroke-width': 2 }, f);
        R.friend = f;
        PARTS.friend = [f];
    }

    // ---------- 彩虹（see） ----------
    function buildRainbow() {
        const r = g(R.sky, { opacity: 0 });
        const colors = ['#ef4444', '#f59e0b', '#facc15', '#22c55e', '#3b82f6', '#8b5cf6'];
        colors.forEach((c, i) => {
            const rad = 178 - i * 7;
            el('path', { d: `M${200 - rad} 210 A${rad} ${rad} 0 0 1 ${200 + rad} 210`,
                fill: 'none', stroke: c, 'stroke-width': 6, 'stroke-linecap': 'round', opacity: 0.9 }, r);
        });
        R.rainbow = r;
        PARTS.rainbow = [r];
    }

    // ---------- 对话气泡（say / talk / ask / answer / tell a story） ----------
    function buildBubbles() {
        const make = (wide = false) => {
            const b = g(R.fx);
            const d = wide
                ? 'M-72 -26 Q-72 -42 -56 -42 L56 -42 Q72 -42 72 -26 L72 -8 Q72 8 56 8 L2 8 L-8 24 L-4 8 L-56 8 Q-72 8 -72 -8 Z'
                : 'M-44 -24 Q-44 -38 -30 -38 L30 -38 Q44 -38 44 -24 L44 -8 Q44 6 30 6 L2 6 L-8 20 L-4 6 L-30 6 Q-44 6 -44 -8 Z';
            el('path', { d, fill: '#fff', stroke: OUTLINE, 'stroke-width': 2.4, 'stroke-linejoin': 'round' }, b);
            const text = el('text', { x: 0, y: wide ? -15 : -13, 'text-anchor': 'middle', 'font-size': 15, 'font-weight': 700,
                fill: '#3d425f', 'font-family': '-apple-system, sans-serif' }, b);
            return { root: b, text };
        };
        R.bubbleA = make();
        R.bubbleB = make();
        R.storyBubble = make(true);
        PARTS.bubbleA = [R.bubbleA.root];
        PARTS.bubbleB = [R.bubbleB.root];
        PARTS.storyBubble = [R.storyBubble.root];
    }
    function bubbleAt(b, x, y, s, text, size = 15, opacity = 1) {
        set(b.root, 'transform', `translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${s.toFixed(2)})`);
        b.text.textContent = text;
        set(b.text, 'font-size', size);
        fade(b.root, opacity);
    }

    // ---------- 小马路（across）：一条向远处延伸的路，小人从左横穿到右 ----------
    function buildRoad() {
        const r = g(R.ground);
        el('polygon', { points: '158,260 262,260 237,128 183,128', fill: '#9aa5b1', stroke: '#7a8694', 'stroke-width': 2 }, r);
        el('line', { x1: 210, y1: 260, x2: 210, y2: 128, stroke: '#fff', 'stroke-width': 3, 'stroke-dasharray': '10 12', opacity: 0.85, 'stroke-linecap': 'round' }, r);
        PARTS.road = [r];
    }

    // ---------- 弯曲小路（along）：小人沿着这条路走 ----------
    const TRAIL_D = 'M14 206 Q200 176 386 194';
    function buildTrail() {
        const tr = g(R.ground);
        el('path', { d: TRAIL_D, fill: 'none', stroke: '#b8a27a', 'stroke-width': 26, 'stroke-linecap': 'round' }, tr);
        el('path', { d: TRAIL_D, fill: 'none', stroke: '#e8dcc8', 'stroke-width': 21, 'stroke-linecap': 'round' }, tr);
        el('path', { d: TRAIL_D, fill: 'none', stroke: '#c9b896', 'stroke-width': 1.6, 'stroke-dasharray': '6 7' }, tr);
        PARTS.trail = [tr];
    }
    // 小路上 u 位置的世界坐标（贝塞尔）
    const trailPoint = u => {
        const v = 1 - u;
        return [v * v * 14 + 2 * v * u * 200 + u * u * 386, v * v * 206 + 2 * v * u * 176 + u * u * 194];
    };

    // ---------- 空心木桩（through）：球从左洞钻进去、右洞钻出来 ----------
    // 球放 propsBack 层，木桩身子在 propsFront 层：球走到桩身后面就自然被挡住
    function buildLog() {
        const lg = g(R.propsFront);
        el('rect', { x: 172, y: 183, width: 76, height: 29, rx: 14.5, fill: 'url(#gBoxFront)', stroke: OUTLINE, 'stroke-width': 3 }, lg);
        el('path', { d: 'M186 186 Q194 197.5 186 209 M232 186 Q240 197.5 232 209', fill: 'none', stroke: '#c9955a', 'stroke-width': 2.2, 'stroke-linecap': 'round' }, lg);
        el('ellipse', { cx: 176, cy: 197.5, rx: 4.2, ry: 14.5, fill: '#3d2611', stroke: '#8a5a33', 'stroke-width': 2 }, lg);
        el('ellipse', { cx: 244, cy: 197.5, rx: 4.2, ry: 14.5, fill: '#3d2611', stroke: '#8a5a33', 'stroke-width': 2 }, lg);
        PARTS.log = [lg];
    }

    // ---------- 生日蛋糕（blow）：小圆桌 + 蛋糕 + 三根点着的蜡烛 ----------
    const CANDLE_X = [192, 206, 220];
    const CANDLE_TOP = 93;            // 烛芯顶端 / 火焰底部
    function buildCake() {
        const root = g(R.propsBack);
        R.cakeShadow = shadow(R.shadows, 206, 42, 6, 0.13);
        // 小圆桌：底座、桌柱、带厚度的桌面
        el('ellipse', { cx: 206, cy: 207, rx: 24, ry: 5.5, fill: '#c9955a', stroke: OUTLINE, 'stroke-width': 2.5 }, root);
        el('rect', { x: 201, y: 152, width: 10, height: 54, fill: '#c9955a', stroke: OUTLINE, 'stroke-width': 2.5 }, root);
        el('path', { d: 'M159 150 v5 a47 10 0 0 0 94 0 v-5 z', fill: '#c9955a', stroke: OUTLINE, 'stroke-width': 2.5, 'stroke-linejoin': 'round' }, root);
        el('ellipse', { cx: 206, cy: 150, rx: 47, ry: 10, fill: '#e6bb80', stroke: OUTLINE, 'stroke-width': 2.5 }, root);
        // 盘子
        el('ellipse', { cx: 206, cy: 145, rx: 35, ry: 6.5, fill: '#fff', stroke: OUTLINE, 'stroke-width': 2.5 }, root);
        // 蛋糕体（粉色）+ 奶油沿边往下滴
        el('rect', { x: 178, y: 114, width: 56, height: 32, rx: 8, fill: '#f6b3c6', stroke: OUTLINE, 'stroke-width': 2.6 }, root);
        let drip = 'M178 114';
        for (let k = 0; k < 5; k++) {
            const w = 56 / 5, drop = [5, 9, 4, 8, 6][k];
            drip += ` q ${(w * 0.22).toFixed(1)} ${drop} ${(w * 0.5).toFixed(1)} ${(drop * 0.62).toFixed(1)}` +
                ` q ${(w * 0.28).toFixed(1)} ${(-drop * 0.5).toFixed(1)} ${(w * 0.5).toFixed(1)} ${(-drop * 0.62).toFixed(1)}`;
        }
        drip += ' L234 106 L178 106 Z';
        el('path', { d: drip, fill: '#fff6e5', stroke: OUTLINE, 'stroke-width': 2.4, 'stroke-linejoin': 'round' }, root);
        el('ellipse', { cx: 206, cy: 114, rx: 28, ry: 6, fill: '#fff6e5', stroke: OUTLINE, 'stroke-width': 2.4 }, root);
        // 彩色糖针
        [[190, 128, -25, '#fff'], [204, 136, 15, '#ffe066'], [216, 126, 30, '#7cc4f5'], [226, 138, -18, '#fff'], [184, 139, 12, '#a78bfa']]
            .forEach(([x, y, a, c]) => el('rect', { x: x - 2.6, y: y - 1.2, width: 5.2, height: 2.4, rx: 1.2, fill: c,
                transform: `rotate(${a} ${x} ${y})` }, root));
        // 三根蜡烛 + 火苗（火苗单独成组，方便被吹歪）
        R.flames = CANDLE_X.map((cx, i) => {
            el('rect', { x: cx - 3.3, y: 98, width: 6.6, height: 18, rx: 2.8, fill: ['#7cc4f5', '#f6a5c0', '#a78bfa'][i],
                stroke: OUTLINE, 'stroke-width': 2.2 }, root);
            el('rect', { x: cx - 3.3, y: 103.5, width: 6.6, height: 2.2, fill: '#fff', opacity: 0.6 }, root);
            el('rect', { x: cx - 3.3, y: 109, width: 6.6, height: 2.2, fill: '#fff', opacity: 0.6 }, root);
            el('line', { x1: cx, y1: 98, x2: cx, y2: 93, stroke: '#4b3a2f', 'stroke-width': 1.8, 'stroke-linecap': 'round' }, root);
            const fg = g(root, { transform: `translate(${cx} ${CANDLE_TOP})` });
            el('circle', { cx: 0, cy: -8, r: 12, fill: '#ffd66b', opacity: 0.28 }, fg);
            el('path', { d: 'M0 0 C-4.2 -3.5 -5 -8.5 -1.8 -13 C-0.6 -15 0.2 -17 0 -19 C3.8 -15 5.5 -9 3 -4.5 C2 -2 1 0 0 0 Z', fill: '#ff9d1c' }, fg);
            el('path', { d: 'M0 -3 C-2.2 -5 -2.5 -8 0 -12.5 C2.5 -8 2.2 -5 0 -3 Z', fill: '#ffe45e' }, fg);
            return fg;
        });
        // 吹出的气流 + 熄灭后的青烟（特效层，由 blow 帧函数驱动）
        R.wind = [0, 1, 2].map(() => el('path', { fill: 'none', stroke: '#8fb2dc', 'stroke-width': 3,
            'stroke-linecap': 'round', 'stroke-dasharray': '8 14', opacity: 0 }, R.fx));
        R.smoke = [0, 1, 2].map(() => el('path', { fill: 'none', stroke: '#aab4c4', 'stroke-width': 2.2,
            'stroke-linecap': 'round', opacity: 0 }, R.fx));
        PARTS.cake = [root, R.cakeShadow];
    }

    // ---------- 纸箱（carry）：可以被抱起来搬走的小包裹，原点在箱子中心 ----------
    function buildParcel() {
        const b = g(R.propsFront);
        el('rect', { x: -22, y: -16, width: 44, height: 32, rx: 3.5, fill: '#e5bd83', stroke: OUTLINE, 'stroke-width': 2.6 }, b);
        el('path', { d: 'M-22 -7 H22', stroke: OUTLINE, 'stroke-width': 2, opacity: 0.7 }, b);
        el('rect', { x: -4.5, y: -16, width: 9, height: 32, fill: '#f6e3bd', opacity: 0.9 }, b);
        el('rect', { x: -4.5, y: -16, width: 9, height: 32, fill: 'none', stroke: '#c9a468', 'stroke-width': 1.5 }, b);
        el('rect', { x: -19, y: 1, width: 14, height: 10, rx: 1.5, fill: '#fff8ea', stroke: '#c9a468', 'stroke-width': 1.4 }, b);
        el('path', { d: 'M-16 4 H-8 M-16 7.5 H-11', stroke: '#a98d64', 'stroke-width': 1.5, 'stroke-linecap': 'round' }, b);
        R.parcel = b;
        R.parcelShadow = shadow(R.shadows, 0, 24, 5, 0.16);
        PARTS.parcel = [b, R.parcelShadow];
    }

    // ---------- 特效：速度线 / Zzz / 尘土 / 球的轨迹 / 虚线提示 / 水花 / 音符等 ----------
    function buildFx() {
        R.speedLines = [0, 1, 2].map(() => el('line', { stroke: '#667eea', 'stroke-width': 3, 'stroke-linecap': 'round', opacity: 0 }, R.fx));
        R.zzz = [0, 1, 2].map(i => el('text', { 'font-size': 13 + i * 4, 'font-weight': 700, fill: '#667eea',
            'font-family': '-apple-system, sans-serif', 'text-anchor': 'middle', text: 'z' }, R.fx));
        R.dust = [0, 1, 2, 3].map(() => el('circle', { r: 3, fill: '#e8dcc8', opacity: 0 }, R.fx));
        R.trail = [0, 1, 2, 3, 4, 5].map(() => el('circle', { r: 2.2, fill: '#e04b4b', opacity: 0 }, R.fx));
        R.splash = [0, 1, 2, 3].map(() => el('circle', { r: 2.2, fill: '#fff', opacity: 0 }, R.fx));
        R.guide = el('line', { stroke: '#7a80a8', 'stroke-width': 1.5, 'stroke-dasharray': '4 4', opacity: 0, 'stroke-linecap': 'round' }, R.fx);
        // around 的绕行轨道（虚线椭圆）
        R.orbit = el('ellipse', { cx: 209, cy: 197, rx: 95, ry: 15, fill: 'none', stroke: '#7a80a8', 'stroke-width': 1.8, 'stroke-dasharray': '5 6', opacity: 0 }, R.fx);
        // left/right 的方向箭头（指向球的所在侧）
        R.arrow = el('path', { d: 'M-16 0 H8 M2 -5.5 L9 0 L2 5.5', fill: 'none', stroke: '#e04b4b', 'stroke-width': 3, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', opacity: 0 }, R.fx);
        // 停稳后围着球的虚线圆环（behind / in front of）
        R.focus = el('ellipse', { rx: 18, ry: 18, fill: 'none', stroke: '#e04b4b', 'stroke-width': 2.5, 'stroke-dasharray': '5 5', opacity: 0 }, R.fx);
        // 捧书时盖在书脊前的那只手（覆盖在 propsFront 之上）
        R.handFx = el('circle', { r: 5, fill: SKIN, stroke: OUTLINE, 'stroke-width': 2.2, opacity: 0 }, R.fx);
        // 音符（sing）
        R.notes = ['♪', '♫', '♪', '♫'].map((ch, i) => el('text', {
            'font-size': 16 + (i % 2) * 3, 'font-weight': 700, fill: i % 2 ? '#ec4899' : '#667eea',
            'font-family': '-apple-system, sans-serif', 'text-anchor': 'middle', opacity: 0, text: ch
        }, R.fx));
        // 数数弹出的数字 1-5（count）
        R.numbers = [1, 2, 3, 4, 5].map(n => el('text', {
            'font-size': 18, 'font-weight': 800, fill: '#667eea', stroke: '#fff', 'stroke-width': 3,
            'paint-order': 'stroke', 'font-family': '-apple-system, sans-serif', 'text-anchor': 'middle', opacity: 0, text: String(n)
        }, R.fx));
        // 拍手迸出的星芒（clap）
        R.burst = Array.from({ length: 6 }, (_, i) => {
            const a = i * Math.PI / 3;
            return el('line', { x1: (10 * Math.cos(a)).toFixed(1), y1: (10 * Math.sin(a)).toFixed(1),
                x2: (22 * Math.cos(a)).toFixed(1), y2: (22 * Math.sin(a)).toFixed(1),
                stroke: '#f59e0b', 'stroke-width': 3, 'stroke-linecap': 'round', opacity: 0 }, R.fx);
        });
        // 眼泪（cry）
        R.tears = [0, 1, 2].map(() => el('path', {
            d: 'M0 -4 Q3.2 0.5 0 4 Q-3.2 0.5 0 -4 Z', fill: '#7cc4f5', stroke: '#4a90d9', 'stroke-width': 1, opacity: 0
        }, R.fx));
        // 思考气泡点 + 灵感灯泡（think）
        R.dots = [3, 4.5, 6].map(r => el('circle', { r, fill: '#fff', stroke: OUTLINE, 'stroke-width': 1.8, opacity: 0 }, R.fx));
        R.bulb = g(R.fx, { opacity: 0 });
        el('circle', { cy: -4, r: 9.5, fill: '#ffe066', stroke: OUTLINE, 'stroke-width': 2 }, R.bulb);
        el('rect', { x: -4, y: 4.5, width: 8, height: 4.5, rx: 1.5, fill: '#cbd5e1', stroke: OUTLINE, 'stroke-width': 1.6 }, R.bulb);
        for (let i = 0; i < 6; i++) {
            const a = -Math.PI + i * Math.PI / 5;
            el('line', { x1: (12.5 * Math.cos(a)).toFixed(1), y1: (-4 + 12.5 * Math.sin(a)).toFixed(1),
                x2: (16.5 * Math.cos(a)).toFixed(1), y2: (-4 + 16.5 * Math.sin(a)).toFixed(1),
                stroke: '#f59e0b', 'stroke-width': 2.2, 'stroke-linecap': 'round' }, R.bulb);
        }
        // 大笑的 Ha（laugh）
        R.has = [0, 1, 2].map(i => el('text', {
            'font-size': 15 + i * 2, 'font-weight': 800, fill: '#f59e0b', stroke: '#fff', 'stroke-width': 3,
            'paint-order': 'stroke', 'font-family': '-apple-system, sans-serif', 'text-anchor': 'middle', opacity: 0, text: 'Ha'
        }, R.fx));
        // 刷牙泡沫（brush-my-teeth）
        R.foam = [0, 1, 2, 3, 4].map(() => el('circle', { r: 2.5, fill: '#fff', stroke: '#93c5fd', 'stroke-width': 1.2, opacity: 0 }, R.fx));
        // 闪亮星光（brush-my-teeth / get-up）
        R.sparks = [0, 1, 2].map(() => el('path', {
            d: 'M0 -7 L1.8 -1.8 L7 0 L1.8 1.8 L0 7 L-1.8 1.8 L-7 0 L-1.8 -1.8 Z',
            fill: '#ffd66b', stroke: '#f59e0b', 'stroke-width': 1, opacity: 0
        }, R.fx));
        // 拍照时的白色闪光
        R.cameraFlash = el('rect', { x: 0, y: 0, width: W, height: H, fill: '#fff', opacity: 0 }, R.fx);
    }
    const fade = (n, o) => set(n, 'opacity', Math.max(0, o).toFixed(2));
    const fx1 = (n, x, y, o, s = 1) => {
        set(n, 'transform', `translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${s.toFixed(2)})`);
        fade(n, o);
    };
    const easeOutBack = u => { const c = 1.7; const v = u - 1; return 1 + (c + 1) * v * v * v + c * v * v; };
    function handFxAt(x, y, on) { fx1(R.handFx, x, y, on ? 1 : 0); }
    function notes(t, x, y) {
        R.notes.forEach((n, i) => {
            const ph = (t / 1.6 + i * 0.25) % 1;
            const nx = x + 12 + ph * 46 + Math.sin(ph * TAU) * 6;
            const ny = y - ph * 44;
            fx1(n, nx, ny, Math.sin(ph * Math.PI), 0.8 + 0.3 * Math.sin(ph * Math.PI));
        });
    }
    function burst(t, t0, x, y) {
        const v = (t - t0) / 0.28;
        R.burst.forEach(l => fx1(l, x, y, v >= 0 && v <= 1 ? (1 - v) * 0.95 : 0, 0.5 + 0.9 * clamp(v, 0, 1)));
    }
    function tears(t, t0, t1, x, y) {
        R.tears.forEach((d, i) => {
            const on = t >= t0 && t <= t1;
            const ph = on ? ((t - t0) / 0.9 + i / 3) % 1 : 0;
            fx1(d, x + (i - 1) * 4 + ph * 6, y + ph * 44, on ? Math.sin(ph * Math.PI) : 0, 0.85);
        });
    }
    function thinkFx(t, x, y, tDots, tBulb, tEnd) {
        R.dots.forEach((c, i) => {
            const on = t >= tDots + i * 0.28 && t < tBulb + 0.15;
            const u = clamp((t - (tDots + i * 0.28)) / 0.25, 0, 1);
            fx1(c, x + i * 11, y - i * 10, on ? u * (t < tBulb ? 1 : clamp(1 - (t - tBulb) / 0.15, 0, 1)) : 0, 0.7 + 0.3 * u);
        });
        const on = t >= tBulb && t <= tEnd;
        const u = clamp((t - tBulb) / 0.3, 0, 1), out = clamp((tEnd - t) / 0.25, 0, 1);
        fx1(R.bulb, x + 28, y - 34, on ? Math.min(u, out) : 0, on ? 0.5 + 0.5 * easeOutBack(u) : 0.5);
    }
    function haFx(t, t0, t1, x, y) {
        const lanes = [-14, 4, 22];
        R.has.forEach((n, i) => {
            const on = t >= t0 && t <= t1;
            const ph = on ? ((t - t0) / 1.15 + i / 3) % 1 : 0;
            fx1(n, x + 20 + lanes[i] + ph * 34, y - 8 - ph * 36, on ? Math.sin(ph * Math.PI) : 0, 0.8 + 0.35 * Math.sin(ph * Math.PI));
        });
    }
    function foamFx(t, x, y, t0, t1) {
        R.foam.forEach((c, i) => {
            const on = t >= t0 && t <= t1;
            const ph = on ? ((t - t0) / 0.75 + i / 5) % 1 : 0;
            const ang = (i - 2) * 0.55;
            fx1(c, x + Math.cos(ang) * (6 + ph * 14), y + Math.sin(ang) * (5 + ph * 10) - ph * 6, on ? Math.sin(ph * Math.PI) * 0.9 : 0, 0.7 + 0.5 * Math.sin(ph * Math.PI));
        });
    }
    function sparkleFx(t, t0, t1, x, y) {
        const offsets = [[-14, -10], [16, -6], [2, -22]];
        R.sparks.forEach((s, i) => {
            const st = t0 + i * 0.12, on = t >= st && t <= t1;
            const ph = on ? clamp((t - st) / Math.max(0.25, t1 - st), 0, 1) : 0;
            fx1(s, x + offsets[i][0], y + offsets[i][1], on ? Math.sin(ph * Math.PI) : 0, 0.4 + 0.7 * Math.sin(ph * Math.PI));
        });
    }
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
        // 从 (x1,y1) 到 (x2,y2) 的虚线，t0 之后淡入并轻轻闪烁——强调静止的位置关系
        function guide(t, t0, x1, y1, x2, y2) {
            [x1, y1, x2, y2].forEach((v, i) => set(R.guide, ['x1', 'y1', 'x2', 'y2'][i], v.toFixed(1)));
            const u = clamp((t - t0) / 0.4, 0, 1);
            fade(R.guide, u * (0.78 + 0.22 * Math.sin(t * 4.2)));
        }
        // 停稳后围着球闪一圈虚线（behind / in front of 这类纵深关系用）
        function focusRing(t, t0, x, y, r) {
            set(R.focus, 'transform', `translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${(r / 18).toFixed(2)})`);
            const u = clamp((t - t0) / 0.4, 0, 1);
            fade(R.focus, u * (0.78 + 0.22 * Math.sin(t * 4.2)));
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
        // 门把手带人右移约 31px：1 步（步幅 112·sin16.1°=31px）跨 1.4s，脚不打滑
        if (t > 0.6 && t < 2.0) gait(p, (t - 0.6) + 0.7, 2.8, 16.1, 34, 0, 10, 2);
        else if (t >= 2.0 && t < 2.25) {
            // 收步：从最后一步的跨步姿态并回站姿
            const e = easeInOut((t - 2.0) / 0.25);
            p.lF = [lerp(-16.1, 3, e), 0]; p.lB = [lerp(16.1, -3, e), 0];
        }
        p.face = t > 2.0 ? 'happy' : 'open';
        setPose(p);
        aimWorld(p, true, d.hxp, d.hyp);
        setPose(p);
    }

    const ANIMS = {
        // ---------- 位置介词：一个球和一只木箱 ----------
        'in': { dur: 3.6, hold: 0.2, parts: ['box'], setup() { boxOpen(true); boxAt(0); }, frame(t) {
            // 球从左边飞过来，掉进敞口的箱子里，箱壁挡住下半个球
            const u = clamp(t / 0.85, 0, 1);
            let [x, y] = fly(-30, 196, BOX_CENTER, 150, 80, u);
            if (t > 0.85) y += 5 * Math.sin(clamp((t - 0.85) / 0.25, 0, 1) * Math.PI);   // 落底后轻轻一弹
            const inside = y > 140;
            ballAt(x, y, { scale: lerp(1, 0.92, u), spin: u * 520, layer: inside ? 'inside' : 'propsFront', shadow: inside ? 0 : 1 });
            dust(t, 0.85, BOX_CENTER, 158);
        } },
        'on': { dur: 3.6, hold: 0.2, parts: ['box'], setup() { boxOpen(false); boxAt(0); }, frame(t) {
            // 球飞过来落在箱顶，压扁一下再弹起
            const u = clamp(t / 0.8, 0, 1);
            const [x, y] = fly(-30, 196, BOX_CENTER, 129, 90, u);
            const v = clamp((t - 0.8) / 0.3, 0, 1);
            ballAt(x, y, { spin: u * 480, sy: t > 0.8 ? 1 - 0.25 * Math.sin(v * Math.PI) : 1,
                gy: kf(t, [[0.6, GROUND], [0.82, 143]]), shadow: 0.85 });
            dust(t, 0.8, BOX_CENTER, 140);
        } },
        'under': { dur: 3.5, hold: 0.2, parts: ['table'], frame(t) {
            // 球从右边滚到桌子底下，被桌面盖住
            const u = easeOut(clamp(t / 1.0, 0, 1)), s = 0.96, x = lerp(440, 217, u), y = 206 - 14 * s;
            ballAt(x, y, { scale: s, spin: -u * 560, layer: 'under', gy: 206 });
        } },
        'behind': { dur: 4.0, hold: 0.2, parts: ['box'], setup() { boxOpen(false); boxAt(0); }, frame(t) {
            // 三段路：地面滚过来 → 斜着走到箱子后面(远处) → 沿箱后地面滚到右侧，从箱子后面探出来；停稳后圆环圈住球
            const p1 = [60, GROUND - 14], p2 = [104, BACK_GROUND - 12], p3 = [276, BACK_GROUND - 12];
            let x, y, s, layer, gy;
            if (t < 0.45) {
                const u = t / 0.45;
                [x, y] = [lerp(-30, p1[0], u), p1[1]]; s = 1; layer = 'propsFront'; gy = GROUND;
            } else if (t < 0.85) {
                const u = easeInOut((t - 0.45) / 0.4);
                [x, y] = [lerp(p1[0], p2[0], u), lerp(p1[1], p2[1], u)]; s = lerp(1, 0.86, u);
                layer = u > 0.45 ? 'behind' : 'propsFront'; gy = lerp(GROUND, BACK_GROUND, u);
            } else {
                const u = easeOut(clamp((t - 0.85) / 0.65, 0, 1));
                [x, y] = [lerp(p2[0], p3[0], u), p3[1]]; s = 0.86; layer = 'behind'; gy = BACK_GROUND;
            }
            ballAt(x, y, { scale: s, spin: t * 330, layer, gy });
            focusRing(t, 1.55, 276, 170, 16);
        } },
        'in-front-of': { dur: 3.5, hold: 0.2, parts: ['box'], setup() { boxOpen(false); boxAt(0); }, frame(t) {
            // 球在更靠前的地面上滚到箱子正前方，挡住箱子下沿，并且比箱子里的一切都大；停稳后圆环圈住球
            const u = easeOut(clamp(t / 1.0, 0, 1)), s = 1.14, x = lerp(-40, 205, u), y = 227 - 14 * s;
            ballAt(x, y, { scale: s, spin: u * 540, gy: 227 });
            focusRing(t, 1.15, 205, 211, 21);
        } },
        'next-to': { dur: 3.8, hold: 0.2, parts: ['box'], setup() { boxOpen(false); boxAt(0); }, frame(t) {
            // 球滚过去贴住箱子右侧，撞得箱子晃一下
            let x = lerp(-30, 283, clamp(t / 0.95, 0, 1));
            const bump = clamp((t - 0.95) / 0.35, 0, 1);
            x -= 7 * Math.sin(bump * Math.PI);
            ballAt(x, GROUND - 14, { spin: clamp(t / 0.95, 0, 1) * 500 });
            boxAt(-3 * Math.sin(clamp((t - 0.95) / 0.4, 0, 1) * Math.PI));
            dust(t, 0.95, 270, 208);
        } },
        'between': { dur: 4.0, hold: 0.2, parts: ['box', 'box2'], setup() { boxOpen(false); boxAt(-260); box2At(260); }, frame(t) {
            // 球先滚到中间，两只箱子再从左右两边滑过来，把球夹在中间
            const u = easeOut(clamp(t / 0.6, 0, 1));
            ballAt(lerp(-30, 212, u), GROUND - 14, { spin: u * 480 });
            const v = easeInOut(clamp((t - 0.8) / 0.7, 0, 1));
            boxAt(lerp(-260, -90, v));
            box2At(lerp(260, 100, v));
            dust(t, 1.5, 178, 208); dust(t, 1.5, 246, 208);
        } },
        'over': { dur: 4.0, hold: 0.2, parts: ['box'], setup() { boxOpen(false); boxAt(0); }, frame(t) {
            // 球滚到箱子跟前，再升到箱子正上方悬停，和箱顶留出明显空隙
            const u = easeOut(clamp(t / 0.7, 0, 1));
            let y = lerp(GROUND - 14, 96, easeInOut(clamp((t - 0.7) / 0.7, 0, 1)));
            if (t > 1.5) y += 3 * Math.sin((t - 1.5) * 4);
            ballAt(lerp(-30, BOX_CENTER, u), y, { spin: u * 400, gy: t > 0.7 ? 143 : GROUND, shadow: 0.9 });
        } },
        'near': { dur: 3.5, hold: 0.2, parts: ['box'], setup() { boxOpen(false); boxAt(0); }, frame(t) {
            // 球从远处滚过来，越滚越慢，在离箱子不远处停下（没碰到）
            const u = easeOut(clamp(t / 1.0, 0, 1));
            ballAt(lerp(-40, 108, u), GROUND - 14, { spin: u * 420 });
        } },
        'across': { dur: 2.4, hold: 0.8, parts: ['char', 'road'], frame(t) {
            // 一条向远处延伸的马路，小人从画面左侧一路横穿到右侧（横穿马路）
            const u = clamp(t / 2.2, 0, 1);
            const p = STAND(lerp(26, 374, u));
            gait(p, t, 0.53, 22, 36, 14, 12, 2.5);        // 步幅速度和横穿速度对齐，脚下不打滑
            p.face = 'open';
            setPose(p);
            // 走到马路上时带一点速度线，强调「正在穿过」
            if (u > 0.32 && u < 0.68) speedLines(t, p.x - 46, p.y + 26);
            else R.speedLines.forEach(l => fade(l, 0));
        } },
        'through': { dur: 2.8, hold: 1.0, parts: ['log', 'ball'], frame(t) {
            // 球从左边钻进空心木桩，从右边的洞钻出来继续滚（从内部穿过）
            const u = easeInOut(clamp(t / 2.6, 0, 1));
            ballAt(lerp(60, 330, u), GROUND - 14, { layer: 'propsBack', spin: u * 560 });
            guide(t, 0.25, 70, 180, 322, 180);
            dust(t, 2.05, 262, 206);
        } },
        'along': { dur: 3.4, hold: 0.6, parts: ['char', 'trail'], frame(t) {
            // 小人沿着那条弯弯的小路走，脚步始终踩在路面上
            const u = clamp(t / 3.2, 0, 1);
            const [px, py] = trailPoint(u);
            const p = STAND(px);
            p.gy = py; p.y = py - 56;
            gait(p, t, 0.72, 22, 34, 16, 12, 2.5);        // 步幅速度和沿路走的速度对齐
            setPose(p);
        } },
        'around': { dur: 4.0, hold: 0.6, parts: ['char', 'box'], setup() { boxOpen(false); boxAt(0); }, frame(t) {
            // 小人绕着箱子走一整圈：走到箱子后面时会被箱子挡住，转回前面再出现
            const a = TAU * clamp(t / 4.0, 0, 1);
            const cx = 209 + 95 * Math.cos(a), cy = 197 + 15 * Math.sin(a);
            const p = STAND(cx);
            p.gy = cy; p.y = cy - 56;
            p.facing = Math.sin(a) < 0 ? 1 : -1;          // 后半圈向右走，前半圈向左走
            // 沿椭圆弧长推进步态相位：长轴两端走得快，拐弯处自然放慢，脚不打滑
            let arc = 0;
            for (let i = 0; i < 18; i++) { const u = a * (i + 0.5) / 18; arc += Math.hypot(95 * Math.sin(u), 15 * Math.cos(u)); }
            gait(p, arc * (a / 18) / (224 * Math.sin(16 * Math.PI / 180)), 1, 16, 26, 10, 8, 2);
            setPose(p);
            const layer = Math.sin(a) < 0 ? R.behind : R.char;
            if (R.body.parentNode !== layer) layer.appendChild(R.body);
            fade(R.orbit, 0.9 * easeInOut(clamp(t / 0.5, 0, 1)));
        } },
        'past': { dur: 2.3, hold: 0.7, parts: ['char', 'box'], setup() { boxOpen(false); boxAt(0); }, frame(t) {
            // 小人从箱子跟前一路跑过去，不停留，径直跑出画面
            const p = STAND(lerp(-30, 430, clamp(t / 2.0, 0, 1)));
            p.lean = 10;
            gait(p, t, 0.544, 34, 56, 26, 34, 4);         // 步幅速度和跑过去的速度对齐
            setPose(p);
            if (p.x > 90 && p.x < 330) speedLines(t, p.x - 54, p.y + 30);
            else R.speedLines.forEach(l => fade(l, 0));
        } },
        'towards': { dur: 3.2, hold: 0.8, parts: ['char', 'box'], setup() { boxOpen(false); boxAt(0); }, frame(t) {
            // 小人朝箱子走去，越走越慢，快到跟前停下抬手指向箱子（朝向 ≠ 到达）
            const u = easeOut(clamp(t / 1.8, 0, 1));
            const p = STAND(lerp(40, 142, u));
            const spd = 1 - u;                            // 越走越慢，脚步随速度变小
            const ph = (t / 0.55) % 1, s = Math.sin(ph * TAU), c = Math.cos(ph * TAU);
            p.lF = [22 * spd * s, 34 * spd * Math.max(0, c)];
            p.lB = [-22 * spd * s, 34 * spd * Math.max(0, -c)];
            p.aF = [-14 * spd * s, 12]; p.aB = [14 * spd * s, 12];
            p.y -= 2.5 * spd * Math.abs(c);
            p.head = -5; p.face = 'open';
            setPose(p);
            const point = easeInOut(clamp((t - 1.9) / 0.4, 0, 1));
            if (point > 0) {
                aimWorld(p, true, 186, 120, point);
                p.face = 'happy';
                setPose(p);
            }
            const h = handWorld(p, true);
            if (point > 0.4) guide(t, 0, h[0] + 6, h[1] - 4, 200, 140);
            else fade(R.guide, 0);
        } },
        'left': { dur: 2.6, hold: 1.2, parts: ['box'], setup() { boxOpen(false); boxAt(0); }, frame(t) {
            // 球滚到箱子的左边停下，红箭头从箱子指向左侧
            const u = easeOut(clamp(t / 1.3, 0, 1));
            const x = lerp(-30, 118, u);
            const v = clamp((t - 1.3) / 0.35, 0, 1);
            ballAt(x, GROUND - 14, { spin: u * 460, sy: t > 1.3 ? 1 - 0.22 * Math.sin(v * Math.PI) : 1 });
            const o = easeInOut(clamp((t - 1.55) / 0.4, 0, 1));
            set(R.arrow, 'transform', 'translate(134 197) scale(-1 1)');
            fade(R.arrow, o * (0.85 + 0.15 * Math.sin(t * 4)));
        } },
        'right': { dur: 2.6, hold: 1.2, parts: ['box'], setup() { boxOpen(false); boxAt(0); }, frame(t) {
            // 球滚到箱子的右边停下，红箭头从箱子指向右侧
            const u = easeOut(clamp(t / 1.3, 0, 1));
            const x = lerp(430, 288, u);
            const v = clamp((t - 1.3) / 0.35, 0, 1);
            ballAt(x, GROUND - 14, { spin: -u * 460, sy: t > 1.3 ? 1 - 0.22 * Math.sin(v * Math.PI) : 1 });
            const o = easeInOut(clamp((t - 1.55) / 0.4, 0, 1));
            set(R.arrow, 'transform', 'translate(266 197) scale(1 1)');
            fade(R.arrow, o * (0.85 + 0.15 * Math.sin(t * 4)));
        } },

        // ---------- 动作：小人真的碰到东西 ----------
        'push': { dur: 3.8, hold: 1.0, parts: ['char', 'crate'], frame(t) {
            // 走到箱前 → 俯身搭手 → 人和箱子一起往前挪 → 直起身
            const p = STAND();
            let cx = 262;
            const ready = easeInOut(clamp((t - 1.3) / 0.5, 0, 1)), push = easeInOut(clamp((t - 1.8) / 1.2, 0, 1)), relax = easeInOut(clamp((t - 3.1) / 0.6, 0, 1));
            if (t < 1.3) {
                p.x = lerp(110, 202, t / 1.3);
                // 2 步走完 92px（每步 45.6px），步速 70.8px/s 与位移一致
                gait(p, t + 0.325, 1.3, 24.25, 40, 16, 12, 2.5);
            } else {
                cx += 54 * push; p.x = 202 + 54 * push;
                const k = ready * (1 - relax);
                p.lean = 24 * k;
                // 从步态末帧（前脚在前 24.25°）接上俯身站稳，不瞬移
                p.lF = [lerp(24.25, 34, k), 6 * k]; p.lB = [lerp(-24.25, -30, k), 10 * k];
                p.aF = [lerp(-16, 10, k), lerp(12, 8, k)]; p.aB = [lerp(16, -10, k), lerp(12, 8, k)];
                p.face = relax > 0.5 ? 'happy' : 'effort';
                if (t > 1.8 && t < 3.0) { const s = Math.sin((t - 1.8) * 9); p.lF[0] += 8 * s; p.lB[0] -= 6 * s; }
                plant(p);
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
            plant(p);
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
        'run': { dur: 1.5, hold: 0, parts: ['char'], frame(t) {
            // 身体前倾、大步快频，地面向后滚动
            const p = STAND(150);
            p.lean = 15; p.y = HIP_Y + 3; p.face = 'happy';
            gait(p, t, 0.5, 36.5, 80, 40, 90, 4);         // 步幅速度和地面滚动速度一致
            setPose(p); scroll(266.7, t); speedLines(t, p.x, 106);
        } },
        'walk': { dur: 4.0, hold: 0, parts: ['char'], frame(t) {
            // 身体直立、小步慢频
            const p = STAND(150);
            p.lean = 3; p.face = 'happy';
            gait(p, t, 0.8, 21, 40, 16, 12, 2.5);         // 步幅速度和地面滚动速度一致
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
            const WIND = plant({ ...STAND(x), lean: -12, aF: [-128, 82], aB: [26, 30], lF: [-16, 0], lB: [14, 6], head: -6 });
            const RELEASE = plant({ ...STAND(x), lean: 18, aF: [118, 12], aB: [-30, 30], lF: [30, 2], lB: [-22, 22], head: -4, face: 'effort' });
            const FOLLOW = plant({ ...STAND(x), lean: 12, aF: [60, 20], aB: [-20, 20], lF: [30, 2], lB: [-22, 22] });
            const keys = [[0, STAND(x)], [0.45, WIND], [TR, RELEASE], [1.1, FOLLOW], [1.8, { ...STAND(x), face: 'happy' }]];
            const p = poseAt(t, keys);
            plant(p);                 // 投球全程双脚踩实地面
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
            const SEAT = { ...SIT(244), face: 'happy' };
            const p = poseAt(t, [[0, S], [0.35, { ...S, lean: 12, lF: [20, 30], lB: [-10, 20] }], [1.3, SEAT], [1.5, { ...SEAT, y: 184 }], [1.7, SEAT]]);
            plant(p);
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
            const SEAT = { ...SIT(244), face: 'happy' };
            const p = poseAt(t, [[0, SEAT], [0.4, { ...SEAT, lean: 30, face: 'open' }], [1.2, { ...S, lean: 8 }],
                [1.5, S], [2.0, { ...S, aF: [175, 0], aB: [175, 0], face: 'happy' }], [2.6, { ...S, face: 'happy' }]]);
            plant(p);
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
                // 1.5 个周期 3 步走完 150px（每步 50px），136px/s
                gait(p, t + 0.1833, 0.7333, 26.5, 40, 16, 12, 2.5);
            } else {
                const YAWN = { ...STAND(190), head: -10, face: 'o' };
                const LIE = { ...STAND(190), y: 191, rot: -90, face: 'closed' };
                const WALK_END = { ...STAND(190), lF: [-26.5, 0], lB: [26.5, 0], aF: [16, 12], aB: [-16, 12] };
                p = poseAt(t, [[1.1, WALK_END], [1.32, STAND(190)], [1.5, YAWN], [1.9, YAWN], [2.6, LIE], [4.6, LIE]]);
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
        } },
        'read': { dur: 3.6, hold: 0.8, parts: ['char', 'chair', 'book'], frame(t) {
            // 坐在椅子上捧书阅读，眼神微微扫动，中途翻两页书
            const p = SIT(244);
            p.head = 18 + 2.5 * Math.sin(t * 2.4);
            p.face = t > 2.9 ? 'happy' : 'open';
            set(R.book, 'transform', 'translate(202 150)');
            const flips = [[0.9, 1.45], [2.15, 2.7]];
            let flipU = -1;
            for (const [a, b] of flips) if (t >= a && t <= b) flipU = (t - a) / (b - a);
            if (flipU >= 0) {
                set(R.bookPage, 'd', pagePath(easeInOut(flipU)));
                fade(R.bookPage, 1);
            } else {
                fade(R.bookPage, 0);
            }
            setPose(p);
            let fx = 214, fy = 144;
            if (flipU >= 0) {
                const u = easeInOut(flipU);
                fx = lerp(216, 192, u);
                fy = 142 - 14 * Math.sin(u * Math.PI);
            }
            aimWorld(p, true, fx, fy);
            aimWorld(p, false, 192, 144);
            setPose(p);
            const h = handWorld(p, true);
            handFxAt(h[0], h[1], true);
        } },
        'write': { dur: 3.4, hold: 0.8, parts: ['char', 'desk', 'pencil'], frame(t) {
            // 伏在书桌前握笔写字，纸上逐行写出三行笔迹
            const p = STAND(216);
            p.lean = kf(t, [[0, 6], [0.4, 22], [2.8, 22], [3.2, 6]]);
            p.head = kf(t, [[0, 4], [0.4, 18], [2.8, 18], [3.2, 0]]);
            p.face = t > 2.9 ? 'happy' : 'open';
            const lines = [[0.5, 1.2, 138.6], [1.25, 1.95, 141.0], [2.0, 2.7, 143.4]];
            lines.forEach(([t0, t1], i) => {
                const u = clamp((t - t0) / (t1 - t0), 0, 1);
                set(R.writeLines[i], 'stroke-dashoffset', (100 * (1 - u)).toFixed(1));
            });
            let tx = 247, ty = 138.6;
            if (t < 0.5) {
                const u = easeInOut(clamp(t / 0.5, 0, 1));
                tx = lerp(236, 247, u); ty = lerp(128, 138.6, u);
            } else if (t <= 2.7) {
                for (let i = 0; i < lines.length; i++) {
                    const [a, b, ly] = lines[i];
                    if (t <= b) {
                        const u = clamp((t - a) / (b - a), 0, 1);
                        tx = lerp(247, 271, u);
                        ty = ly + Math.sin(u * TAU * 4) * 1.1;
                        break;
                    }
                    if (i < lines.length - 1 && t < lines[i + 1][0]) {
                        const u = (t - b) / (lines[i + 1][0] - b);
                        tx = lerp(271, 247, u);
                        ty = lerp(ly, lines[i + 1][2], u) - 4 * Math.sin(u * Math.PI);
                        break;
                    }
                }
            } else {
                const u = easeInOut(clamp((t - 2.7) / 0.5, 0, 1));
                tx = lerp(271, 246, u); ty = lerp(143.4, 130, u);
            }
            setPose(p);
            const restU = kf(t, [[0, 0], [0.4, 1], [2.8, 1], [3.2, 0]]);
            aimWorld(p, true, tx - 7, ty - 12);
            aimWorld(p, false, 244, 144, restU);
            setPose(p);
            set(R.pencil, 'transform', `translate(${tx.toFixed(1)} ${ty.toFixed(1)})`);
        } },
        'draw': { dur: 3.6, hold: 0.8, parts: ['char', 'easel', 'brush'], frame(t) {
            // 站在画架前拿画笔画太阳：先画圆，再一笔笔画 8 条光芒，最后退后欣赏
            const cx = 276, cy = 116;
            const cU = clamp((t - 0.4) / 0.9, 0, 1);
            set(R.sunCircle, 'stroke-dashoffset', (100 * (1 - cU)).toFixed(1));
            fade(R.sunFill, clamp((t - 1.25) / 0.25, 0, 1));
            let tx = cx, ty = cy - 10;
            if (t < 0.4) {
                const u = easeInOut(t / 0.4);
                tx = lerp(250, cx, u); ty = lerp(126, cy - 10, u);
            } else if (t <= 1.3) {
                const a = -Math.PI / 2 + cU * TAU;
                tx = cx + 10 * Math.cos(a); ty = cy + 10 * Math.sin(a);
            } else if (t <= 2.65) {
                for (let i = 0; i < 8; i++) {
                    const st = 1.4 + i * 0.15, en = st + 0.12;
                    const u = clamp((t - st) / (en - st), 0, 1);
                    set(R.sunRays[i], 'stroke-dashoffset', (100 * (1 - u)).toFixed(1));
                    if (t >= st && t < st + 0.15) {
                        const a = i * Math.PI / 4, r = lerp(13.5, 20, u);
                        tx = cx + r * Math.cos(a); ty = cy + r * Math.sin(a);
                    }
                }
                if (t < 1.4) {
                    const u = (t - 1.3) / 0.1;
                    tx = lerp(cx, cx + 13.5, u); ty = lerp(cy - 10, cy, u);
                }
            } else {
                R.sunRays.forEach(r => set(r, 'stroke-dashoffset', 0));
                const u = easeInOut(clamp((t - 2.65) / 0.65, 0, 1));
                tx = lerp(cx + 14, 232, u); ty = lerp(cy - 14, 146, u);
            }
            const admire = easeInOut(clamp((t - 2.7) / 0.6, 0, 1));
            const px = lerp(220 + clamp((tx - 266) * 0.35, 0, 11), 202, admire);
            const p = STAND(px);
            p.lean = lerp(12, -2, admire);
            p.head = lerp(-3, -6, admire);
            p.face = t > 2.75 ? 'happy' : 'open';
            setPose(p);
            aimWorld(p, true, tx - 16.5, ty + 6.5, 1 - 0.25 * admire);
            setPose(p);
            const h = handWorld(p, true);
            const bx = admire > 0.01 ? h[0] + 16.5 : tx, by = admire > 0.01 ? h[1] - 6.5 : ty;
            set(R.brush, 'transform', `translate(${bx.toFixed(1)} ${by.toFixed(1)})`);
        } },
        'sing': { dur: 3.2, hold: 0, parts: ['char'], frame(t) {
            // 眯着眼张嘴唱歌，身体随旋律轻晃，音符从口边飘起（3.2 秒无缝循环）
            const a = (t / 3.2) * TAU;
            const p = STAND(168);
            p.face = 'sing';
            p.lean = 5 * Math.sin(a * 2);
            p.head = -8 + 5 * Math.sin(a * 4);
            p.y = HIP_Y - 2.5 * Math.abs(Math.sin(a * 2));
            p.aF = [110 + 14 * Math.sin(a * 2), 45 + 12 * Math.cos(a * 2)];
            p.aB = [34 + 10 * Math.cos(a * 2), 38];
            p.lF = [5, Math.max(0, 6 * Math.sin(a * 2))];
            p.lB = [-5, Math.max(0, -6 * Math.sin(a * 2))];
            setPose(p);
            notes(t, p.x + 12, p.y - 78);
        } },
        'dance': { dur: 3.6, hold: 0.4, parts: ['char'], frame(t) {
            // 踩节拍摇摆 → 转个 360° 圈 → 再摇摆 → 举手定格亮相
            const x = 195;
            const b = Math.sin(t / 0.45 * TAU), b2 = Math.cos(t / 0.45 * TAU);
            const groove = {
                ...STAND(x), y: HIP_Y - 4 * Math.abs(b), lean: 8 * b, head: -6 * b2,
                aF: [75 + 45 * b, 28 + 20 * b2], aB: [75 - 45 * b, 28 - 20 * b2],
                lF: [14 * b, Math.max(0, 26 * b2)], lB: [-14 * b, Math.max(0, -26 * b2)], face: 'happy'
            };
            const finish = { ...STAND(x), y: HIP_Y - 4, lean: -6, head: -8, aF: [152, 12], aB: [142, 16], lF: [18, 28], lB: [-10, 4], face: 'happy' };
            let p;
            if (t < 0.25) p = mixPose(STAND(x), groove, easeInOut(t / 0.25));
            else if (t < 1.35) p = groove;
            else if (t < 2.05) {
                const u = (t - 1.35) / 0.7;
                const spin = { ...STAND(x), y: HIP_Y - 10 * Math.sin(u * Math.PI), aF: [132, 20], aB: [-122, 20], lF: [10, 20], lB: [-8, 12], face: 'happy' };
                const c = Math.cos(u * TAU);
                // 起转/收势分别用 0.32s / 0.25s 混入混出，避免手臂和躯干在一帧内瞬移
                const w = easeInOut(clamp((t - 1.35) / 0.32, 0, 1)) * (1 - easeInOut(clamp((t - 1.8) / 0.25, 0, 1)));
                p = mixPose(groove, spin, w);
                p.sx = (c >= 0 ? 1 : -1) * Math.max(0.08, Math.abs(c));
            } else if (t < 2.8) p = groove;
            else if (t < 3.25) p = mixPose(groove, finish, easeOut(clamp((t - 2.8) / 0.28, 0, 1)));
            else p = mixPose(finish, { ...STAND(x), face: 'happy' }, easeInOut(clamp((t - 3.25) / 0.35, 0, 1)));
            setPose(p);
        } },
        'count': { dur: 3.6, hold: 0.8, parts: ['char', 'fingers'], frame(t) {
            // 抬起手掌，一根根竖起 5 根手指，头顶同步弹出 1 2 3 4 5
            show(R.handF, false);
            const raise = easeInOut(clamp(t / 0.45, 0, 1));
            const p = STAND(186);
            p.aF = [lerp(10, 130, raise), lerp(8, 34, raise)];
            p.aB = [-10, 12];
            const t0 = 0.55, step = 0.48;
            let nod = 0;
            for (let i = 0; i < 5; i++) {
                const u = clamp((t - (t0 + i * step)) / 0.22, 0, 1);
                if (u > 0 && u < 1) nod = Math.sin(u * Math.PI);
            }
            p.head = -6 * raise + 5 * nod;
            p.face = t > t0 + 4 * step + 0.2 ? 'happy' : 'open';
            setPose(p);
            const h = handWorld(p, true);
            FINGERS.forEach(([deg], i) => {
                const u = clamp((t - (t0 + i * step)) / 0.24, 0, 1);
                const sy = u > 0 ? clamp(0.15 + 0.85 * easeOutBack(u), 0.15, 1.15) : 0.15;
                set(R.fingerNodes[i], 'transform', `rotate(${deg}) scale(1 ${sy.toFixed(2)})`);
                const nx = h[0] - 32 + i * 18, ny = h[1] - 34 - Math.sin(i / 4 * Math.PI) * 10;
                fx1(R.numbers[i], nx, ny - (1 - u) * 8, u > 0 ? Math.min(1, u * 2) : 0, u > 0 ? 0.4 + 0.6 * easeOutBack(u) : 0.4);
            });
        } },
        'clap': { dur: 3.0, hold: 0.6, parts: ['char'], frame(t) {
            // 双手张开再合拢鼓掌 4 下，每次拍响在掌间迸出星芒
            const p = STAND(186);
            p.face = 'happy';
            const start = 0.4, period = 0.55, count = 4;
            let openAmt = 1, activeBurst = -1;
            if (t >= start && t < start + period * count) {
                const idx = Math.floor((t - start) / period);
                const ph = ((t - start) % period) / period;
                openAmt = ph < 0.35 ? 1 - easeIn(ph / 0.35) : easeOut((ph - 0.35) / 0.65);
                activeBurst = start + idx * period + 0.35 * period;
            }
            const u = kf(t, [[0, 0], [0.35, 1], [start + period * count, 1], [2.95, 0]]);
            p.head = -4 + 6 * (1 - openAmt) * u;
            p.y = HIP_Y - 2 * (1 - openAmt) * u;
            setPose(p);
            const fx = lerp(28, 39, openAmt), fy = lerp(-36, -54, openAmt);
            const bx = lerp(28, 17, openAmt), by = lerp(-36, -20, openAmt);
            aim(p, true, fx, fy, u);
            aim(p, false, bx, by, u);
            setPose(p);
            if (activeBurst > 0) burst(t, activeBurst, p.x + 28, p.y - 36);
        } },
        'nod': { dur: 2.2, hold: 0.6, parts: ['char'], frame(t) {
            // 清晰地点两下头，身体轻微呼应
            const p = STAND(195);
            p.head = kf(t, [[0, -2], [0.22, -5], [0.58, 27], [0.94, -5], [1.3, 27], [1.68, -2], [2.2, 0]]);
            p.lean = p.head * 0.12;
            p.aF = [14, 16]; p.aB = [-8, 12];
            p.face = 'happy';
            setPose(p);
        } },
        'laugh': { dur: 3.0, hold: 0.6, parts: ['char'], frame(t) {
            // 仰头捧腹大笑，肩膀发抖，口边飘出 Ha
            const p = STAND(184);
            const on = kf(t, [[0, 0], [0.28, 1], [2.55, 1], [2.95, 0]]);
            const shake = Math.sin(t * 18) * on;
            p.lean = -7 * on + 2.5 * shake;
            p.head = -15 * on + 4.5 * shake;
            p.lF = [3, 24 * Math.abs(shake)]; p.lB = [-3, 22 * Math.abs(shake)];   // 笑得膝盖微屈，鞋不离地
            plant(p);
            p.face = on > 0.35 ? 'laugh' : 'happy';
            setPose(p);
            aim(p, true, 13, -15, on);
            aim(p, false, 6, -17, on);
            setPose(p);
            haFx(t, 0.32, 2.55, p.x + 12, p.y - 80);
        } },
        'cry': { dur: 3.4, hold: 0.6, parts: ['char'], frame(t) {
            // 低头抽泣，眼泪往下掉，中途抬起手揉眼擦泪
            const p = STAND(192);
            const sob = Math.sin(t * 8);
            p.lean = 8 + 1.5 * sob;
            p.head = 15 + 2.5 * sob;
            p.lF = [3, 18 * Math.abs(sob)]; p.lB = [-3, 16 * Math.abs(sob)];
            plant(p);
            p.face = 'cry';
            setPose(p);
            const wipe = kf(t, [[1.15, 0], [1.45, 1], [2.35, 1], [2.7, 0]]);
            const rub = 2.8 * Math.sin((t - 1.45) * 16) * wipe;
            aim(p, true, 12 + rub, -63 + rub * 0.5, wipe);
            setPose(p);
            const eye = headWorld(p, 11, -13);
            tears(t, 0.35, 2.9, eye[0], eye[1]);
        } },
        'think': { dur: 3.4, hold: 0.8, parts: ['char'], frame(t) {
            // 单手托下巴思考，头顶冒出思考点，灵光一现弹出灯泡
            const p = STAND(182);
            const idea = t >= 2.2;
            const chinU = kf(t, [[0, 0], [0.4, 1], [2.05, 1], [2.28, 0]]);
            p.lean = idea ? -3 : 3;
            p.head = idea ? kf(t, [[2.2, -10], [2.6, -6], [3.2, 0]]) : -5 + 2.5 * Math.sin(t * 2.6);
            p.face = idea ? 'happy' : 'think';
            if (idea) {
                const pop = kf(t, [[2.2, 0], [2.45, 1], [2.85, 1], [3.3, 0]]);
                p.aF = [lerp(10, 122, pop), lerp(8, 22, pop)];
            }
            setPose(p);
            if (!idea) {
                aim(p, true, 10, -56, chinU);
                aim(p, false, 14, -30, chinU);
                setPose(p);
            }
            thinkFx(t, p.x + 22, p.y - 84, 0.45, 2.2, 3.3);
        } },
        'skip': { dur: 2.8, hold: 0, parts: ['char', 'skipRope'], frame(t) {
            // 原地跳绳（2.8 秒跳 4 下、无缝循环），绳子绕过头顶再从脚底甩过
            const ph = (t / 0.7) % 1, a = ph * TAU;
            const lift = Math.pow(Math.max(0, Math.cos(a)), 1.6) * 26;
            const tuck = Math.pow(Math.max(0, Math.cos(a)), 1.4);
            const p = STAND(200);
            p.y = HIP_Y - lift;
            p.head = -3 * Math.cos(a);
            p.face = 'happy';
            p.lF = [14 * tuck, 36 * tuck];
            p.lB = [10 * tuck, 36 * tuck];
            const wob = 6 * Math.sin(a);
            p.aF = [42 + wob, 22];
            p.aB = [-48 - wob, 22];
            setPose(p);
            const hF = handWorld(p, true), hB = handWorld(p, false);
            const mx = (hF[0] + hB[0]) / 2, my = (hF[1] + hB[1]) / 2;
            const cx = mx + 24 * Math.sin(a), cy = my + (Math.cos(a) < 0 ? 176 : 150) * Math.cos(a);
            const layer = Math.sin(a) >= 0 ? R.propsFront : R.propsBack;
            if (R.skipRope.parentNode !== layer) layer.appendChild(R.skipRope);
            set(R.skipRope, 'd', `M${hB[0].toFixed(1)} ${hB[1].toFixed(1)} Q${cx.toFixed(1)} ${cy.toFixed(1)} ${hF[0].toFixed(1)} ${hF[1].toFixed(1)}`);
            dust(ph * 0.7, 0.22, p.x, GROUND - 2);
        } },
        'ride-a-bike': { dur: 2.0, hold: 0, parts: ['char', 'bike'], frame(t) {
            // 双手扶车把、双脚踩踏板，车轮和地面同步滚动（2 秒无缝循环）
            const bx = 162;
            const pedals = setBike(t, bx);
            const p = { ...STAND(bx + 18), y: 142 + 1.2 * Math.sin(t * TAU * 2), lean: 22, head: -14, face: 'happy', shadow: 0 };
            setPose(p);
            aimWorld(p, true, bx + 50, 124);
            aimWorld(p, false, bx + 53, 124);
            aimLegWorld(p, true, pedals[0][0], pedals[0][1] - 2);
            aimLegWorld(p, false, pedals[1][0], pedals[1][1] - 2);
            setPose(p);
            scroll(200, t);
            speedLines(t, bx - 6, 124);
        } },
        'fly-a-kite': { dur: 3.2, hold: 0, parts: ['char', 'kite'], frame(t) {
            // 小跑着抬头放风筝，线随风微垂，风筝在高空起伏摇摆（3.2 秒无缝循环）
            const a = (t / 3.2) * TAU;
            const p = STAND(125);
            gait(p, t, 0.8, 26.5, 34, 18, 14, 3);         // 步幅速度和地面滚动速度一致
            p.lean = 10;
            p.head = -18 + 3 * Math.sin(a * 2);
            p.face = 'happy';
            p.aF = [122 + 8 * Math.sin(a * 2), 16];
            setPose(p);
            const h = handWorld(p, true);
            const kx = 304 + 14 * Math.sin(a), ky = 58 + 10 * Math.sin(a * 2);
            const rotK = 14 + 6 * Math.cos(a * 2);
            set(R.kite, 'transform', `translate(${kx.toFixed(1)} ${ky.toFixed(1)}) rotate(${rotK.toFixed(1)})`);
            const qx = (h[0] + kx) / 2 + 10, qy = (h[1] + ky) / 2 + 24;
            set(R.kiteString, 'd', `M${h[0].toFixed(1)} ${h[1].toFixed(1)} Q${qx.toFixed(1)} ${qy.toFixed(1)} ${kx.toFixed(1)} ${ky.toFixed(1)}`);
            scroll(125, t);
        } },
        'play-football': { dur: 3.2, hold: 0.8, parts: ['char', 'fball'], frame(t) {
            // 助跑 → 蓄力摆腿 → 狠狠踢中足球，球高高飞出落地再弹起滚远
            const TC = 1.22, by = GROUND - 11;
            let p;
            if (t < 0.75) {
                p = STAND(lerp(112, 204, t / 0.75));
                // 2 步跑完 92px（每步 45.6px），步速 122.7px/s
                gait(p, t + 0.1875, 0.75, 24.25, 62, 42, 54, 5);
                p.lean = 14;
            } else {
                const PLANT = { ...STAND(204), lean: 6, aF: [24, 24], aB: [-20, 20], lF: [-10, 20], lB: [10, 6] };
                const WIND = { ...STAND(204), lean: -6, aF: [38, 28], aB: [-34, 24], lF: [-48, 54], lB: [12, 8], head: 6 };
                const HIT = { ...STAND(206), lean: 10, aF: [-22, 26], aB: [36, 24], lF: [34, 6], lB: [-10, 6], head: 4, face: 'effort' };
                const FOLLOW = { ...STAND(208), lean: 6, aF: [-32, 24], aB: [44, 22], lF: [58, 10], lB: [-12, 6], head: -6, face: 'happy' };
                const DONE = { ...STAND(208), face: 'happy' };
                const WALK_END = { ...STAND(204), lean: 14, aF: [-42, 54], aB: [42, 54], lF: [24.25, 0], lB: [-24.25, 0] };
                p = poseAt(t, [[0.75, WALK_END], [0.92, PLANT], [1.05, WIND], [TC, HIT], [1.46, FOLLOW], [2.1, DONE], [3.2, DONE]]);
            }
            setPose(p);
            if (t < TC) {
                placeBall(R.fball, 238, by);
            } else {
                const dt = t - TC;
                let pos;
                if (dt < 0.65) pos = fly(238, by, 346, by, 66, dt / 0.65);
                else if (dt < 1.0) pos = fly(346, by, 386, by, 22, (dt - 0.65) / 0.35);
                else pos = [lerp(386, 438, clamp((dt - 1.0) / 0.55, 0, 1)), by];
                placeBall(R.fball, pos[0], pos[1], { spin: dt * 820 });
                dust(t, TC + 0.65, 346, GROUND - 2);
            }
        } },
        'play-basketball': { dur: 3.6, hold: 0.8, parts: ['char', 'bball', 'hoop'], frame(t) {
            // 原地拍球 3 下 → 下蹲蓄力跳投 → 篮球划出高抛物线空心入网
            const x = 178, TR = 1.9, gy = GROUND - 12;
            const CROUCH = plant({ ...STAND(x), lean: 20, lF: [80, 140], lB: [70, 135], aF: [42, 46], aB: [36, 48], head: -8 });
            const JUMP = { ...STAND(x), y: 126, lean: 4, lF: [-6, 16], lB: [-12, 20], aF: [148, 12], aB: [140, 18], head: -14, face: 'effort' };
            const LAND = { ...STAND(x), head: -10, face: 'happy' };
            let p;
            if (t < 1.5) {
                const ph = (t % 0.5) / 0.5, s = ph < 0.5 ? ph * 2 : (1 - ph) * 2;
                const by = 136 + (gy - 136) * s * s;
                p = STAND(x);
                p.lean = 8;
                p.head = 8;
                p.lF = [3 + 17 * s, 46 * s]; p.lB = [-3 + 13 * s, 42 * s];   // 拍球时膝盖跟着一屈一伸
                plant(p);
                setPose(p);
                aimWorld(p, true, x + 28, Math.min(by - 12, 162));
                setPose(p);
                placeBall(R.bball, x + 28, by, { spin: t * 240, sy: by > gy - 3 ? 0.85 : 1 });
                return;
            }
            const keys = [[1.5, STAND(x)], [1.7, CROUCH], [TR, JUMP], [2.25, LAND], [3.6, LAND]];
            p = poseAt(t, keys);
            if (t < 1.7) plant(p);
            setPose(p);
            if (t < TR) {
                const h = handWorld(p, true);
                placeBall(R.bball, h[0] + 6, h[1] - 8, { shadow: 0.3 });
            } else {
                const h0 = handWorld(poseAt(TR, keys), true), r0 = [h0[0] + 6, h0[1] - 8];
                const dt = t - TR;
                if (dt < 0.62) {
                    const pos = fly(r0[0], r0[1], 329, 102, 54, dt / 0.62);
                    placeBall(R.bball, pos[0], pos[1], { spin: -dt * 540, layer: 'propsFront' });
                } else if (dt < 0.94) {
                    const v = (dt - 0.62) / 0.32;
                    placeBall(R.bball, 329, lerp(102, gy, easeIn(v)), { spin: -dt * 300, layer: 'propsBack' });
                } else if (dt < 1.28) {
                    const v = (dt - 0.94) / 0.34;
                    placeBall(R.bball, 329, gy - 4 * 26 * v * (1 - v), { layer: 'propsFront' });
                } else {
                    const v = clamp((dt - 1.28) / 0.28, 0, 1);
                    placeBall(R.bball, 329, gy - 4 * 10 * v * (1 - v), { layer: 'propsFront' });
                }
                dust(t, TR + 0.94, 329, GROUND - 2);
            }
        } },
        'get-up': { dur: 3.4, hold: 0.8, parts: ['char', 'bed', 'blanket'], frame(t) {
            // 躺在床上醒来 → 掀开被子坐起 → 蜷腿挪到床沿、双脚落地 → 站起身举起双臂伸大懒腰
            const LIE = { ...STAND(190), y: 191, rot: -90, face: 'closed' };
            const WAKE = { ...LIE, face: 'open' };
            const SIT_BED = { ...STAND(190), y: 196, rot: 0, lean: 6, lF: [90, 4], lB: [82, 8], aF: [28, 22], aB: [-20, 12], face: 'open' };
            const TUCK = plant({ ...STAND(242), lean: 28, lF: [85, 135], lB: [78, 128], aF: [42, 26], aB: [30, 20], head: 6, face: 'open' });
            const RISE = plant({ ...STAND(292), lean: 26, lF: [60, 110], lB: [55, 105], aF: [36, 22], aB: [24, 18], head: 4, face: 'open' });
            const STRETCH = { ...STAND(322), lean: -6, head: -12, aF: [168, 8], aB: [158, 12], face: 'happy' };
            const DONE = { ...STAND(322), face: 'happy' };
            const p = poseAt(t, [[0, LIE], [0.42, WAKE], [1.15, SIT_BED], [1.5, TUCK], [1.8, RISE], [2.2, STAND(322)], [2.68, STRETCH], [3.2, DONE], [3.4, DONE]]);
            if (t > 1.2) plant(p);      // 蜷腿之后鞋底始终贴地，不再沉进地里
            setPose(p);
            fade(R.blanket, 1 - easeInOut(clamp((t - 0.45) / 0.48, 0, 1)));
            sparkleFx(t, 2.35, 3.35, 322, 74);
        } },
        'brush-my-teeth': { dur: 3.4, hold: 0.8, parts: ['char', 'toothbrush'], frame(t) {
            // 拿起牙刷来回刷牙，嘴边鼓腮起泡泡，刷完露出闪亮笑容
            const p = STAND(186);
            const brushing = t >= 0.45 && t <= 2.55;
            p.face = brushing ? 'brush' : (t > 2.55 ? 'happy' : 'open');
            p.head = brushing ? 3 * Math.sin((t - 0.45) * 12) : 0;
            setPose(p);
            const m = headWorld(p, 7, -8.5);
            const rest = [p.x + 26, p.y - 16];
            let tx, ty;
            if (t < 0.45) {
                const u = easeInOut(t / 0.45);
                tx = lerp(rest[0], m[0], u); ty = lerp(rest[1], m[1], u);
            } else if (t <= 2.55) {
                tx = m[0] + 4.5 * Math.sin((t - 0.45) * 24);
                ty = m[1] + 1.2 * Math.cos((t - 0.45) * 24);
            } else {
                const u = easeInOut(clamp((t - 2.55) / 0.45, 0, 1));
                tx = lerp(m[0], rest[0], u); ty = lerp(m[1], rest[1], u);
            }
            aimWorld(p, true, tx + 14.5, ty + 8.9);
            setPose(p);
            set(R.toothbrush, 'transform', `translate(${tx.toFixed(1)} ${ty.toFixed(1)})`);
            foamFx(t, m[0] + 3, m[1] + 2, 0.55, 2.55);
            sparkleFx(t, 2.7, 3.4, m[0] + 4, m[1] - 4);
        } },
        'come': { dur: 3.2, hold: 0.8, parts: ['char'], frame(t) {
            // 小人从左边走过来，停稳后伸手招呼“过来”
            const WALK = 1.45;
            const p = STAND(30);
            if (t < WALK) {
                p.x = lerp(24, 150, t / WALK);
                // 3 步匀速走完 126px（每步 42px），86.9px/s
                gait(p, t + 0.2417, 0.9667, 22, 36, 16, 12, 2.2);
                p.face = 'happy';
                setPose(p);
            } else {
                const wt = t - WALK;
                const WALK_END = { ...STAND(150), lF: [-22, 0], lB: [22, 0], aF: [16, 12], aB: [-16, 12] };
                Object.assign(p, poseAt(t, [[WALK, WALK_END], [WALK + 0.25, STAND(150)]]));
                p.face = 'happy';
                p.head = 3 * Math.sin(wt * 4);
                setPose(p);
                const hx = p.x + 38 + 8 * Math.sin(wt * 6);
                const hy = HIP_Y - 42 + 5 * Math.cos(wt * 6);
                aimWorld(p, true, hx, hy, easeInOut(clamp(wt / 0.22, 0, 1)));
                setPose(p);
                dust(t, WALK, 150, GROUND);
            }
        } },
        'put': { dur: 3.4, hold: 0.8, parts: ['char', 'box', 'apple'], setup() { boxOpen(true); boxAt(0); }, frame(t) {
            // 手里拿着苹果 → 俯身把苹果放进箱子 → 松手落进箱子 → 直起身笑
            const p = STAND(156);
            const lift = easeInOut(clamp(t / 0.85, 0, 1));
            const back = easeInOut(clamp((t - 1.95) / 0.55, 0, 1));
            p.lean = 3 + 13 * lift * (1 - back);
            p.head = 2 + 9 * lift * (1 - back);
            p.face = t > 2.1 ? 'happy' : (t > 0.35 ? 'effort' : 'open');
            setPose(p);
            const rest = handWorld(p, true);
            let tx, ty;
            if (t < 1.25) {
                tx = lerp(rest[0], BOX_CENTER - 4, lift);
                ty = lerp(rest[1], 126, lift);
            } else if (t < 1.9) {
                tx = BOX_CENTER - 4; ty = 126;
            } else {
                tx = lerp(BOX_CENTER - 4, rest[0], back);
                ty = lerp(126, rest[1], back);
            }
            aimWorld(p, true, tx, ty);
            setPose(p);
            const h = handWorld(p, true);
            if (t < 1.55) {
                set(R.apple, 'transform', `translate(${(h[0] + 2).toFixed(1)} ${(h[1] - 7).toFixed(1)}) rotate(${(-10 * lift).toFixed(0)})`);
            } else {
                const u = clamp((t - 1.55) / 0.45, 0, 1);
                const y = lerp(126, 146, easeIn(u)) - 10 * Math.sin(u * Math.PI);
                set(R.apple, 'transform', `translate(${BOX_CENTER} ${y.toFixed(1)}) scale(0.95)`);
                if (u >= 1) dust(t, 2.0, BOX_CENTER, 150);
            }
            sparkleFx(t, 2.35, 3.05, BOX_CENTER, 136);
        } },
        'take-a-photo': { dur: 3.4, hold: 0.8, parts: ['char', 'camera'], frame(t) {
            // 举起相机对准前方 → 闪光灯咔嚓 → 放下相机，满意地笑
            const p = STAND(146);
            const raise = easeInOut(clamp(t / 0.7, 0, 1));
            const lower = easeInOut(clamp((t - 2.45) / 0.55, 0, 1));
            const u = raise * (1 - lower);
            p.face = t > 1.55 ? 'happy' : 'open';
            p.head = -3 * u;
            p.lean = 2 * u;
            const rest = handLocal(p, true);
            const tx = lerp(rest[0], 20, u), ty = lerp(rest[1], -58, u);
            aim(p, true, tx, ty);
            aim(p, false, lerp(-12, -4, u), lerp(-8, -51, u));
            setPose(p);
            const h = handWorld(p, true);
            const cx = h[0] + 15, cy = h[1] - 2;
            cameraAt(cx, cy, -5 * u);
            const lensX = cx + 21, lensY = cy;
            const flash = t >= 1.35 && t <= 1.7 ? Math.sin(clamp((t - 1.35) / 0.35, 0, 1) * Math.PI) : 0;
            fade(R.cameraFlash, flash * 0.45);
            burst(t, 1.35, lensX, lensY);
            sparkleFx(t, 2.2, 3.0, cx, cy - 12);
        } },
        'look-at': { dur: 3.6, hold: 0.8, parts: ['char', 'butterfly'], frame(t) {
            // 蝴蝶飞进画面，小人抬头伸手指着蝴蝶看
            const p = STAND(150);
            const u = clamp(t / 1.0, 0, 1);
            const bx = lerp(420, 286, easeOut(u)) + Math.sin(t * 2.4) * 10;
            const by = lerp(70, 112, easeInOut(u)) + Math.sin(t * 3.1) * 8;
            butterflyAt(bx, by, 0.38 + 0.62 * Math.abs(Math.sin(t * 9)), 1.35);
            p.face = t < 0.6 ? 'o' : (t > 2.8 ? 'happy' : 'open');
            p.head = -10 * u + 2 * Math.sin(t * 3);
            setPose(p);
            aimWorld(p, true, bx, by, clamp(t / 0.9, 0, 1));
            setPose(p);
            sparkleFx(t, 2.7, 3.4, bx, by);
        } },
        'wash-my-face': { dur: 3.6, hold: 0.8, parts: ['char', 'washBasin'], frame(t) {
            // 站在洗脸盆前，双手捧水搓脸，水龙头流水、溅起水花，洗完抬头笑
            const p = STAND(192);
            const wash = t > 0.55 && t < 2.7;
            p.lean = kf(t, [[0, 0], [0.55, 16], [2.6, 16], [3.1, 0]]);
            p.head = kf(t, [[0, 0], [0.7, 12], [2.5, 12], [3.0, 0]]) + (wash ? 3 * Math.sin(t * 10) : 0);
            p.face = t > 2.7 ? 'happy' : (wash ? 'closed' : 'open');
            setPose(p);
            const face = headWorld(p, 6, -8);
            const restF = handWorld(p, true), restB = handWorld(p, false);
            if (wash) {
                const wig = t * 14;
                aimWorld(p, true, face[0] + 4 + 3 * Math.sin(wig), face[1] + 3 + 2 * Math.cos(wig));
                aimWorld(p, false, face[0] - 4 + 3 * Math.cos(wig), face[1] + 5 + 2 * Math.sin(wig));
            } else if (t <= 0.55) {
                const u = easeInOut(t / 0.55);
                aimWorld(p, true, lerp(restF[0], face[0] + 4, u), lerp(restF[1], face[1] + 3, u));
                aimWorld(p, false, lerp(restB[0], face[0] - 4, u), lerp(restB[1], face[1] + 5, u));
            } else {
                const u = easeInOut(clamp((t - 2.7) / 0.5, 0, 1));
                aimWorld(p, true, lerp(face[0] + 4, restF[0], u), lerp(face[1] + 3, restF[1], u));
                aimWorld(p, false, lerp(face[0] - 4, restB[0], u), lerp(face[1] + 5, restB[1], u));
            }
            setPose(p);
            fade(R.washStream, wash ? 0.85 : 0);
            if (wash) {
                foamFx(t, face[0], face[1], 0.55, 2.7);
                splash(t, 260, 174);
            }
            sparkleFx(t, 2.9, 3.5, face[0], face[1] - 10);
        } },
        'do-exercise': { dur: 4.0, hold: 0.8, parts: ['char', 'mat'], frame(t) {
            // 躺在运动垫上做仰卧起坐：手抱头，上身抬起 → 躺下，连续做三个
            // rot=-90 为平躺，rot=0 为坐起；膝盖始终弯曲
            const LY = { ...STAND(200), y: 192, rot: -90, face: 'effort', lean: 0,
                aF: [112, 74], aB: [104, 78], lF: [74, 78], lB: [62, 92] };
            const UP = { ...STAND(200), y: 200, rot: -18, face: 'effort', lean: 12,
                aF: [138, 82], aB: [130, 86], lF: [90, 90], lB: [80, 100] };
            const DOWN = { ...LY, face: 'happy' };
            const p = poseAt(t, [
                [0, DOWN], [0.5, UP], [1.05, LY], [1.25, LY],
                [1.75, UP], [2.3, LY], [2.5, LY],
                [3.0, UP], [3.5, LY]
            ]);
            p.head = 4 * Math.sin(t * 4);
            setPose(p);
            // 双脚始终踩在运动垫上，屁股不离开垫面
            aimLegWorld(p, true, 238, 207);
            aimLegWorld(p, false, 224, 207);
            setPose(p);
            dust(t, 0.55, 200, GROUND);
            dust(t, 1.8, 200, GROUND);
            dust(t, 3.05, 200, GROUND);
            sparkleFx(t, 2.7, 3.5, 200, 100);
        } },
        'go-out': { dur: 4.2, hold: 0.8, parts: ['char', 'door'], frame(t) {
            // 走到门口 → 拉开门 → 从门里走出去（进入门洞后隐去），门在身后关上
            const T_WALK = 1.7, T_OPEN = 2.5, T_GO = 3.5;
            const p = STAND(100);
            set(R.body, 'opacity', 1);
            set(R.charShadow, 'opacity', 1);
            if (t < T_WALK) {
                // 从屋里走到门前，门还是关着的
                const u = easeInOut(t / T_WALK);
                p.x = lerp(100, 235, u);
                // 3 步走完 135px（每步 45px），平均 79.4px/s
                gait(p, t + 0.2833, 1.1333, 23.7, 36, 14, 12, 2);
                p.face = 'open';
                setPose(p);
                setDoor(0);
            } else if (t < T_OPEN) {
                // 站在门边，伸手抓住把手，把门拉开
                p.x = 235;
                const WALK_END = { ...STAND(235), lF: [-23.7, 0], lB: [23.7, 0], aF: [14, 12], aB: [-14, 12] };
                Object.assign(p, poseAt(t, [[T_WALK, WALK_END], [T_WALK + 0.25, { ...STAND(235), lean: 3 }]]));
                setPose(p);
                const u = easeInOut(clamp((t - T_WALK) / (T_OPEN - T_WALK), 0, 1));
                const d = setDoor(52 * u);
                // 先摆着手走近，再抬手搭上把手
                aimWorld(p, true, d.hxp, d.hyp, easeInOut(clamp((t - T_WALK) / 0.3, 0, 1)));
                setPose(p);
            } else if (t < T_GO) {
                // 门已打开，走出去；走进门洞后逐渐隐去
                const u = easeInOut(clamp((t - T_OPEN) / (T_GO - T_OPEN), 0, 1));
                p.x = lerp(235, 370, u);
                // 3 步跑出门（每步 45px），平均 135px/s
                gait(p, (t - T_OPEN) + 0.1667, 0.6667, 23.7, 36, 14, 12, 2);
                p.face = 'happy';
                // 起脚瞬间把步态从站姿混进来，避免腿瞬移 20°
                const settle = easeInOut(clamp((t - T_OPEN) / 0.2, 0, 1));
                p.lF = [lerp(3, p.lF[0], settle), p.lF[1] * settle];
                p.lB = [lerp(-3, p.lB[0], settle), p.lB[1] * settle];
                p.lean = lerp(3, 0, settle);
                p.aB = [lerp(-10, p.aB[0], settle), lerp(8, p.aB[1], settle)];
                setPose(p);
                setDoor(52);
                // 松手：扶着把手的胳膊慢慢放下，接回摆臂
                const hold = 1 - easeInOut(clamp((t - T_OPEN) / 0.3, 0, 1));
                if (hold > 0) {
                    const d = setDoor(52);
                    aimWorld(p, true, d.hxp, d.hyp, hold);
                    setPose(p);
                }
                const away = clamp((p.x - 280) / 60, 0, 1);
                set(R.body, 'opacity', (1 - away).toFixed(2));
                set(R.charShadow, 'opacity', (1 - away).toFixed(2));
            } else {
                // 人已经在门外，门缓缓关上
                set(R.body, 'opacity', 0);
                set(R.charShadow, 'opacity', 0);
                const close = easeInOut(clamp((t - T_GO) / 0.6, 0, 1));
                setDoor(52 * (1 - close));
            }
        } },
        'see': { dur: 3.6, hold: 0.8, parts: ['char', 'rainbow'], frame(t) {
            // 雨过天晴，彩虹慢慢出现，小人抬头看见，惊喜地笑
            const appear = easeInOut(clamp((t - 0.25) / 1.1, 0, 1));
            const sc = 0.78 + 0.22 * appear;
            set(R.rainbow, 'transform', `translate(200 210) scale(${sc.toFixed(3)}) translate(-200 -210)`);
            fade(R.rainbow, appear * 0.95);
            const p = STAND(200);
            p.face = t < 1.0 ? 'o' : (t > 2.35 ? 'happy' : 'open');
            p.head = -10 * appear + 2 * Math.sin(t * 2.2);
            p.lean = -2 * appear;
            setPose(p);
            if (t > 0.85 && t < 2.15) {
                aimWorld(p, true, p.x + 12, HIP_Y - 58);
                setPose(p);
            }
            sparkleFx(t, 2.45, 3.35, 292, 92);
        } },
        'watch-tv': { dur: 3.6, hold: 0.8, parts: ['char', 'chair', 'tv'], frame(t) {
            // 坐在椅子上看电视，屏幕里的太阳、小山和星星动起来
            const p = SIT(244);
            p.face = t > 2.5 ? 'happy' : 'open';
            p.head = 2 + 1.5 * Math.sin(t * 2.2);
            p.lean = 4;
            setPose(p);
            const colors = ['#bae6fd', '#bfdbfe', '#c7d2fe', '#fde68a', '#bae6fd'];
            set(R.tvScreen, 'fill', colors[Math.floor(t * 4) % colors.length]);
            set(R.tvSun, 'transform', `translate(0 ${(2.5 * Math.sin(t * 2.4)).toFixed(1)})`);
            set(R.tvHill, 'transform', `translate(0 ${(1.2 * Math.cos(t * 2)).toFixed(1)})`);
            set(R.tvStar, 'transform', `translate(${(6 * Math.sin(t * 2.6)).toFixed(1)} ${(-4 * Math.cos(t * 2.6)).toFixed(1)}) rotate(${(18 * Math.sin(t * 3)).toFixed(1)})`);
        } },
        'talk': { dur: 3.8, hold: 0.8, parts: ['char', 'friend', 'bubbleA', 'bubbleB'], frame(t) {
            // 两个小伙伴面对面聊天，轮流冒出对话气泡
            const p = STAND(140);
            p.face = 'happy';
            p.head = 2;
            setPose(p);
            const gest = t < 1.3 || (t > 2.3 && t < 3.2);
            if (gest) {
                aimWorld(p, true, 194, HIP_Y - 48);
                setPose(p);
            }
            set(R.friend, 'transform', `translate(320 ${(212 + 2 * Math.sin(t * 3)).toFixed(1)})`);
            const aOn = (t > 0.3 && t < 1.25) || (t > 2.35 && t < 3.25);
            const bOn = t > 1.35 && t < 2.25;
            const popA = aOn ? 0.85 + 0.05 * Math.sin(t * 5) : 0.85;
            const popB = bOn ? 0.85 + 0.05 * Math.sin(t * 5) : 0.85;
            bubbleAt(R.bubbleA, 130, 66, popA, "Let's play!", 13, aOn ? 1 : 0);
            bubbleAt(R.bubbleB, 306, 72, popB, 'Good idea!', 13, bOn ? 1 : 0);
        } },
        'say': { dur: 3.0, hold: 0.9, parts: ['char', 'bubbleA'], frame(t) {
            // 开口说话，头顶冒出对话气泡，手做一个说话的手势
            const p = STAND(168);
            const pop = easeOutBack(clamp((t - 0.25) / 0.35, 0, 1));
            p.face = 'happy';
            p.head = 2;
            p.lean = 3;
            setPose(p);
            aimWorld(p, true, p.x + 32, HIP_Y - 42, clamp((t - 0.15) / 0.4, 0, 1));
            setPose(p);
            bubbleAt(R.bubbleA, 205, 66, 0.55 + 0.45 * pop, "I'm happy!", 14, t > 0.2 ? 1 : 0);
        } },
        'ask': { dur: 3.2, hold: 0.8, parts: ['char', 'storyBubble'], frame(t) {
            // 好奇地歪头，举起一只手，冒出一个大大的问号
            const p = STAND(170);
            p.face = t > 2.4 ? 'happy' : 'think';
            p.head = 7 + 2 * Math.sin(t * 2);
            p.lean = 4;
            setPose(p);
            aimWorld(p, true, p.x + 12, HIP_Y - 62, clamp((t - 0.15) / 0.4, 0, 1));
            setPose(p);
            const pop = easeOutBack(clamp((t - 0.3) / 0.35, 0, 1));
            bubbleAt(R.storyBubble, 212, 58, 0.62 + 0.38 * pop, 'Can you help me?', 12.5, t > 0.25 ? 1 : 0);
        } },
        'answer': { dur: 3.2, hold: 0.8, parts: ['char', 'bubbleA'], frame(t) {
            // 自信地举手回答，冒出一个带感叹号的回答气泡
            const p = STAND(170);
            p.face = 'happy';
            p.head = -2;
            p.lean = 2;
            setPose(p);
            aimWorld(p, true, p.x + 28, HIP_Y - 78, clamp((t - 0.2) / 0.45, 0, 1));
            setPose(p);
            const pop = easeOutBack(clamp((t - 0.35) / 0.35, 0, 1));
            bubbleAt(R.bubbleA, 212, 62, 0.55 + 0.45 * pop, 'Yes!', 18, t > 0.3 ? 1 : 0);
            sparkleFx(t, 2.35, 3.1, 212, 86);
        } },
        'row-a-boat': { dur: 3.8, hold: 0.4, parts: ['char', 'boat', 'water'], frame(t, tc) {
            // 坐在小木船上划桨：船身随水面轻轻起伏，两支船桨交替划水
            setWater(tc);
            const bob = 1.6 * Math.sin(t * 2.4);
            set(R.boatBack, 'transform', `translate(0 ${bob.toFixed(1)})`);
            set(R.boatFront, 'transform', `translate(0 ${bob.toFixed(1)})`);
            const p = { ...STAND(200), y: 150 + bob, lean: 8, lF: [76, 76], lB: [66, 86], face: 'happy' };
            const swing = Math.sin(t * 3.1);
            const angles = [14 * swing, -14 * swing];
            // 船桨绕桨架摆动，手跟着桨柄走，真正“握在桨上”
            R.oars.forEach((oar, i) => {
                set(oar, 'transform', `translate(${R.oarPivots[i][0]} ${(R.oarPivots[i][1] + bob).toFixed(1)}) rotate(${angles[i].toFixed(1)})`);
            });
            const handle = i => {
                const [x, y] = rot(R.oarHandles[i][0], R.oarHandles[i][1], angles[i]);
                return [R.oarPivots[i][0] + x, R.oarPivots[i][1] + bob + y];
            };
            const hL = handle(0), hR = handle(1);
            setPose(p);
            aimWorld(p, false, hL[0], hL[1]);
            aimWorld(p, true, hR[0], hR[1]);
            setPose(p);
            splash(t, 112, 184);
            splash(t, 288, 184);
        } },
        'tell-a-story': { dur: 3.8, hold: 0.8, parts: ['char', 'book', 'storyBubble'], frame(t) {
            // 捧着一本故事书，一边比划一边讲，头顶冒出故事气泡
            const p = STAND(150);
            p.face = 'happy';
            p.head = 3;
            p.lean = 4;
            setPose(p);
            const h = handWorld(p, true);
            set(R.book, 'transform', `translate(${(h[0] - 8).toFixed(1)} ${(h[1] + 5).toFixed(1)}) rotate(-16)`);
            aimWorld(p, true, h[0] - 2, h[1] + 7);
            aimWorld(p, false, p.x + 34, HIP_Y - 42, clamp((t - 0.2) / 0.5, 0, 1));
            setPose(p);
            const pop = easeOutBack(clamp((t - 0.35) / 0.4, 0, 1));
            bubbleAt(R.storyBubble, 210, 58, 0.62 + 0.38 * pop, 'Once upon a time...', 13, t > 0.3 ? 1 : 0);
            sparkleFx(t, 2.6, 3.4, 236, 82);
        } },
        'look-at-the-blackboard': { dur: 3.6, hold: 0.8, parts: ['char', 'blackboard'], frame(t) {
            // 面向黑板，抬头认真看，黑板上的星星和字母逐渐写出来
            const p = STAND(252, -1);
            p.face = t > 2.8 ? 'happy' : 'open';
            p.head = -8 - 1.5 * Math.sin(t * 1.8);
            p.lean = -2;
            setPose(p);
            aimWorld(p, true, 156, 110, clamp((t - 0.2) / 0.6, 0, 1));
            setPose(p);
            const draw = clamp((t - 0.7) / 1.35, 0, 1);
            set(R.chalkStar, 'stroke-dashoffset', (100 * (1 - draw)).toFixed(1));
            fade(R.chalkStar, draw > 0 ? 0.95 : 0);
            fade(R.chalkText, clamp((t - 2.0) / 0.45, 0, 1));
            sparkleFx(t, 2.7, 3.4, 128, 100);
        } },
        'blow': { dur: 4.2, hold: 0.8, parts: ['char', 'cake'], frame(t) {
            // 生日蛋糕上三根蜡烛亮着：闭眼许愿 → 凑近吹气 → 火苗被吹歪、依次熄灭 → 青烟升起 → 笑
            const p = STAND(128);
            p.lean = kf(t, [[0, 0], [0.55, 0], [0.95, 2], [1.3, 14], [2.55, 14], [2.85, 0], [4.2, 0]]);
            p.head = kf(t, [[0, 0], [0.55, 0], [0.95, 7], [1.3, 2], [4.2, 2]]);
            p.face = t < 0.5 ? 'open' : t < 1.3 ? 'closed' : t < 2.6 ? 'o' : 'happy';
            setPose(p);
            // 许愿时双手在胸前合拢；吹气时手轻轻搭在桌沿
            const wish = clamp((t - 0.5) / 0.25, 0, 1) * (1 - clamp((t - 1.1) / 0.25, 0, 1));
            if (wish > 0) {
                aimWorld(p, true, p.x + 13, p.y - 36, wish);
                aimWorld(p, false, p.x + 17, p.y - 37, wish);
            }
            const leanHands = clamp((t - 1.2) / 0.3, 0, 1) * (1 - clamp((t - 2.55) / 0.3, 0, 1));
            if (leanHands > 0) {
                aimWorld(p, true, 168, 142, leanHands);
                aimWorld(p, false, 172, 143, leanHands);
            }
            setPose(p);

            const BLOW0 = 1.45, BLOW1 = 2.55;
            const OUT = [2.02, 2.2, 2.38];
            R.flames.forEach((fg, i) => {
                const ex = OUT[i];
                let ang = 3 * Math.sin(t * 7 + i * 1.4);
                let sx = 0.96 + 0.05 * Math.sin(t * 9 + i * 2), sy = 0.96 + 0.07 * Math.sin(t * 11 + i);
                if (t >= BLOW0) {
                    const k = clamp((t - BLOW0) / 0.22, 0, 1);
                    ang = lerp(ang, 24 + 11 * Math.sin(t * 27 + i * 2.1), k);
                    sx = lerp(sx, 0.84, k); sy = lerp(sy, 0.98, k);
                }
                if (t > ex - 0.18 && t <= ex) {
                    const k = clamp((t - (ex - 0.18)) / 0.18, 0, 1);
                    sy *= 1 - 0.85 * k; sx *= 1 - 0.35 * k;
                }
                fade(fg, t > ex ? 0 : 1);
                set(fg, 'transform', `translate(${CANDLE_X[i]} ${CANDLE_TOP}) rotate(${ang.toFixed(1)}) scale(${sx.toFixed(2)} ${sy.toFixed(2)})`);
                // 熄灭后的一缕青烟
                const age = t - ex, sm = R.smoke[i];
                if (age > 0 && age < 1.3) {
                    const q = age / 1.3, h = 34 * easeOut(q);
                    let d = '';
                    for (let k = 0; k <= 6; k++) {
                        const s = k / 6;
                        const sxk = CANDLE_X[i] + Math.sin(s * 5.2 + age * 4.5 + i * 1.3) * (1.5 + 5 * s);
                        const syk = CANDLE_TOP - 1 - h * s;
                        d += (k ? ' L' : 'M') + sxk.toFixed(1) + ' ' + syk.toFixed(1);
                    }
                    set(sm, 'd', d);
                    fade(sm, 0.75 * Math.sin(Math.min(1, q * 2.5) * Math.PI * 0.5) * (1 - q));
                } else fade(sm, 0);
            });
            // 从嘴边吹向蜡烛的三股气流
            const bm = headWorld(p, 9, -8.5);
            const wu = Math.min(clamp((t - BLOW0) / 0.13, 0, 1), clamp((BLOW1 - t) / 0.15, 0, 1));
            R.wind.forEach((w, i) => {
                if (wu <= 0) { fade(w, 0); return; }
                const tx = CANDLE_X[i], ty = CANDLE_TOP - 5;
                set(w, 'd', `M${bm[0].toFixed(1)} ${(bm[1] + (i - 1) * 1.8).toFixed(1)} Q${(bm[0] + (tx - bm[0]) * 0.45).toFixed(1)} ${(bm[1] - 8 + i * 5).toFixed(1)} ${tx} ${ty}`);
                set(w, 'stroke-dashoffset', (-((t * 220) % 22)).toFixed(1));
                fade(w, 0.85 * wu);
            });
            sparkleFx(t, 2.9, 3.7, 206, 84);
        } },
        'carry': { dur: 5.4, hold: 0.8, parts: ['char', 'parcel'], frame(t) {
            // 弯腰抱起地上的纸箱 → 抱着走两步 → 俯身轻轻放下 → 直起身来
            const X0 = 95, X1 = 195;
            const BC1 = X0 + 14, BC2 = X1 + 37;          // 抱在胸前的箱子中心 x、放下后的箱子中心 x
            const GROUND_BOX = { x: 141, y: 196 };
            const BEND = plant({ ...STAND(X0), lean: 46, lF: [86, 136], lB: [79, 129], head: 10 });
            aimWorld(BEND, true, GROUND_BOX.x + 22, GROUND_BOX.y - 10);
            aimWorld(BEND, false, GROUND_BOX.x - 22, GROUND_BOX.y - 10);
            const BEND2 = plant({ ...STAND(X1), lean: 46, lF: [86, 136], lB: [79, 129], head: 10 });
            aimWorld(BEND2, true, BC2 + 22, 186);
            aimWorld(BEND2, false, BC2 - 22, 186);
            const HOLD = { ...STAND(X0), lean: -3, head: 2 };
            let p, box;
            if (t < 0.35) {
                p = { ...STAND(X0), lean: 2, head: 6 };
                box = { ...GROUND_BOX };
            } else if (t < 0.95) {
                const u = easeInOut((t - 0.35) / 0.6);
                p = mixPose({ ...STAND(X0), lean: 2, head: 6 }, BEND, u); plant(p);
                box = { ...GROUND_BOX };
            } else if (t < 1.15) {
                p = { ...BEND };
                box = { ...GROUND_BOX };
            } else if (t < 1.75) {
                const u = easeInOut((t - 1.15) / 0.6);
                p = mixPose(BEND, HOLD, u); plant(p);
                box = { x: lerp(GROUND_BOX.x, BC1, u), y: lerp(GROUND_BOX.y, 134, u) };
                aimWorld(p, true, box.x + 20, box.y - 6);
                aimWorld(p, false, box.x - 20, box.y - 6);
            } else if (t < 2.0) {
                p = { ...HOLD };
                box = { x: p.x + 14, y: p.y - 22 };
                aimWorld(p, true, box.x + 20, box.y - 6);
                aimWorld(p, false, box.x - 20, box.y - 6);
            } else if (t < 3.6) {
                const w = (t - 2.0) / 1.6;
                p = { ...HOLD, x: lerp(X0, X1, w) };
                gait(p, t - 2.0, 1.6, 26.5, 40, 16, 12, 0);
                const inU = clamp((t - 2.0) / 0.18, 0, 1);
                if (inU < 1) { const a = { ...HOLD, x: p.x }; plant(a); p = mixPose(a, p, easeInOut(inU)); plant(p); }
                box = { x: p.x + 14, y: p.y - 22 };
                aimWorld(p, true, box.x + 20, box.y - 6);
                aimWorld(p, false, box.x - 20, box.y - 6);
            } else if (t < 3.85) {
                const u = easeInOut((t - 3.6) / 0.25);
                const g0 = { ...HOLD, x: X1 }; gait(g0, 0, 1.6, 26.5, 40, 16, 12, 0);
                p = mixPose(g0, { ...HOLD, x: X1 }, u); plant(p);
                box = { x: p.x + 14, y: p.y - 22 };
                aimWorld(p, true, box.x + 20, box.y - 6);
                aimWorld(p, false, box.x - 20, box.y - 6);
            } else if (t < 4.45) {
                const u = easeInOut((t - 3.85) / 0.6);
                p = mixPose({ ...HOLD, x: X1 }, BEND2, u); plant(p);
                box = { x: lerp(X1 + 14, BC2, u), y: lerp(134, GROUND_BOX.y, u) };
                aimWorld(p, true, box.x + 20, box.y - 6);
                aimWorld(p, false, box.x - 20, box.y - 6);
            } else if (t < 4.95) {
                const u = easeInOut((t - 4.45) / 0.5);
                p = mixPose(BEND2, { ...STAND(X1), face: 'happy' }, u); plant(p);
                box = { x: BC2, y: GROUND_BOX.y };
            } else {
                p = { ...STAND(X1), face: 'happy' };
                box = { x: BC2, y: GROUND_BOX.y };
            }
            if (t >= 2.0 && t < 4.45) p.face = 'happy';
            if (t >= 4.85) p.face = 'happy';
            setPose(p);
            set(R.parcel, 'transform', `translate(${box.x.toFixed(1)} ${box.y.toFixed(1)})`);
            const sh = Math.max(0.6, 1 - (GROUND_BOX.y - box.y) / 200);
            set(R.parcelShadow, 'transform', `translate(${box.x.toFixed(1)} 0) scale(${sh.toFixed(2)} 1)`);
            if (t >= 4.45) dust(t, 4.45, BC2, 208);
        } }
    };

    // ============================================================
    //  播放控制
    // ============================================================
    let cur = null, raf = 0, t0 = 0;
    const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    function resetDynamic() {
        scroll(0, 0);
        if (R.body.parentNode !== R.char) R.char.appendChild(R.body);   // around 会把小人挪到箱子后面的图层
        [R.guide, R.handFx, R.bulb, R.bookPage, R.sunFill, R.orbit, R.arrow, R.focus,
            ...R.zzz, ...R.speedLines, ...R.dust, ...R.trail, ...R.splash,
            ...R.notes, ...R.numbers, ...R.burst, ...R.tears, ...R.dots, ...R.has, ...R.foam, ...R.sparks, ...R.wind, ...R.smoke
        ].forEach(n => fade(n, 0));
        show(R.handF, true);
        set(R.body, 'opacity', 1);
        set(R.charShadow, 'opacity', 1);
        set(R.mouth, 'ry', 2.6);
        fade(R.blanket, 0);
        set(R.rope, 'd', '');
        set(R.kiteString, 'd', '');
        set(R.skipRope, 'd', '');
        if (R.skipRope.parentNode !== R.propsFront) R.propsFront.appendChild(R.skipRope);
        R.writeLines.forEach(l => set(l, 'stroke-dashoffset', 100));
        set(R.sunCircle, 'stroke-dashoffset', 100);
        R.sunRays.forEach(r => set(r, 'stroke-dashoffset', 100));
        [R.apple, R.cup, R.ball, R.pencil, R.brush, R.toothbrush, R.book, R.kite, R.fball.root, R.bball.root,
            R.camera, R.butterfly]
            .forEach(n => set(n, 'transform', 'translate(-999 -999)'));
        fade(R.cameraFlash, 0);
        fade(R.washStream, 0);
        fade(R.rainbow, 0);
        fade(R.bubbleA.root, 0);
        fade(R.bubbleB.root, 0);
        fade(R.storyBubble.root, 0);
        set(R.chalkStar, 'stroke-dashoffset', 100);
        fade(R.chalkStar, 0);
        fade(R.chalkText, 0);
        [R.ballShadow, R.fball.sh, R.bball.sh].forEach(n => fade(n, 0));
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
    CAT_LABEL: { prep: '介词', verb: '动作' },
    state: { cat: 'prep', currentId: null, query: '' },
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
        this.bindSearch();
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

    bindSearch() {
        const input = document.getElementById('animSearch');
        const box = document.getElementById('animSearchBox');
        const clear = document.getElementById('animSearchClear');
        if (!input || input.dataset.bound) return;
        input.dataset.bound = '1';
        input.addEventListener('input', () => {
            this.state.query = input.value.trim();
            if (box) box.classList.toggle('has-query', !!this.state.query);
            this.renderGrid();
        });
        input.addEventListener('keydown', e => {
            if (e.key === 'Enter') {
                const first = this.searchAll(this.state.query)[0];
                if (first) this.selectWord(first.item.id);
            } else if (e.key === 'Escape') {
                this.clearSearch();
            }
        });
        if (clear) clear.addEventListener('click', () => {
            this.clearSearch();
            input.focus();
        });
    },

    clearSearch() {
        const input = document.getElementById('animSearch');
        const box = document.getElementById('animSearchBox');
        this.state.query = '';
        if (input) input.value = '';
        if (box) box.classList.remove('has-query');
        this.renderGrid();
    },

    items(cat) {
        return this.data[cat || this.state.cat] || [];
    },

    // 在所有分类里找词（搜索结果可能来自另一个分类），返回 { item, cat }
    findEntry(id) {
        for (const cat of Object.keys(this.data)) {
            const item = this.data[cat].find(entry => entry.id === id);
            if (item) return { item, cat };
        }
        return null;
    },

    findItem(id) {
        const entry = this.findEntry(id);
        return entry ? entry.item : null;
    },

    currentItem() {
        return this.findItem(this.state.currentId);
    },

    // 切换当前分类：更新标签高亮和舞台上的 data-cat
    setCategory(cat) {
        this.state.cat = cat;
        const stage = document.getElementById('animStage');
        if (stage) stage.dataset.cat = cat;
        document.querySelectorAll('.anim-tab').forEach(tab => {
            tab.classList.toggle('active', tab.dataset.cat === cat);
        });
    },

    // ---------- 搜索 ----------
    normalize(s) {
        return String(s).toLowerCase().replace(/[\s\-'’…]/g, '');
    },
    // 编辑距离，超过 cap 就提前返回（够用了，词库很小）。相邻两个字母打反只算一个错
    levenshtein(a, b, cap) {
        if (Math.abs(a.length - b.length) > cap) return cap + 1;
        let prev2 = null;
        let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
        for (let i = 1; i <= a.length; i++) {
            const cur = [i];
            let best = i;
            for (let j = 1; j <= b.length; j++) {
                const cost = a[i - 1] === b[j - 1] ? 0 : 1;
                cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + cost);
                if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
                    cur[j] = Math.min(cur[j], prev2[j - 2] + 1);
                }
                if (cur[j] < best) best = cur[j];
            }
            if (best > cap) return cap + 1;
            prev2 = prev;
            prev = cur;
        }
        return prev[b.length];
    },
    isSubsequence(q, s) {
        let i = 0;
        for (let j = 0; i < q.length && j < s.length; j++) if (q[i] === s[j]) i++;
        return i === q.length;
    },
    // 给一个词打分：<0 表示不匹配，分数越高越靠前。
    // 由严到松：完全相同 → 开头 → 包含（英文忽略空格/连字符）→ 字母按顺序出现（漏字母）→ 编辑距离（打错字母）
    matchScore(item, q) {
        const nq = this.normalize(q), nen = this.normalize(item.en), nzh = this.normalize(item.zh);
        const kws = (item.kw || []).map(k => this.normalize(k));
        if (!nq) return -1;
        if (nen === nq || nzh === nq) return 100;
        if (nen.startsWith(nq)) return 92;
        if (nzh.startsWith(nq)) return 90;
        if (nen.includes(nq)) return 82;
        if (nzh.includes(nq) || kws.some(k => k.includes(nq))) return 80;
        if (nq.length < 3) return -1;             // 一两个字母不做模糊匹配，免得结果满天飞
        if (this.isSubsequence(nq, nen)) return 60;
        const d = this.levenshtein(nq, nen, 2);
        if (d === 1) return 50;
        if (d === 2 && nq.length >= 5) return 40;
        return -1;
    },
    searchAll(q) {
        const out = [];
        for (const cat of Object.keys(this.data)) {
            this.data[cat].forEach((item, i) => {
                const score = this.matchScore(item, q);
                if (score >= 0) out.push({ item, cat, score, i });
            });
        }
        const cur = this.state.cat;
        out.sort((a, b) => b.score - a.score || (a.cat === b.cat ? a.i - b.i : (a.cat === cur ? -1 : 1)));
        return out;
    },
    // 把英文里被匹配到的字母标出来（只对「包含」这类匹配有效，模糊匹配不高亮）
    highlightEn(en, nq) {
        const chars = [...en];
        const keep = chars.map(c => !/[\s\-'’…]/.test(c));
        const nen = chars.filter((_, i) => keep[i]).join('').toLowerCase();
        const at = nen.indexOf(nq);
        let html = '', k = 0, open = false;
        chars.forEach((ch, i) => {
            if (!keep[i]) {
                if (open) { html += '</mark>'; open = false; }
                html += this.escapeHtml(ch);
                return;
            }
            const hit = at >= 0 && k >= at && k < at + nq.length;
            if (hit && !open) { html += '<mark>'; open = true; }
            if (!hit && open) { html += '</mark>'; open = false; }
            html += this.escapeHtml(ch);
            k++;
        });
        return open ? html + '</mark>' : html;
    },
    cardHtml(item, tag) {
        const nq = tag && this.state.query ? this.normalize(this.state.query) : '';
        const en = tag ? this.highlightEn(item.en, nq) : this.escapeHtml(item.en);
        return `
            <button class="anim-word-card${item.id === this.state.currentId ? ' active' : ''}" data-id="${this.escapeAttr(item.id)}">
                <span class="anim-card-top"><span class="anim-card-en">${en}</span>${tag ? `<span class="anim-card-tag">${tag}</span>` : ''}</span>
                <span class="anim-card-zh">${this.escapeHtml(item.zh)}</span>
            </button>
        `;
    },

    selectCategory(cat, opts = {}) {
        const list = this.data[cat] ? cat : 'prep';
        this.setCategory(list);
        this.clearSearch();
        const first = this.items()[0];
        if (first) this.selectWord(first.id, { playSound: !opts.silent });
    },

    renderGrid() {
        const grid = document.getElementById('animWordGrid');
        if (!grid) return;
        const q = this.state.query;
        let cards, summary = '';
        if (!q) {
            cards = this.items().map(item => this.cardHtml(item)).join('');
        } else {
            const found = this.searchAll(q);
            cards = found.length
                ? found.map(r => this.cardHtml(r.item, this.CAT_LABEL[r.cat])).join('')
                : `<div class="anim-empty">没有找到「${this.escapeHtml(q)}」<br>试试少打几个字母，或者换个说法</div>`;
            summary = found.length ? `找到 ${found.length} 个` : '';
        }
        grid.innerHTML = cards;
        const s = document.getElementById('animSearchSummary');
        if (s) s.textContent = summary;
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
        const entry = this.findEntry(id);
        if (!entry) return;
        const item = entry.item;
        this.state.currentId = item.id;
        // 词可能来自另一个分类的搜索结果：让标签跟着切过去，这样清空搜索后列表里就是它所在的那一列
        this.setCategory(entry.cat);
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
