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
│   ├── words/                          # 预生成的单词/短语发音（mp3，约 1670 条，约 13MB）
│   ├── anims/                          # 动画词典的 68 条发音（mp3，约 0.4MB）
│   ├── raz/                            # RAZ 重点词汇新增的 3336 条发音（其余 805 个复用 words/，约 31MB）
│   ├── raz-lines/                      # RAZ 整行原文朗读（mp3，8911 条，约 327MB）
│   ├── raz-titles/                     # RAZ 绘本标题朗读（mp3，943 条，约 11MB）
│   └── raz-us/                         # 十一级 953 本的美音朗读（mp3，13988 条，约 1.1GB）
├── css/
│   └── styles.css                      # 全局样式文件
├── js/
│   ├── games-collection.js             # 游戏合集管理器
│   ├── confetti.js                     # 礼花枪彩带动画（全对通关时庆祝用）
│   └── games/
│       ├── word-game.js                # 背单词游戏模块
│       ├── word-relations.js           # 同义词 / 反义词总表
│       ├── word-animations.js          # 动画词典（位置介词/常用动作）
│       ├── raz-data/                   # RAZ aa / A–J 级 953 本绘本数据（按级别拆分，按需加载）
│       │   ├── index.js                # 级别元数据索引（约 2.8KB，进入 RAZ 时仅加载此文件）
│       │   └── level-*.js              # 各级别书单（251KB–648KB，点击对应级别时再加载）
│       ├── raz-reading.js              # RAZ 绘本阅读模块
│       └── word-data.js                # 沪教版三至七年级单词数据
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

### 📚 背单词游戏

这是一款用来**检验**词汇是否掌握的测验游戏，而不是从头学单词的工具：按沪教版英语教材单词表（三至七年级，上下册）自测，选择年级、课本、单元后开始挑战，每局随机 10 题。

- **三种玩法**
  - **看英文选中文**：给出英文单词或短语，从四个中文释义中选择正确的一项（短语只在此模式出题）
  - **单词补全**：给出中文释义和挖空提示，**直接在空里填字母**（如 `big` 显示为 `b_g`），填满自动判题
  - **默写模式**：只给中文释义，不展示任何挖空空格，直接默写完整英文单词
- **单词补全两档难度**：30% / 60%，按自然拼读整块挖空（`sh`、`ch`、`th`、`ee`、`igh`、`ar` 等字母组合不会被拆开）
- **答对自动跳题**：答对后短暂停顿自动进入下一题；只有答错时才停下来，可看正确答案后手动点“下一题”
- **拼写模式范围**：只出纯字母单词（`T-shirt`、`o'clock`、`X-ray` 等带符号词与短语只在“看英文选中文”中出现）
- **单词表**：设置页点「📖 单词表」可按册查看全部词条（含附录），支持按 Unit/附录筛选、中英文搜索、逐条 🔊 正常/🐢 慢速发音
- **范围可选**：每册的 Unit 1–N，或书末附录（专有名词、月份、星期、基数词、序数词）
- **词表规模**：三至七年级上下册共 10 册、95 个单元、1906 条词条（含书末附录；其中七上 327 条、七下 299 条）
- **发音**：预生成的英式神经语音（`en-GB-SoniaNeural`），每局音频会提前预加载；**每道题出现后自动朗读该单词**（正常速度），也可点 🔊 正常朗读、点 🐢 慢速 0.75 倍朗读；音频缺失时自动回退浏览器语音合成
- **同义词·反义词**：汇总教材词汇中的 **19 组同义词、31 对反义词（涉及 92 个词）**，按关系聚合、不分册；支持类型筛选、中英文搜索和逐词发音
- **动画词典**：68 个常用词动画（位置介词 17 个 + 动作 51 个；动作新增 `come / put / take a photo / look at / wash my face / do exercise / go out / see / watch TV / talk / say / ask / answer / row a boat / tell a story / look at the blackboard / blow / carry`），点卡片或「重播动画」即可边看动画边听发音
- **辅助功能**：键鼠操作（1–4 选答案、空格逐格输入、Enter 提交）、错题回顾、正确率与用时统计、移动端适配
- **全对礼花**：标准 10 题全部答对时，结算页标题弹跳登场并放出礼花枪 🎉——彩带从界面左下、右下和底部中央喷射，覆盖约 2/3 的游戏界面后飘落（原生 Canvas 实现，无第三方依赖；系统开启「减少动态效果」时会减少彩带数量）

### 📖 RAZ 绘本阅读

RAZ aa / A / B / C / D / E / F / G / H / I / J 级 953 本英文绘本的分级阅读：按「选级别 → 选绘本 → 读绘本」三步，先读原文再看译文，边读边积累重点词汇（D–J 级还能学短语和句型）。

- **十一级 953 本绘本**：aa 级 100 本（aa01《Farm Animals》→ aa100《These Are Opposites》，802 行、710 个重点词汇）；A 级 99 本（A01《Pond Animals》→ A99《This Lizard》，797 行、948 个重点词汇）；B 级 99 本（B01《Taking Care of Chase》→ B99《This Turtle》，800 行、973 个重点词汇）；C 级 102 本（C01《What Is at the Zoo?》→ C102《My Tree House》，817 行、1014 个重点词汇）；D 级 90 本（D01《A Day for Dad》→ D90《Workers》，810 行、1223 个重点词汇、358 条重点短语/句型，每本精选 2–4 条）；E 级 82 本（E01《A Day of Firsts》→ E82《Winter Sports》，789 行、984 个重点词汇、328 条重点短语/句型）；F 级 81 本（F01《A Clown Face》→ F81《Who Needs Rain》，777 行、972 个重点词汇、324 条重点短语/句型）；G 级 82 本（G01《A President’s Day》→ G82《Wiggly Worms》，802 行、990 个重点词汇、328 条重点短语/句型）；H 级 71 本（H01《A Desert Counting Book》→ H71《Yellowstone A Place of Wild Wonders》，858 行、852 个重点词汇、284 条重点短语/句型）；I 级 71 本（I01《A Broken Leg for Bonk》→ I71《Winter Vacation》，878 行、876 个重点词汇、284 条重点短语/句型）；J 级 76 本（J01《A Rainbow of Food》→ J76《Wonders of Nature》，966 行、893 个重点词汇、304 条重点短语/句型）。合计 9096 行、约 128771 词、10435 个重点词汇、2210 条重点短语/句型（D–J 级有短语；aa / A / B / C 级不设短语）
- **一屏选级别**：11 个级别用紧凑网格（桌面 4 列、手机 2 列）排列，一屏内就能看到全部级别并直接点选（不用下拉）；级别说明统一成一行，D–J 级带「含短语」小标
- **按原书页分行，一行英文一行中文**：原书同一页上的多个句子合并为一行（如 `Are there bears at the zoo? Yes, there are.`）；译文默认隐藏，点「显示译文」后再看中文，方便先自己读；每本顶部显示词数、蓝思值和行数
- **整行原文朗读**：每行原文右侧有 🔊 按钮，点一下朗读这一整行，再点一下暂停（播放行会高亮）；整行单独合成（不是单词拼接），连读、弱读和语调更自然，音色与词汇朗读一致（`en-GB-SoniaNeural`），缺少音频时回退浏览器语音合成
- **标题朗读**：级别书单的每本书卡片、以及阅读页书名旁都有 🔊 按钮，点一下朗读书名，再点一下暂停；点卡片上的标题按钮不会进入绘本
- **读全本**：级别书单里每本书的卡片底部都有「🔊 读全本」按钮，阅读页书名下方也有同款按钮。点一下会从书名开始，按顺序一行接一行连续朗读整本：当前行高亮并自动滚动到屏幕中间，按钮显示「⏹ 停止 3/10」进度，整本读完后自动恢复；中途再点一次即停止。手动点某一行 / 标题 / 单词会退出连读，上一本 / 下一本 / 回书单也会停止；没有音频或播放失败时回退浏览器语音合成，读完后继续下一行
- **整本音频预取**：进入绘本阅读页后，后台把这本书的标题、全部整行、全部重点词的音频（美音 + 英音）一起预取进内存（blob URL）；点击 🔊 时直接本地起播，不用再等网络。书头下方会显示预取进度条（已处理/总数 + 百分比），完成后短暂显示“已就绪”再自动隐藏；翻书或离开阅读页时自动释放，预取未完成时仍按原 URL 正常请求。

- **十一级美音 / 英音双口音**：全部 953 本（全部标题、9096 行原文、10435 个重点词）的 🔊 按钮支持双口音——**单击播新生成的美音**；**按住约 0.5 秒播原来的英音**（按住时按钮出现进度环并变色，到 0.5 秒变橙色、弹出「英音」小标签后播放；松手后紧接着的 click 会被忽略，不会又切成美音）。按住期间屏蔽手机端长按菜单、选中文字。美音已用 ffmpeg loudnorm 归一到 **-17.5 LUFS**（和原英音整行朗读的约 -17.2 LUFS 对齐，比生成时的原始美音大约 +5 LU）
- **重点词汇**：带词性标注（n. / v. / adj. / adv. / prep. / conj. / pron. / phr. / interj. / num. / det.）和中文释义的词卡，部分附提示；每个词都有 🔊 朗读按钮（预生成神经语音，缺失时回退浏览器语音合成）
- **重点短语·句型（D–J 级）**：从书中挑出的重点短语或句型（每本 2–4 条，避免逐句照搬），给出中文意思和简短用法讲解（aa / A / B / C 级是单词/短语式短句，不设「重点短语 · 句型」版块）
- **翻页与导航**：读完可点「上一本 / 下一本」连续阅读，或返回当前级别的书单重选；书单显示每本的词数与蓝思值
- **搜索绘本**：书单顶部可按名字模糊搜索（英文名、中文名、编号都可以；忽略大小写和空格，支持连续子串与按顺序的字符匹配），边输入边筛选并显示「找到 N 本」；没结果时给空状态和「查看全部」按钮
- **随机选一本**：点「🎲 随机选一本」后，会弹出一个居中的抽签浮层，在 emoji / 编号 / 书名之间快速轮转并逐渐减速，最后定格到一本随机绘本——抽签全程书单保持不动，不会上下滚动。可以点「📖 开始阅读」直接进入，或「🎲 再抽一本」重抽（会避开刚抽中的那本）；关闭浮层后书单才滚到选中的卡片（橙色框 + 🎯 随机选中徽标）。搜索之后随机只在搜索结果里抽
- **移动端适配**：手机上两列书单，阅读页单栏排版； 🔊, 等朗读按钮在手机上加大（行朗读 44px、词汇 40px、标题 46px、卡片标题 36px），小屏好点
- 内容来源：aa 级 100 本按 RAZ aa 级 PDF 绘本重新校对（标题、原文、Words to Know 与 PDF 一致）；A 级 99 本、B 99 本、C 级 102 本、D 级 90 本按 RAZ 原版 PDF 绘本重做（原文逐句取自 PDF 的页面文本，同一页的多句合并为一行；C 级为可折叠小书版式，已按书页页码顺序排列；标题按封面）；E 级 82 本、F 81 本、G 级 82 本、H 级 71 本、I 级 71 本、J 级 76 本为扫描版 PDF 绘本，经逐页 OCR 文字识别并逐句人工校对后录入（标题按封面/文件名，同页多句合并为一行）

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
/tmp/edgevenv/bin/python tools/audio/generate_anim_audio.py
#    → audio/anims/*.mp3（动画词典 68 条）

# 3) 把校对数据 + 音频路径合并为 js/games/word-data.js
/opt/homebrew/bin/python3 tools/build_word_data.py

# 逻辑单元测试（挖空算法、出题、判分、音频完整性、同反义词数据）
node tools/test_word_logic.js

# 浏览器端 E2E（需本地静态服务 + Chrome 调试端口）
node tools/e2e_word_game.js
node tools/e2e_word_relations.js
node tools/e2e_word_anim.js
```

音频生成说明：
- 每个不同的单词/短语只生成一条 mp3（约 1670 条，总计约 13MB），文件名为文本 sha1 前 16 位，映射表在 `tools/audio/manifest.json`；
- 默认音色 `en-GB-SoniaNeural`（沪教版为英式英语），可用 `--voice en-US-AvaNeural` 重新生成美式发音；
- 括号、省略号、同形异音词（read/live/use/wind/present/project）在生成脚本里有专门处理；
- 英语语音由 Microsoft Edge 神经语音服务生成，仅作教学用途，使用时请遵守相应服务条款。

数据来源为教材 word-list PDF（`word-lists-src/`），经视觉校对后整理；复习或重新生成时可保留 `tools/` 下的 OCR 与校对脚本。

### RAZ 绘本阅读数据维护

RAZ aa 级 100 本 + A 级 99 本 + B 级 99 本 + C 级 102 本 + D 级 90 本 + E 级 82 本 + F 级 81 本 + G 级 82 本 + H 级 71 本 + I 级 71 本 + J 级 76 本绘本的内容在 `word-lists-src/raz/raz-data.json`（由 `tools/build_raz_content.py` 整理，结构为 `levels[] → books[] → lines / words / phrases`，`lines` 按 `tools/raz_page_groups.json` 的同页句组把多句并成一行，其中 `phrases` 在 D–J 级有内容、aa / A / B / C 级为 `[]`；D 级原文在脚本的 `BOOKS` 里，aa 级原文在 `tools/raz_aa_content.py` 的 `AA_BOOKS` 里（按 RAZ aa 级 PDF 绘本重校），A / B 级原文在 `tools/raz_ab_content.py` 的 `A_BOOKS` / `B_BOOKS` 里，C 级原文在 `tools/raz_c_content.py` 的 `C_BOOKS` 里，E / F / G 级原文在 `tools/raz_efg_content.py` 的 `E_BOOKS` / `F_BOOKS` / `G_BOOKS` 里，H / I / J 级原文在 `tools/raz_hij_content.py` 的 `H_BOOKS` / `I_BOOKS` / `J_BOOKS` 里（按扫描版 PDF 的 OCR 文本逐句校对）），生成游戏数据并测试：

```bash
/opt/homebrew/bin/python3 tools/build_raz_content.py   # 源数据 → word-lists-src/raz/raz-data.json
# 重点词汇发音：词表里已有的复用 audio/words，缺的生成到 audio/raz
/tmp/edgevenv3/bin/python tools/audio/generate_raz_audio.py  # → audio/raz/*.mp3 + tools/audio/raz-manifest.json
# 整行原文朗读：去重后 8911 条 → audio/raz-lines/*.mp3 + tools/audio/raz-line-manifest.json
/tmp/edgevenv3/bin/python tools/audio/generate_raz_line_audio.py  # 默认 8 并发；可 --concurrency N / --force
# 标题朗读：953 本书去重后 943 条 → audio/raz-titles/*.mp3 + tools/audio/raz-title-manifest.json
/tmp/edgevenv3/bin/python tools/audio/generate_raz_title_audio.py
# 美音（十一级 953 本，去重后 13988 条；生成后自动 loudnorm 到 -17.5 LUFS）→ audio/raz-us/*.mp3 + tools/audio/raz-us-manifest.json
for LV in aa A B C D E F G H I J; do /opt/homebrew/bin/python3 tools/audio/generate_raz_us_audio.py --level "$LV"; done   # 单本可改用 --book D05
/opt/homebrew/bin/python3 tools/build_raz_data.py      # → js/games/raz-data/index.js + level-*.js（按级别拆分并挂上 audio 路径）

node tools/test_raz_logic.js        # 数据与模块逻辑测试
node tools/e2e_raz_reading.js       # 浏览器端 E2E（需本地静态服务 + Chrome 调试端口）
node tools/e2e_raz_search_random.js # 搜索 + 随机选书 E2E（同上）
node tools/e2e_raz_us_audio.js      # 十一级美音 / 英音长按 E2E（同上）
node tools/e2e_raz_read_all.js      # 读全本连续朗读 E2E（同上）
```

每本书包含 `titleAudio`（标题朗读路径）、`lines`（原文 + 译文 + 整行 `audio` 路径，**按原书页一行**：同页多句已合并，分组见 `tools/raz_page_groups.json`）、`words`（重点词 + 词性 + 中文 + 可选 note + audio 读音路径）、`phrases`（精选的重点短语/句型 + 中文 + 讲解；D–J 级每本 2–4 条、共 2210 条，aa / A / B / C 级为 `[]`）等字段；后续按同格式扩充其他绘本或级别即可。重点词汇共 10435 个条目、4141 个不重复词：805 个复用 `audio/words` 已有发音，3336 个新生成到 `audio/raz`（实际约 31MB，磁盘占用约 39MB），映射表为 `tools/audio/raz-manifest.json`。整行朗读：9096 行去重后 8911 条，全部新生成到 `audio/raz-lines`（实际约 327MB，磁盘占用约 344MB），映射表为 `tools/audio/raz-line-manifest.json`。标题朗读：953 本书去重后 943 条，生成到 `audio/raz-titles`（实际约 11MB，磁盘占用约 13MB），映射表为 `tools/audio/raz-title-manifest.json`。美音（十一级 953 本）：`tools/audio/raz-us-manifest.json` 形如 `{"books": ["D01", ..., "J76"], "audio": {文本: "audio/raz-us/xxx.mp3"}}`，`books` 里列出的书会挂上可选的 `titleAudioUs` / `lines[].audioUs` / `words[].audioUs` 字段——当前十一级 953 本全部挂上（953 个标题 + 9096 行 + 10435 个词 = 20484 个字段，去重后 13988 个音频文件，约 1.1GB）。
