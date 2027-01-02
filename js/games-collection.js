// 游戏合集管理器
const GamesCollection = {
    // 游戏列表数据
    games: [
        {
            id: 'word-game',
            title: '背单词游戏',
            icon: '📚',
            description: '基于沪教版（三年级起点）教材词汇：三至七年级选中文、单词补全、默写，还有动画词典',
            // 定位说明：用来检验学会没有，不是学新词的工具
            note: '检验单词学会没有的闯关测验，不是学新词的工具——先跟着课本学会，再来这里过关'
        },
        {
            id: 'raz-reading',
            title: 'RAZ 阅读',
            icon: '📖',
            description: 'RAZ aa / A / B / C / D / E / F / G / H / I / J 级 953 本英文绘本：原文、译文、重点词汇和整行朗读',
            note: '读绘本学阅读：先读原句，再对照译文，边读边积累词汇和表达'
        }
        // 未来可以在这里添加更多游戏
        // {
        //     id: 'another-game',
        //     title: '另一个游戏',
        //     icon: '🎮',
        //     description: '游戏描述'
        // }
    ],

    // 当前游戏ID
    currentGameId: null,

    // 点击游戏时再加载对应脚本（按需加载，避免首页下载全部数据）
    scriptGroups: {
        'word-game': [
            'js/games/word-data.js?v=3',
            'js/confetti.js?v=1',
            'js/games/word-game.js?v=7',
            'js/games/word-relations.js?v=2',
            'js/games/word-animations.js?v=21'
        ],
        'raz-reading': [
            'js/games/raz-data/index.js?v=1',
            'js/games/raz-reading.js?v=16'
        ]
    },

    // 已开始加载的脚本（src -> Promise），避免重复加载
    scriptCache: Object.create(null),
    loadingGameId: null,

    loadScript(src) {
        if (this.scriptCache[src]) return this.scriptCache[src];
        const promise = new Promise((resolve, reject) => {
            const s = document.createElement('script');
            s.src = src;
            s.async = false; // 保持插入顺序执行
            s.onload = () => resolve();
            s.onerror = () => {
                delete this.scriptCache[src];
                if (s.parentNode) s.parentNode.removeChild(s);
                reject(new Error('加载脚本失败：' + src));
            };
            document.head.appendChild(s);
        });
        this.scriptCache[src] = promise;
        return promise;
    },

    loadScripts(list) {
        return Promise.all(list.map(src => this.loadScript(src)));
    },

    // 初始化游戏合集页面
    init() {
        this.renderGames();
    },

    // 渲染游戏列表
    renderGames() {
        const gamesGrid = document.getElementById('gamesGrid');
        if (!gamesGrid) return;

        gamesGrid.innerHTML = '';

        this.games.forEach(game => {
            const gameCard = document.createElement('div');
            gameCard.className = 'game-card';
            gameCard.dataset.gameId = game.id;
            gameCard.onclick = () => this.selectGame(game.id);

            gameCard.innerHTML = `
                <div class="game-card-icon">${game.icon}</div>
                <div class="game-card-title">${game.title}</div>
                <div class="game-card-description">${game.description}</div>
                ${game.note ? `<div class="game-card-note">${game.note}</div>` : ''}
                <div class="game-card-loading" aria-live="polite">⏳ 正在加载…</div>
            `;

            gamesGrid.appendChild(gameCard);
        });
    },

    // 选择游戏
    async selectGame(gameId) {
        if (this.loadingGameId) return;
        if (!this.games.some(game => game.id === gameId)) return;
        if (this.currentGameId === gameId) return;

        const card = document.querySelector(`.game-card[data-game-id="${gameId}"]`);
        this.loadingGameId = gameId;
        if (card) card.classList.add('is-loading');

        try {
            await this.loadScripts(this.scriptGroups[gameId] || []);
        } catch (err) {
            console.error(err);
            this.loadingGameId = null;
            if (card) card.classList.remove('is-loading');
            alert('加载失败，请检查网络后重试');
            return;
        }

        this.loadingGameId = null;
        if (card) card.classList.remove('is-loading');
        this.currentGameId = gameId;

        // 隐藏游戏合集页面
        document.getElementById('gamesCollectionScreen').style.display = 'none';

        if (gameId === 'word-game') {
            WordGame.showStartScreen();
        } else if (gameId === 'raz-reading') {
            RazReading.show();
        }
        // 未来可以在这里添加其他游戏的处理
    },

    // 返回游戏合集
    backToCollection() {
        // 清理当前游戏状态
        if (this.currentGameId === 'word-game') {
            WordGame.cleanup();
        }
        if (typeof WordAnimations !== 'undefined') WordAnimations.stop();
        if (typeof WordRelations !== 'undefined') WordRelations.stop();
        if (typeof RazReading !== 'undefined') RazReading.stop();

        this.currentGameId = null;

        // 隐藏背单词游戏的各个界面
        ['wordGameStartScreen', 'wordListViewScreen', 'wordRelationsScreen', 'wordAnimScreen', 'wordGameScreen', 'wordGameResultScreen', 'razScreen'].forEach(id => {
            const el = document.getElementById(id);
            if (el) el.style.display = 'none';
        });

        // 显示游戏合集页面
        document.getElementById('gamesCollectionScreen').style.display = 'flex';
    },

    // 添加新游戏到列表
    addGame(game) {
        this.games.push(game);
        this.renderGames();
    }
};

// 将函数暴露到全局作用域，以便HTML中的onclick可以使用
function initGamesCollection() {
    GamesCollection.init();
}

function selectGame(gameId) {
    return GamesCollection.selectGame(gameId);
}

function backToGamesCollection() {
    GamesCollection.backToCollection();
}
