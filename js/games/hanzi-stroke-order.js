// 汉字笔顺学习模块
// 依赖：js/lib/hanzi-writer.min.js（Hanzi Writer v3.7.3）
//       js/data/hanzi-stroke-data.js（CHAR_DATA 字库笔画数据）
const HanziStrokeOrderGame = {
    // 画布尺寸
    SIZE: 280,
    // 笔画拆分单元格尺寸
    CELL: 58,
    CELL_PAD: 3,

    // 游戏状态
    writer: null,
    currentChar: '',
    paused: false,
    initialized: false,

    // DOM 引用（init 时缓存）
    el: {},

    // 显示开始界面
    showStartScreen() {
        document.getElementById('hanziStrokeScreen').style.display = 'block';
        if (!this.initialized) {
            this.init();
        } else {
            // 重新进入时重播当前字
            this.render(this.currentChar || '我');
        }
    },

    // 初始化游戏
    init() {
        this.el = {
            target: document.getElementById('target'),
            gridBg: document.getElementById('gridBg'),
            charInput: document.getElementById('charInput'),
            hint: document.getElementById('hint'),
            info: document.getElementById('info'),
            replayBtn: document.getElementById('replayBtn'),
            pauseBtn: document.getElementById('pauseBtn'),
            speed: document.getElementById('speed'),
            speedVal: document.getElementById('speedVal'),
            strokeGrid: document.getElementById('strokeGrid'),
            libGrid: document.getElementById('libGrid')
        };

        const self = this;

        // 米字格尺寸跟随画布
        this.el.gridBg.style.width = this.SIZE + 'px';
        this.el.gridBg.style.height = this.SIZE + 'px';

        // 重播（重新演示当前字的笔顺）
        this.el.replayBtn.onclick = function () {
            if (self.currentChar) self.render(self.currentChar);
        };

        // 暂停 / 继续（切换）
        this.el.pauseBtn.onclick = function () {
            if (!self.writer) return;
            if (self.paused) {
                self.writer.resumeAnimation();
                self.el.pauseBtn.textContent = '⏸ 暂停';
            } else {
                self.writer.pauseAnimation();
                self.el.pauseBtn.textContent = '▶ 继续';
            }
            self.paused = !self.paused;
        };

        // 速度
        this.el.speed.oninput = function () {
            self.el.speedVal.textContent = parseFloat(self.el.speed.value).toFixed(1) + 'x';
            if (self.currentChar) self.render(self.currentChar);
        };

        // 输入框：输入即演示
        this.el.charInput.addEventListener('input', function (e) {
            var v = e.target.value.trim();
            if (v.length === 1) self.render(v);
        });
        this.el.charInput.addEventListener('keydown', function (e) {
            if (e.key === 'Enter') self.render(self.el.charInput.value.trim());
        });

        // 生成字库按钮
        this.LIB_CHARS.forEach(function (c) {
            var b = document.createElement('button');
            b.textContent = c;
            b.onclick = function () {
                self.el.charInput.value = c;
                self.render(c);
            };
            self.el.libGrid.appendChild(b);
        });

        // 初始演示
        this.el.charInput.value = '我';
        this.render('我');

        this.initialized = true;
    },

    // 已收录字库（一年级上/下册写字表 + 试点保留字）
    LIB_CHARS: ["一","二","三","上","口","目","耳","手","日","田","禾","火","虫","云","山","八","十","了","子","人","大","月","儿","头","里","可","东","西","天","四","是","女","开","水","去","来","不","小","少","牛","果","鸟","早","书","刀","尺","本","木","林","土","力","心","中","五","立","正","在","后","我","好","长","比","巴","把","下","个","雨","们","问","有","半","从","你","才","明","同","学","自","己","衣","白","的","又","和","贝","竹","牙","马","用","几","只","石","多","出","见","对","妈","奶","姐","妹","春","风","冬","雪","花","飞","入","姓","什","么","双","国","王","方","青","清","气","晴","情","请","生","字","左","右","红","时","动","万","吃","叫","主","江","住","没","以","会","走","北","京","门","广","过","各","种","样","伙","伴","这","太","阳","金","秋","因","为","他","河","说","也","地","听","哥","低","故","乡","色","外","看","爸","晚","笑","再","节","叶","片","米","真","分","干","豆","肉","带","知","道","忙","洗","认","父","母","全","完","关","写","家","共","已","经","找","办","法","让","包","钟","元","扫","她","空","还","百","连","要","进","瓜","往","常","非","块","星","七","奇","别","医","病","都","象","羊","跟","怕","吓","爬","房","草","您","条","捉","首","采","无","树","爱","尖","角","亮","台","放","鱼","朵","美","加","吧","吗","呢","边","呀","直","六","九","校","习"],

    // 笔画拆分：累积式静态显示
    // 第 1 格 = 第 1 笔，第 2 格 = 前 2 笔 …… 最后一格 = 完整字形
    // 坐标变换与 Hanzi Writer 一致：字符数据固定在 1024×1024 空间，基线 y=-124
    strokeSVG(char, upto) {
        const strokes = CHAR_DATA[char].strokes;
        const s = this.CELL;
        const p = this.CELL_PAD;
        const scale = (s - 2 * p) / 1024;
        const tx = p;
        const ty = s - p - 124 * scale;
        let body = '';
        for (let i = 0; i < strokes.length; i++) {
            // 已写的笔画用黑色，未写的用浅灰打底
            body += '<path d="' + strokes[i] + '" fill="' + (i <= upto ? '#000000' : '#e9e9e9') + '"/>';
        }
        return '<svg width="' + s + '" height="' + s + '" viewBox="0 0 ' + s + ' ' + s + '">' +
            '<g transform="translate(' + tx + ',' + ty + ') scale(' + scale + ',' + (-scale) + ')">' +
            body + '</g></svg>';
    },

    renderBreakdown(char) {
        const grid = this.el.strokeGrid;
        grid.innerHTML = '';
        const n = CHAR_DATA[char].strokes.length;
        for (let i = 0; i < n; i++) {
            const cell = document.createElement('div');
            cell.className = 'stroke-cell';
            cell.innerHTML = this.strokeSVG(char, i) + '<span class="stroke-num">' + (i + 1) + '</span>';
            grid.appendChild(cell);
        }
    },

    render(char) {
        this.el.hint.textContent = '';
        if (!char || !/[一-龥]/.test(char)) {
            this.el.hint.textContent = '请输入一个汉字';
            return;
        }
        if (!CHAR_DATA[char]) {
            this.el.hint.textContent = '「' + char + '」暂未收录（当前已收录一年级写字表 ' + Object.keys(CHAR_DATA).length + ' 字）';
            this.el.info.innerHTML = '';
            this.el.target.innerHTML = '';
            this.el.strokeGrid.innerHTML = '';
            return;
        }

        this.currentChar = char;
        this.el.target.innerHTML = '';
        this.paused = false;
        this.el.pauseBtn.textContent = '⏸ 暂停';

        this.writer = HanziWriter.create('target', char, {
            width: this.SIZE,
            height: this.SIZE,
            padding: 8,
            showOutline: true,
            showCharacter: false,
            strokeColor: '#000000',
            outlineColor: '#dfe6e9',
            radicalColor: '#000000',
            highlightColor: '#000000',
            strokeAnimationSpeed: parseFloat(this.el.speed.value),
            delayBetweenStrokes: 420,
            charDataLoader: function (c, onComplete) {
                onComplete(CHAR_DATA[c]);
            }
        });

        const strokes = CHAR_DATA[char].strokes.length;
        this.el.info.innerHTML = '「<b>' + char + '</b>」 共 <b>' + strokes + '</b> 画';

        // 渲染笔画拆分
        this.renderBreakdown(char);

        // 标记字库选中态
        document.querySelectorAll('#libGrid button').forEach(function (b) {
            b.classList.toggle('active', b.textContent === char);
        });

        this.writer.animateCharacter({
            onComplete: () => {
                // 动画结束：隐藏描边，只留字形
                this.writer.hideOutline();
            }
        });
    },

    // 清理游戏状态
    cleanup() {
        if (this.writer) {
            try {
                this.writer.pauseAnimation();
            } catch (e) {
                // writer 已销毁时忽略
            }
        }
        this.writer = null;
        this.paused = false;
    }
};
