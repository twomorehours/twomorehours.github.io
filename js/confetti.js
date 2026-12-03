// 礼花枪：全对通关时在游戏界面上炸开的彩带动画（原生 Canvas，无依赖）
// 用法：Confetti.celebrate(容器元素)
// 三支礼花枪分别从容器左下、右下、底部中央朝上喷射，彩带最高飞到容器约 3/4 高度，
// 覆盖游戏界面的大部分区域后飘落消失。
const Confetti = (function () {
    const COLORS = ['#f59e0b', '#ef4444', '#ec4899', '#8b5cf6', '#3b82f6', '#10b981', '#facc15', '#ffffff'];
    const EMOJI = ['🎉', '⭐', '🎊', '❤️', '✨'];
    let canvas = null, ctx = null, raf = 0, parts = [], flashes = [], last = 0;
    let gravity = 0, floor = Infinity;

    function ensureCanvas() {
        if (canvas) return;
        canvas = document.createElement('canvas');
        canvas.className = 'confetti-canvas';
        canvas.setAttribute('aria-hidden', 'true');
        document.body.appendChild(canvas);
        ctx = canvas.getContext('2d');
        resize();
        window.addEventListener('resize', resize);
    }
    function resize() {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = Math.round(innerWidth * dpr);
        canvas.height = Math.round(innerHeight * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    // 从 (ox, oy) 朝 angleDeg 方向（-90 为正上方，0 为右）喷射 n 个彩带，其中 emojiN 个是表情
    function shoot(ox, oy, angleDeg, spread, speed, n, emojiN, ttlBase, termUnit) {
        for (let i = 0; i < n; i++) {
            const a = (angleDeg + (Math.random() - 0.5) * spread) * Math.PI / 180;
            const v = speed * (0.5 + Math.random() * 0.6);           // 快慢不一：有的冲到顶，有的散在半空
            const r = Math.random();
            parts.push({
                x: ox, y: oy,
                vx: Math.cos(a) * v, vy: Math.sin(a) * v,
                w: 7 + Math.random() * 6,
                color: COLORS[(Math.random() * COLORS.length) | 0],
                rot: Math.random() * Math.PI, spin: (Math.random() - 0.5) * 14,
                flip: Math.random() * Math.PI * 2, flipSpeed: 6 + Math.random() * 9,
                sway: Math.random() * Math.PI * 2, swayAmp: 25 + Math.random() * 60,
                shape: i < emojiN ? 2 : (r < 0.22 ? 1 : 0),            // 0 彩带 1 圆点 2 表情
                emoji: EMOJI[(Math.random() * EMOJI.length) | 0],
                term: (0.2 + Math.random() * 0.22) * termUnit,          // 下落终端速度：像纸片一样慢慢飘
                life: 0, ttl: ttlBase + Math.random() * 1.4
            });
        }
    }

    function frame(now) {
        const dt = Math.min(0.033, (now - last) / 1000 || 0.016);
        last = now;
        ctx.clearRect(0, 0, innerWidth, innerHeight);

        // 枪口的白色闪光：一圈扩散的环 + 放射短线
        flashes = flashes.filter(f => now - f.t0 < 320);
        for (const f of flashes) {
            const u = (now - f.t0) / 320;
            ctx.globalAlpha = 1 - u;
            ctx.strokeStyle = '#fff';
            ctx.lineWidth = 4 * (1 - u) + 1;
            ctx.beginPath();
            ctx.arc(f.x, f.y, 12 + 70 * u, 0, Math.PI * 2);
            ctx.stroke();
            ctx.beginPath();
            for (let i = 0; i < 10; i++) {
                const a = i * Math.PI / 5 + u * 0.6;
                ctx.moveTo(f.x + Math.cos(a) * (10 + 30 * u), f.y + Math.sin(a) * (10 + 30 * u));
                ctx.lineTo(f.x + Math.cos(a) * (30 + 70 * u), f.y + Math.sin(a) * (30 + 70 * u));
            }
            ctx.stroke();
        }

        const alive = [];
        for (const p of parts) {
            p.life += dt;
            if (p.life >= p.ttl || p.y > floor) continue;
            if (p.vy < 0) {
                // 上升段：受重力，轻微空气阻力
                p.vy += gravity * dt;
                p.vx *= Math.exp(-1.2 * dt);
                p.vy *= Math.exp(-0.35 * dt);
            } else {
                // 下落段：趋近终端速度慢慢飘，横向也快速减速
                p.vy += (p.term - p.vy) * Math.min(1, 4 * dt);
                p.vx *= Math.exp(-2.2 * dt);
            }
            // 下落时左右飘动，上升时飘动很轻
            p.x += p.vx * dt + Math.cos(p.life * 5 + p.sway) * p.swayAmp * dt * (p.vy > 0 ? 1 : 0.3);
            p.y += p.vy * dt;
            p.rot += p.spin * dt;
            p.flip += p.flipSpeed * dt;
            const fade = p.ttl - p.life;
            ctx.globalAlpha = fade < 0.6 ? Math.max(0, fade / 0.6) : 1;
            ctx.fillStyle = p.color;
            if (p.shape === 2) {
                ctx.save();
                ctx.translate(p.x, p.y);
                ctx.rotate(Math.sin(p.rot) * 0.4);
                ctx.font = '22px -apple-system, "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif';
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText(p.emoji, 0, 0);
                ctx.restore();
            } else if (p.shape === 1) {
                ctx.beginPath();
                ctx.arc(p.x, p.y, p.w * 0.32 * (0.6 + 0.4 * Math.abs(Math.cos(p.flip))), 0, Math.PI * 2);
                ctx.fill();
            } else {
                // 彩带：用 y 方向缩放模拟翻转，转到侧面时变细
                ctx.save();
                ctx.translate(p.x, p.y);
                ctx.rotate(p.rot);
                ctx.scale(1, Math.cos(p.flip));
                ctx.fillRect(-p.w / 2, -p.w * 0.3, p.w, p.w * 0.6);
                ctx.restore();
            }
            alive.push(p);
        }
        parts = alive;
        ctx.globalAlpha = 1;

        if (parts.length || flashes.length) {
            raf = requestAnimationFrame(frame);
        } else {
            raf = 0;
            canvas.style.display = 'none';
        }
    }

    return {
        // 在 container（默认整个页面）范围内放礼花枪
        celebrate(container) {
            if (typeof document === 'undefined') return;
            ensureCanvas();
            const rect = (container || document.body).getBoundingClientRect();
            const H = Math.max(300, rect.height);
            const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
            gravity = 2.4 * H;                                        // 重力按界面高度缩放，手机和电脑观感一致
            floor = innerHeight + 40;                                 // 飘出屏幕底部才消失
            // 让最快的彩带冲到约 3/4 高度：v² = 2·g·h，再按仰角折算成初速度
            const elev = 66, speed = Math.sqrt(2 * gravity * 0.78 * H) / Math.sin(elev * Math.PI / 180) / 1.1;
            const per = reduced ? 40 : 110, emojiN = reduced ? 3 : 6;
            const now = performance.now();
            const origins = [
                [rect.left + 8, rect.bottom - 10, -elev, 28, speed],
                [rect.right - 8, rect.bottom - 10, elev - 180, 28, speed],
                [rect.left + rect.width / 2, rect.bottom - 10, -90, 80, speed * 0.8]
            ];
            parts = [];
            for (const [x, y, a, spread, v] of origins) {
                shoot(x, y, a, spread, v, per, emojiN, 3.6, H);
                flashes.push({ x, y, t0: now });
            }
            last = now;
            canvas.style.display = 'block';
            if (!raf) raf = requestAnimationFrame(frame);
        },
        // 当前是否正在播放
        active() { return raf !== 0; },
        // 调试：当前彩带数量与包围盒（验证覆盖范围用）
        stats() {
            if (!parts.length) return { count: 0 };
            let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
            for (const p of parts) {
                if (p.x < minX) minX = p.x;
                if (p.y < minY) minY = p.y;
                if (p.x > maxX) maxX = p.x;
                if (p.y > maxY) maxY = p.y;
            }
            return { count: parts.length, minX, minY, maxX, maxY };
        }
    };
})();
