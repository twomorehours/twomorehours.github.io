# 教育游戏合集

这是一个模块化的在线教育游戏平台，采用纯HTML/CSS/JavaScript开发。

## 项目结构

```
twomorehours.github.io/
├── index.html                          # 主页面文件
├── favicon.svg                         # 网站图标（SVG，现代浏览器）
├── favicon-32.png                      # 网站图标（PNG 回退）
├── apple-touch-icon.png                # iOS 主屏图标（180×180）
├── css/
│   └── styles.css                      # 全局样式文件
├── js/
│   ├── games-collection.js             # 游戏合集管理器
│   ├── games/
│   │   ├── number-decomposition.js     # 数字分解游戏模块
│   │   ├── three-view-game.js          # 三视图游戏模块
│   │   └── hanzi-stroke-order.js       # 汉字笔顺学习模块
│   ├── lib/
│   │   └── hanzi-writer.min.js         # Hanzi Writer v3.7.3（本地化依赖）
│   └── data/
│       └── hanzi-stroke-data.js        # 汉字笔画数据（一年级写字表 258 字）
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

### ✍️ 汉字笔顺学习

输入或选择一个汉字，动画演示标准笔顺，配合米字格和笔画拆分练习书写。

- **笔顺动画**: 在米字格中逐笔演示写法，支持重播、暂停和速度调节
- **笔画拆分**: 累积式展示每一笔（第 1 格 = 第 1 笔，第 2 格 = 前 2 笔……）
- **字库**: 收录统编版一年级上册写字表 100 字、一年级下册写字表 154 字，另保留试点字 4 字，共 258 字；可用 `hanzi-writer-data` 扩展 `js/data/hanzi-stroke-data.js`
- **依赖**: 使用本地化的 [Hanzi Writer](https://chanind.github.io/hanzi-writer) v3.7.3（`js/lib/`），无需联网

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
