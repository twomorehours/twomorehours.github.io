// 三视图游戏模块（Three.js 本地依赖，height-map 生成随机图形）
const ThreeViewGame = {
    // ==================== 状态 ====================
    cube: [],                    // 3×3×3 数据：cube[x][y][z] = 0/1
    userAnswers: { front: [], right: [], top: [] },
    correctViews: { front: [], right: [], top: [] },
    timer: 0,
    timerInterval: null,
    submitTimeout: null,

    // Three.js 相关
    scene: null,
    camera: null,
    renderer: null,
    controls: null,
    animationId: null,
    meshes: [],                  // 当前立体图形的小方块与边框
    staticMeshes: [],            // 地面、网格等
    cubeGeometry: null,
    edgeGeometry: null,
    layerMaterials: [],
    edgeMaterial: null,
    floorMaterial: null,
    currentView: 'initial',
    frustumHeight: 4.6,
    _onResize: null,
    _resizeObserver: null,

    CUBE_CENTER: { x: 1, y: 1, z: 1 },
    MAX_CUBES: 16,
    MIN_CUBES: 9,

    // ==================== 初始化 ====================
    init() {
        this.cube = this.createEmptyCube();
        this.generateRandomCube();
        this.calculateCorrectViews();
        this.userAnswers = {
            front: this.createEmptyView(),
            right: this.createEmptyView(),
            top: this.createEmptyView()
        };
        const ok = this.init3DScene();
        if (ok) {
            this.render3DCube();
            this.resetCamera('initial');
        }
        this.renderAnswerViews();
        this.updateAnswerCounts();
    },

    createEmptyCube() {
        const cube = [];
        for (let x = 0; x < 3; x++) {
            cube[x] = [];
            for (let y = 0; y < 3; y++) {
                cube[x][y] = [];
                for (let z = 0; z < 3; z++) {
                    cube[x][y][z] = 0;
                }
            }
        }
        return cube;
    },

    createEmptyView() {
        return [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
    },

    randomInt(min, max) {
        return Math.floor(Math.random() * (max - min + 1)) + min;
    },

    // ==================== 随机图形生成 ====================
    // 先随机生成一个 3×3 的柱高图（高度 0–3），再填充成立体图形。
    // 条件：9–16 个小方块、每列都有支撑、整体连通、三个视图都有一定内容。
    generateRandomCube() {
        for (let attempt = 0; attempt < 500; attempt++) {
            const heights = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
            const target = this.randomInt(this.MIN_CUBES, this.MAX_CUBES);
            let total = 0;
            let guard = 0;
            while (total < target && guard < 400) {
                guard++;
                const x = this.randomInt(0, 2);
                const z = this.randomInt(0, 2);
                if (heights[x][z] < 3) {
                    heights[x][z] += 1;
                    total += 1;
                }
            }
            const stats = this.heightMapStats(heights);
            if (stats.total >= this.MIN_CUBES && stats.total <= this.MAX_CUBES &&
                stats.max >= 2 && stats.columns >= 4 && stats.columns <= 8 &&
                stats.front >= 3 && stats.right >= 3 && stats.top >= 3 &&
                stats.connected) {
                this.cube = this.buildCubeFromHeights(heights);
                return;
            }
        }
        // 极端情况下的保底图形
        const fallback = [[2, 1, 0], [1, 2, 1], [0, 1, 2]];
        this.cube = this.buildCubeFromHeights(fallback);
    },

    buildCubeFromHeights(heights) {
        const cube = this.createEmptyCube();
        for (let x = 0; x < 3; x++) {
            for (let z = 0; z < 3; z++) {
                for (let y = 0; y < heights[x][z]; y++) {
                    cube[x][y][z] = 1;
                }
            }
        }
        return cube;
    },

    heightMapStats(heights) {
        let total = 0;
        let max = 0;
        let columns = 0;
        for (let x = 0; x < 3; x++) {
            for (let z = 0; z < 3; z++) {
                total += heights[x][z];
                max = Math.max(max, heights[x][z]);
                if (heights[x][z] > 0) columns += 1;
            }
        }
        let front = 0;
        for (let x = 0; x < 3; x++) {
            for (let y = 0; y < 3; y++) {
                let filled = false;
                for (let z = 0; z < 3; z++) {
                    if (heights[x][z] > y) { filled = true; break; }
                }
                if (filled) front += 1;
            }
        }
        let right = 0;
        for (let z = 0; z < 3; z++) {
            for (let y = 0; y < 3; y++) {
                let filled = false;
                for (let x = 0; x < 3; x++) {
                    if (heights[x][z] > y) { filled = true; break; }
                }
                if (filled) right += 1;
            }
        }
        return {
            total,
            max,
            columns,
            front,
            right,
            top: columns,
            connected: this.isHeightMapConnected(heights)
        };
    },

    isHeightMapConnected(heights) {
        let start = null;
        let count = 0;
        for (let x = 0; x < 3; x++) {
            for (let z = 0; z < 3; z++) {
                if (heights[x][z] > 0) {
                    count += 1;
                    if (!start) start = [x, z];
                }
            }
        }
        if (!start) return false;
        const seen = new Set();
        const queue = [start];
        const key = (x, z) => x + ',' + z;
        seen.add(key(start[0], start[1]));
        const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
        while (queue.length) {
            const [x, z] = queue.shift();
            for (const [dx, dz] of dirs) {
                const nx = x + dx;
                const nz = z + dz;
                if (nx < 0 || nx > 2 || nz < 0 || nz > 2) continue;
                if (heights[nx][nz] <= 0) continue;
                if (seen.has(key(nx, nz))) continue;
                seen.add(key(nx, nz));
                queue.push([nx, nz]);
            }
        }
        return seen.size === count;
    },

    // ==================== 三视图计算 ====================
    calculateCorrectViews() {
        // 正视图：从前（z=2）往后看，投影到 x-y；网格上方为 y=2
        this.correctViews.front = [];
        for (let y = 2; y >= 0; y--) {
            const row = [];
            for (let x = 0; x < 3; x++) {
                let filled = false;
                for (let z = 2; z >= 0; z--) {
                    if (this.cube[x][y][z] === 1) { filled = true; break; }
                }
                row.push(filled ? 1 : 0);
            }
            this.correctViews.front.push(row);
        }

        // 右视图：从右（x=2）往左看，投影到 z-y；屏幕左为前（z=2）
        this.correctViews.right = [];
        for (let y = 2; y >= 0; y--) {
            const row = [];
            for (let z = 2; z >= 0; z--) {
                let filled = false;
                for (let x = 2; x >= 0; x--) {
                    if (this.cube[x][y][z] === 1) { filled = true; break; }
                }
                row.push(filled ? 1 : 0);
            }
            this.correctViews.right.push(row);
        }

        // 俯视图：从上往下看，投影到 x-z；网格上方为后（z=0）
        this.correctViews.top = [];
        for (let z = 0; z < 3; z++) {
            const row = [];
            for (let x = 0; x < 3; x++) {
                let filled = false;
                for (let y = 2; y >= 0; y--) {
                    if (this.cube[x][y][z] === 1) { filled = true; break; }
                }
                row.push(filled ? 1 : 0);
            }
            this.correctViews.top.push(row);
        }
    },

    viewsEqual(userView, correctView) {
        for (let row = 0; row < 3; row++) {
            for (let col = 0; col < 3; col++) {
                if (userView[row][col] !== correctView[row][col]) return false;
            }
        }
        return true;
    },

    // ==================== Three.js 场景 ====================
    init3DScene() {
        const container = document.getElementById('cubeContainer');
        if (!container) return false;
        this.dispose3DScene();
        container.innerHTML = '';

        const width = Math.max(container.clientWidth || 360, 200);
        const height = Math.max(container.clientHeight || 320, 200);

        this.scene = new THREE.Scene();

        const aspect = width / height;
        const frustumHeight = this.frustumHeight;
        this.camera = new THREE.OrthographicCamera(
            -frustumHeight * aspect / 2,
            frustumHeight * aspect / 2,
            frustumHeight / 2,
            -frustumHeight / 2,
            0.1,
            200
        );
        this.camera.up.set(0, 1, 0);

        try {
            this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
        } catch (e) {
            this.renderer = null;
        }
        if (!this.renderer) {
            container.innerHTML = '<div class="cube-fallback">当前浏览器无法创建 3D 视图（WebGL 不可用），请更换浏览器再试。</div>';
            return false;
        }

        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        this.renderer.setSize(width, height, false);
        this.renderer.shadowMap.enabled = true;
        this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        container.appendChild(this.renderer.domElement);

        this.controls = new THREE.OrbitControls(this.camera, this.renderer.domElement);
        this.controls.enableDamping = true;
        this.controls.dampingFactor = 0.08;
        this.controls.enableZoom = false;
        this.controls.enablePan = false;
        this.controls.rotateSpeed = 0.75;
        this.controls.minPolarAngle = 0.2;
        this.controls.maxPolarAngle = Math.PI / 2 + 0.15;

        // 灯光：环境光 + 主方向光（带阴影）+ 补光
        this.scene.add(new THREE.AmbientLight(0xffffff, 0.78));
        const keyLight = new THREE.DirectionalLight(0xffffff, 0.85);
        keyLight.position.set(6, 12, 9);
        keyLight.castShadow = true;
        keyLight.shadow.mapSize.set(1024, 1024);
        keyLight.shadow.camera.left = -6;
        keyLight.shadow.camera.right = 6;
        keyLight.shadow.camera.top = 6;
        keyLight.shadow.camera.bottom = -6;
        keyLight.shadow.camera.near = 1;
        keyLight.shadow.camera.far = 30;
        keyLight.shadow.bias = -0.0005;
        this.scene.add(keyLight);
        const fillLight = new THREE.DirectionalLight(0xffffff, 0.3);
        fillLight.position.set(-7, 5, -6);
        this.scene.add(fillLight);

        // 地面 + 网格
        const floorGeo = new THREE.PlaneGeometry(4.2, 4.2);
        this.floorMaterial = new THREE.MeshStandardMaterial({ color: 0xeef1fb, roughness: 1, metalness: 0 });
        const floor = new THREE.Mesh(floorGeo, this.floorMaterial);
        floor.rotation.x = -Math.PI / 2;
        floor.position.set(1, -0.52, 1);
        floor.receiveShadow = true;
        this.scene.add(floor);
        this.staticMeshes.push(floor);

        const grid = new THREE.GridHelper(3.6, 6, 0xc3c8e8, 0xe4e7f7);
        grid.position.set(1, -0.51, 1);
        this.scene.add(grid);
        this.staticMeshes.push(grid);

        // 立方体共用几何体与材质（按层着色）
        this.cubeGeometry = new THREE.BoxGeometry(0.94, 0.94, 0.94);
        this.edgeGeometry = new THREE.EdgesGeometry(this.cubeGeometry);
        const palette = [0x0f766e, 0x14b8a6, 0x5eead4];
        this.layerMaterials = palette.map(color => new THREE.MeshStandardMaterial({
            color,
            roughness: 0.5,
            metalness: 0.08
        }));
        this.edgeMaterial = new THREE.LineBasicMaterial({
            color: 0x0b3b38,
            transparent: true,
            opacity: 0.45
        });

        this.bindResize(container);
        this.animate();
        return true;
    },

    bindResize(container) {
        this._onResize = () => this.resizeRenderer();
        window.addEventListener('resize', this._onResize);
        if (window.ResizeObserver) {
            this._resizeObserver = new ResizeObserver(() => this.resizeRenderer());
            this._resizeObserver.observe(container);
        }
    },

    resizeRenderer() {
        if (!this.renderer || !this.camera) return;
        const container = document.getElementById('cubeContainer');
        if (!container) return;
        const width = container.clientWidth;
        const height = container.clientHeight;
        if (!width || !height) return;
        if (this.camera.isOrthographicCamera) {
            const aspect = width / height;
            const h = this.frustumHeight || 4.6;
            this.camera.left = -h * aspect / 2;
            this.camera.right = h * aspect / 2;
            this.camera.top = h / 2;
            this.camera.bottom = -h / 2;
        } else if ('aspect' in this.camera) {
            this.camera.aspect = width / height;
        }
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(width, height, false);
    },

    animate() {
        if (!this.renderer) return;
        this.animationId = requestAnimationFrame(() => this.animate());
        if (this.controls) this.controls.update();
        if (this.scene && this.camera) this.renderer.render(this.scene, this.camera);
    },

    render3DCube() {
        if (!this.scene) return;
        this.meshes.forEach(mesh => this.scene.remove(mesh));
        this.meshes = [];
        for (let x = 0; x < 3; x++) {
            for (let y = 0; y < 3; y++) {
                for (let z = 0; z < 3; z++) {
                    if (this.cube[x][y][z] !== 1) continue;
                    const mesh = new THREE.Mesh(this.cubeGeometry, this.layerMaterials[y]);
                    mesh.position.set(x, y, z);
                    mesh.castShadow = true;
                    mesh.receiveShadow = true;
                    this.scene.add(mesh);
                    this.meshes.push(mesh);

                    const edges = new THREE.LineSegments(this.edgeGeometry, this.edgeMaterial);
                    edges.position.set(x, y, z);
                    this.scene.add(edges);
                    this.meshes.push(edges);
                }
            }
        }
    },

    // ==================== 相机视角 ====================
    resetCamera(viewType) {
        if (!this.camera || !this.controls) return;
        const center = new THREE.Vector3(this.CUBE_CENTER.x, this.CUBE_CENTER.y, this.CUBE_CENTER.z);
        const distance = 10;
        this.camera.up.set(0, 1, 0);
        if (viewType === 'front') {
            this.camera.position.set(center.x, center.y, center.z + distance);
        } else if (viewType === 'right') {
            this.camera.position.set(center.x + distance, center.y, center.z);
        } else if (viewType === 'top') {
            this.camera.position.set(center.x, center.y + distance, center.z);
            this.camera.up.set(0, 0, -1);
        } else {
            const dir = new THREE.Vector3(0.78, 0.62, 0.8).normalize();
            this.camera.position.copy(center.clone().add(dir.multiplyScalar(distance)));
        }
        this.camera.lookAt(center);
        this.controls.target.copy(center);
        this.controls.enabled = viewType === 'initial';
        this.controls.update();
        this.currentView = viewType;
        // 标准视角下隐藏地面和网格，呈现更干净的三视图轮廓
        this.staticMeshes.forEach(obj => { obj.visible = viewType === 'initial'; });
        this.updateViewButtons(viewType);
    },

    updateViewButtons(viewType) {
        document.querySelectorAll('.view-btn').forEach(btn => btn.classList.remove('active'));
        const btnId = viewType + 'ViewBtn';
        const btn = document.getElementById(btnId);
        if (btn) btn.classList.add('active');
    },

    switchView(viewType) {
        if (!this.camera || !this.controls) return;
        this.resetCamera(viewType);
    },

    // ==================== 作答网格 ====================
    renderAnswerViews() {
        this.renderAnswerView('frontAnswerView', 'front');
        this.renderAnswerView('rightAnswerView', 'right');
        this.renderAnswerView('topAnswerView', 'top');
    },

    renderAnswerView(containerId, viewType) {
        const container = document.getElementById(containerId);
        if (!container) return;
        container.innerHTML = '';
        for (let row = 0; row < 3; row++) {
            const gridRow = document.createElement('div');
            gridRow.className = 'answer-view-row';
            for (let col = 0; col < 3; col++) {
                const cell = document.createElement('div');
                const filled = this.userAnswers[viewType][row][col] === 1;
                cell.className = 'answer-view-cell' + (filled ? ' filled' : '');
                cell.dataset.row = row;
                cell.dataset.col = col;
                cell.dataset.view = viewType;
                cell.setAttribute('role', 'button');
                cell.setAttribute('tabindex', '0');
                cell.setAttribute('aria-pressed', filled ? 'true' : 'false');
                cell.setAttribute('aria-label', `${this.viewName(viewType)}第${row + 1}行第${col + 1}格`);
                cell.addEventListener('click', () => this.toggleAnswerCell(viewType, row, col));
                cell.addEventListener('keydown', e => {
                    if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        this.toggleAnswerCell(viewType, row, col);
                    }
                });
                gridRow.appendChild(cell);
            }
            container.appendChild(gridRow);
        }
    },

    viewName(viewType) {
        if (viewType === 'front') return '正视图';
        if (viewType === 'right') return '右视图';
        return '俯视图';
    },

    toggleAnswerCell(viewType, row, col) {
        const cell = document.querySelector(`.answer-view-cell[data-view="${viewType}"][data-row="${row}"][data-col="${col}"]`);
        if (!cell) return;
        if (this.userAnswers[viewType][row][col] === 0) {
            this.userAnswers[viewType][row][col] = 1;
            cell.classList.add('filled');
            cell.setAttribute('aria-pressed', 'true');
        } else {
            this.userAnswers[viewType][row][col] = 0;
            cell.classList.remove('filled');
            cell.setAttribute('aria-pressed', 'false');
        }
        this.updateAnswerCount(viewType);
    },

    updateAnswerCount(viewType) {
        const el = document.getElementById(viewType + 'ViewCount');
        if (!el) return;
        let filled = 0;
        for (let row = 0; row < 3; row++) {
            for (let col = 0; col < 3; col++) {
                if (this.userAnswers[viewType][row][col] === 1) filled += 1;
            }
        }
        el.textContent = `${filled}/9`;
    },

    updateAnswerCounts() {
        ['front', 'right', 'top'].forEach(viewType => this.updateAnswerCount(viewType));
    },

    hasAnyAnswer() {
        return ['front', 'right', 'top'].some(viewType =>
            this.userAnswers[viewType].some(row => row.some(v => v === 1))
        );
    },

    clearAnswers() {
        this.userAnswers = {
            front: this.createEmptyView(),
            right: this.createEmptyView(),
            top: this.createEmptyView()
        };
        this.renderAnswerViews();
        this.updateAnswerCounts();
    },

    // ==================== 计时 ====================
    startTimer() {
        this.stopTimer();
        this.timer = 0;
        const el = document.getElementById('threeViewTimer');
        if (el) el.textContent = '00:00';
        this.timerInterval = setInterval(() => {
            this.timer += 1;
            if (el) el.textContent = this.formatTime(this.timer);
        }, 1000);
    },

    stopTimer() {
        if (this.timerInterval) {
            clearInterval(this.timerInterval);
            this.timerInterval = null;
        }
    },

    formatTime(seconds) {
        const mins = Math.floor(seconds / 60);
        const secs = seconds % 60;
        return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    },

    // ==================== 流程 ====================
    showStartScreen() {
        const el = document.getElementById('threeViewStartScreen');
        if (el) el.style.display = 'flex';
    },

    startGame() {
        this.stopTimer();
        if (this.submitTimeout) {
            clearTimeout(this.submitTimeout);
            this.submitTimeout = null;
        }
        document.getElementById('threeViewStartScreen').style.display = 'none';
        document.getElementById('threeViewGameScreen').style.display = 'block';
        document.getElementById('threeViewResultScreen').style.display = 'none';

        this.init();
        this.startTimer();
    },

    submitAnswer() {
        this.stopTimer();
        const exactViews = ['front', 'right', 'top'].filter(viewType =>
            this.viewsEqual(this.userAnswers[viewType], this.correctViews[viewType])
        );
        let correctCells = 0;
        ['front', 'right', 'top'].forEach(viewType => {
            for (let row = 0; row < 3; row++) {
                for (let col = 0; col < 3; col++) {
                    if (this.userAnswers[viewType][row][col] === this.correctViews[viewType][row][col]) {
                        correctCells += 1;
                    }
                }
            }
        });
        const totalCells = 27;
        const cellScore = Math.round((correctCells / totalCells) * 100);
        const exactCount = exactViews.length;

        if (this.submitTimeout) clearTimeout(this.submitTimeout);
        this.submitTimeout = setTimeout(() => {
            this.submitTimeout = null;
            document.getElementById('threeViewGameScreen').style.display = 'none';
            document.getElementById('threeViewResultScreen').style.display = 'flex';

            const setText = (id, text) => {
                const el = document.getElementById(id);
                if (el) el.textContent = text;
            };
            setText('threeViewTime', this.formatTime(this.timer));
            setText('threeViewExact', `${exactCount}/3`);
            setText('threeViewScore', cellScore + '%');
            setText('threeViewCorrect', correctCells);
            setText('threeViewTotal', totalCells);
            setText('threeViewWrong', totalCells - correctCells);

            const title = document.getElementById('threeViewTitle');
            if (title) {
                if (exactCount === 3) title.textContent = '🎉 三视图全部正确！';
                else if (exactCount === 2) title.textContent = '👍 只差一个视图！';
                else if (exactCount === 1) title.textContent = '💪 画对一个视图，继续努力！';
                else title.textContent = '💪 再看看立体图形吧！';
            }

            this.showAnswerComparison(exactViews);
        }, 400);
    },

    showAnswerComparison(exactViews) {
        const container = document.getElementById('answerComparison');
        if (!container) return;
        container.innerHTML = '<h3>答案对比</h3>';

        const legend = document.createElement('div');
        legend.className = 'comparison-legend';
        legend.innerHTML = `
            <span><i class="legend-dot correct-filled"></i>正确答案</span>
            <span><i class="legend-dot user-correct"></i>画对</span>
            <span><i class="legend-dot user-wrong"></i>多画/画错</span>
            <span><i class="legend-dot user-missed"></i>漏画</span>`;
        container.appendChild(legend);

        const horizontalContainer = document.createElement('div');
        horizontalContainer.className = 'view-comparisons-container';
        container.appendChild(horizontalContainer);

        this.renderViewComparison(horizontalContainer, '正视图', 'front', exactViews.includes('front'));
        this.renderViewComparison(horizontalContainer, '右视图', 'right', exactViews.includes('right'));
        this.renderViewComparison(horizontalContainer, '俯视图', 'top', exactViews.includes('top'));
    },

    renderViewComparison(container, viewName, viewType, isExact) {
        const section = document.createElement('div');
        section.className = 'view-comparison-section';
        const badge = isExact
            ? '<span class="view-result-badge ok">✓ 全对</span>'
            : '<span class="view-result-badge bad">✗ 有误</span>';
        section.innerHTML = `<h4>${viewName} ${badge}</h4>`;

        const comparison = document.createElement('div');
        comparison.className = 'view-comparison';

        const correctDiv = document.createElement('div');
        correctDiv.className = 'comparison-col';
        correctDiv.innerHTML = '<div class="comparison-label">正确答案</div>';
        correctDiv.appendChild(this.createComparisonGrid(viewType, 'correct'));

        const userDiv = document.createElement('div');
        userDiv.className = 'comparison-col';
        userDiv.innerHTML = '<div class="comparison-label">你的答案</div>';
        userDiv.appendChild(this.createComparisonGrid(viewType, 'user'));

        comparison.appendChild(correctDiv);
        comparison.appendChild(userDiv);
        section.appendChild(comparison);
        container.appendChild(section);
    },

    createComparisonGrid(viewType, type) {
        const grid = document.createElement('div');
        grid.className = 'comparison-grid';
        const data = type === 'correct' ? this.correctViews[viewType] : this.userAnswers[viewType];
        const correct = this.correctViews[viewType];
        for (let row = 0; row < 3; row++) {
            for (let col = 0; col < 3; col++) {
                const cell = document.createElement('div');
                cell.className = 'comparison-cell';
                const isFilled = data[row][col] === 1;
                const isCorrect = correct[row][col] === 1;
                if (type === 'correct') {
                    if (isFilled) cell.classList.add('correct-filled');
                } else if (isFilled) {
                    cell.classList.add(isCorrect ? 'user-correct' : 'user-wrong');
                } else if (isCorrect) {
                    cell.classList.add('user-missed');
                }
                grid.appendChild(cell);
            }
        }
        return grid;
    },

    restartGame() {
        this.startGame();
    },

    refreshCube() {
        if (this.hasAnyAnswer() && !window.confirm('换一个会清空当前作答，确定吗？')) return;
        this.stopTimer();
        this.cube = this.createEmptyCube();
        this.generateRandomCube();
        this.calculateCorrectViews();
        this.userAnswers = {
            front: this.createEmptyView(),
            right: this.createEmptyView(),
            top: this.createEmptyView()
        };
        this.render3DCube();
        this.renderAnswerViews();
        this.updateAnswerCounts();
        this.resetCamera('initial');
        this.startTimer();
    },

    // ==================== 清理 ====================
    dispose3DScene() {
        if (this.animationId) {
            cancelAnimationFrame(this.animationId);
            this.animationId = null;
        }
        if (this._onResize) {
            window.removeEventListener('resize', this._onResize);
            this._onResize = null;
        }
        if (this._resizeObserver) {
            this._resizeObserver.disconnect();
            this._resizeObserver = null;
        }
        if (this.controls) {
            this.controls.dispose();
            this.controls = null;
        }
        if (this.scene) {
            const disposed = new Set();
            this.scene.traverse(obj => {
                if (obj.geometry && !disposed.has(obj.geometry)) {
                    disposed.add(obj.geometry);
                    obj.geometry.dispose();
                }
                if (obj.material) {
                    const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
                    mats.forEach(mat => {
                        if (!disposed.has(mat)) {
                            disposed.add(mat);
                            if (mat.map && mat.map.dispose) mat.map.dispose();
                            mat.dispose();
                        }
                    });
                }
            });
            this.scene = null;
        }
        if (this.renderer) {
            this.renderer.dispose();
            if (this.renderer.domElement && this.renderer.domElement.parentNode) {
                this.renderer.domElement.parentNode.removeChild(this.renderer.domElement);
            }
            this.renderer = null;
        }
        this.camera = null;
        this.meshes = [];
        this.staticMeshes = [];
        this.cubeGeometry = null;
        this.edgeGeometry = null;
        this.layerMaterials = [];
        this.edgeMaterial = null;
        this.floorMaterial = null;
        this.currentView = 'initial';
    },

    cleanup() {
        this.stopTimer();
        if (this.submitTimeout) {
            clearTimeout(this.submitTimeout);
            this.submitTimeout = null;
        }
        this.dispose3DScene();
    }
};

// ==================== 全局函数（HTML 内联事件） ====================
function startThreeViewGame() {
    ThreeViewGame.startGame();
}

function submitThreeViewAnswer() {
    ThreeViewGame.submitAnswer();
}

function restartThreeViewGame() {
    ThreeViewGame.restartGame();
}

function refreshThreeViewCube() {
    ThreeViewGame.refreshCube();
}

function switchToView(viewType) {
    ThreeViewGame.switchView(viewType);
}

function clearThreeViewAnswers() {
    ThreeViewGame.clearAnswers();
}