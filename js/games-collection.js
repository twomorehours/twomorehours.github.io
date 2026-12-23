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
            gameCard.onclick = () => this.selectGame(game.id);

            gameCard.innerHTML = `
                <div class="game-card-icon">${game.icon}</div>
                <div class="game-card-title">${game.title}</div>
                <div class="game-card-description">${game.description}</div>
                ${game.note ? `<div class="game-card-note">${game.note}</div>` : ''}
            `;

            gamesGrid.appendChild(gameCard);
        });
    },

    // 选择游戏
    selectGame(gameId) {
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
    GamesCollection.selectGame(gameId);
}

function backToGamesCollection() {
    GamesCollection.backToCollection();
}
