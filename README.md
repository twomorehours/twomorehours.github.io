# 教育游戏合集

这是一个模块化的在线教育游戏平台，采用纯HTML/CSS/JavaScript开发。

## 项目结构

```
twomorehours.github.io/
├── index.html                          # 主页面文件
├── favicon.svg                         # 网站图标（SVG，现代浏览器）
├── favicon-32.png                      # 网站图标（PNG 回退）
├── apple-touch-icon.png                # iOS 主屏图标（180×180）
├── audio/
│   └── words/                          # 预生成的单词/短语发音（mp3，约 1100 条）
├── css/
│   └── styles.css                      # 全局样式文件
├── js/
│   ├── lib/
│   │   ├── three.min.js                # Three.js r128（本地化，离线可用）
│   │   └── OrbitControls.js            # Three.js 轨道控制器
│   ├── games-collection.js             # 游戏合集管理器
│   └── games/
│       ├── number-decomposition.js     # 数字分解游戏模块
│       ├── three-view-game.js          # 三视图游戏模块
│       ├── word-game.js                # 背单词游戏模块
│       └── word-data.js                # 沪教版三至六年级单词数据
└── README.md                           # 项目说明文档
```

## 如何添加新游戏

### 1. 创建游戏模块

在 `js/games/` 目录下创建新的游戏文件，例如 `your-game.js`：

```javascript
// 你的游戏模块
const YourGame = {
    // 游戏状态
    state: {},

    // 初始化游戏
    init() {
        // 初始化逻辑
    },

    // 显示开始界面
    showStartScreen() {
        document.getElementById('yourGameStartScreen').style.display = 'flex';
    },

    // 开始游戏
    startGame() {
        // 游戏逻辑
    },

    // 清理游戏状态
    cleanup() {
        // 清理逻辑
    }
};

// 暴露全局函数
function yourGameFunction() {
    YourGame.someMethod();
}
```

### 2. 在游戏合集注册

在 `js/games-collection.js` 的 `games` 数组中添加你的游戏：

```javascript
games: [
    {
        id: 'your-game',
        title: '你的游戏',
        icon: '🎮',
        description: '游戏描述',
        tags: ['标签1', '标签2']
    }
]
```

### 3. 在HTML中添加游戏界面

在 `index.html` 中添加你的游戏界面元素：

```html
<!-- 你的游戏开始界面 -->
<div class="start-screen" id="yourGameStartScreen" style="display: none;">
    <h1>🎮 你的游戏</h1>
    <!-- 游戏内容 -->
</div>
```

### 4. 引入游戏脚本

在 `index.html` 中引入你的游戏脚本：

```html
<script src="js/games/your-game.js"></script>
```

### 5. 更新游戏合集逻辑

在 `js/games-collection.js` 的 `selectGame` 方法中添加处理逻辑：

```javascript
selectGame(gameId) {
    // ...
    if (gameId === 'your-game') {
        YourGame.showStartScreen();
    }
}
```

## 当前游戏

### 🔢 数字分解游戏

学习10和20的分解，通过练习模式和竞赛模式提升数学能力。

- **练习模式**: 输入一个数字(2-20)，练习该数字的所有分解组合
- **竞赛模式**: 10道题，三种难度可选
  - 简单: 全是10以内数字
  - 中等: 10以内和11-20各占一半
  - 困难: 全是11-20数字

### 🧊 三视图游戏

观察随机生成的 3×3×3 立体图形，在网格中画出正视图、右视图和俯视图，训练空间思维能力。

- **随机立体图形**：按“柱高图”随机生成 9–16 个小方块，保证方块有支撑、整体连通、三个视图都有内容
- **正交投影**：初始视角可拖动旋转，点「正视图 / 右视图 / 俯视图」切换为**正交视角**，看到的就是标准的投影方向（标准视角下自动隐藏地面和网格）
- **分层配色**：按第 1/2/3 层用不同深浅的青色，便于观察高度与遮挡关系
- **就地作答**：三个 3×3 网格点击填充/取消，每个视图显示已填 `x/9` 计数，支持键盘操作和「清空作答」
- **判分更合理**：以「全对视图数 X/3」为主成绩，另显示格子正确率、正确/错误格子数；提交后逐格对比并标注「全对 / 有误」
- **性能与稳定**：Three.js 本地化加载（不再依赖 CDN）、正交相机、窗口/横竖屏自适应、单个渲染循环、离开页面自动释放 Three.js 资源
- 支持「换一个」重新生成（会清空作答），「再来一局」直接开新题；全流程适配移动端
- 依赖本地化的 Three.js r128（MIT License）

### 📚 背单词游戏

按沪教版小学英语教材单词表（三年级至六年级，上下册）练习单词，选择年级、课本、单元后开始挑战，每局随机 10 题。

- **三种玩法**
  - **看英文选中文**：给出英文单词或短语，从四个中文释义中选择正确的一项（短语只在此模式出题）
  - **单词补全**：给出中文释义和挖空提示，**直接在空里填字母**（如 `big` 显示为 `b_g`），填满自动判题
  - **默写模式**：只给中文释义，不展示任何挖空空格，直接默写完整英文单词
- **单词补全两档难度**：30% / 60%，按自然拼读整块挖空（`sh`、`ch`、`th`、`ee`、`igh`、`ar` 等字母组合不会被拆开）
- **答对自动跳题**：答对后短暂停顿自动进入下一题；只有答错时才停下来，可看正确答案后手动点“下一题”
- **拼写模式范围**：只出纯字母单词（`T-shirt`、`o'clock`、`X-ray` 等带符号词与短语只在“看英文选中文”中出现）
- **单词表**：设置页点「📖 单词表」可按册查看全部词条（含附录），支持按 Unit/附录筛选、中英文搜索、逐条 🔊 正常/🐢 慢速发音
- **范围可选**：每册的 Unit 1–N，或书末附录（专有名词、月份、星期、基数词、序数词）
- **词表规模**：三至六年级上下册共 8 册、79 个单元、1280 条词条（含书末附录）
- **发音**：预生成的英式神经语音（`en-GB-SoniaNeural`），每局音频会提前预加载；点 🔊 正常朗读、点 🐢 慢速 0.75 倍朗读；音频缺失时自动回退浏览器语音合成
- **辅助功能**：键鼠操作（1–4 选答案、空格逐格输入、Enter 提交）、错题回顾、正确率与用时统计、移动端适配

## 技术栈

- HTML5
- CSS3 (包含动画和响应式设计)
- Vanilla JavaScript (ES6+)

## 特性

- ✅ 模块化设计，易于扩展
- ✅ 响应式布局，支持移动端
- ✅ 流畅的动画效果
- ✅ 每题耗时统计
- ✅ 详细的答题结果展示

## 开发说明

所有CSS样式集中在 `css/styles.css` 文件中，便于维护和修改。

JavaScript采用模块化设计，每个游戏都是独立的模块，通过游戏合集管理器统一调度。

### 背单词数据维护

单词数据位于 `js/games/word-data.js`，由 `tools/build_word_data.py` 从校对后的词表 JSON 生成：

```bash
# 1) 校对数据放在 word-lists-src/review/out-<册别>.json
# 2) 生成发音音频（Edge 神经语音，需要 pip install edge-tts；会跳过已存在的文件）
/tmp/edgevenv/bin/python tools/audio/generate_audio.py
#    → audio/words/*.mp3 + tools/audio/manifest.json

# 3) 把校对数据 + 音频路径合并为 js/games/word-data.js
/opt/homebrew/bin/python3 tools/build_word_data.py

# 逻辑单元测试（挖空算法、出题、判分、音频完整性）
node tools/test_word_logic.js
```

音频生成说明：
- 每个不同的单词/短语只生成一条 mp3（约 1100 条，总计约 10MB），文件名为文本 sha1 前 16 位，映射表在 `tools/audio/manifest.json`；
- 默认音色 `en-GB-SoniaNeural`（沪教版为英式英语），可用 `--voice en-US-AvaNeural` 重新生成美式发音；
- 括号、省略号、同形异音词（read/live/use/wind/present/project）在生成脚本里有专门处理；
- 英语语音由 Microsoft Edge 神经语音服务生成，仅作教学用途，使用时请遵守相应服务条款。

数据来源为教材 word-list PDF（`word-lists-src/`），经视觉校对后整理；复习或重新生成时可保留 `tools/` 下的 OCR 与校对脚本。
