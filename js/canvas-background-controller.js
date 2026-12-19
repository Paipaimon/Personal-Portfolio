/** The profile and automatic games share the background grid coordinates. */
class CanvasBackgroundController {
    constructor(canvas, themeManager) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.themeManager = themeManager;
        this.state = {
            width: 0, height: 0, offsetX: 0, offsetY: 0, scale: 1,
            isDragging: false, hasMouse: false, hoverX: 0, hoverY: 0,
            erasableBlocks: [], maxErasableBlocks: Infinity, frameCount: 0, fps: 60
        };
        // Grid-cell bounds, independent of viewport size or camera position.
        const profile = { x: -12, y: -11, w: 10, h: 9 };
        this.regions = {
            profile,
            snake: { x: -14, y: 2, w: 12, h: 12 },
            tetris: { x: 2, y: -18, w: 10, h: 16 },
            profileView: { ...profile, w: profile.w + 2, h: profile.h + 1 },
            overview: { x: -16, y: -20, w: 30, h: 36 }
        };
        this.snake = new CanvasGames.AutoSnake();
        this.tetris = new CanvasGames.AutoTetris();
        this.life = typeof CanvasLife !== 'undefined' ? new CanvasLife.ConwayLife() : null;
        this.lifeStroke = null;
        this.erasableBlockIndex = new Map();
        this.effects = [];
        this.defaultView = true;
        this.exploring = false;
        this.focusedView = 'default';
        this.planRequest = 0;
        this.listeners = [];
        this.pointers = new Map();
        this.onThemeChange = () => { this.syncLifePalette(); this.draw(); };
        this.onPackChange = () => { this.syncLifePalette(); this.draw(); };
        this.loop = this.loop.bind(this);
    }

    listen(target, type, callback, options) {
        target.addEventListener(type, callback, options);
        this.listeners.push(() => target.removeEventListener(type, callback, options));
    }

    initialize() {
        this.entry = document.getElementById('canvas-entry');
        this.homeButton = document.getElementById('canvas-home');
        this.snakeLink = document.getElementById('canvas-snake-link');
        this.tetrisLink = document.getElementById('canvas-tetris-link');
        this.exploreButton = document.getElementById('canvas-explore');
        this.nav = document.getElementById('canvas-nav');
        this.lifePanel = document.getElementById('canvas-life-panel');
        this.profile = document.getElementById('canvas-profile');
        this.snakeControls = document.getElementById('canvas-snake-controls');
        this.tetrisControls = document.getElementById('canvas-tetris-controls');
        CanvasProfile.render(this.profile, window.PORTFOLIO_PROFILE);
        this.setupLifeControls();
        this.listen(document.getElementById('homepage-content'), 'dragstart', event => event.preventDefault());
        this.listen(this.entry, 'click', () => this.focusRegion('profile'));
        this.listen(this.exploreButton, 'click', () => this.enterExploration());
        document.querySelectorAll('[data-canvas-view]').forEach(button => {
            this.listen(button, 'click', () => this.focusRegion(button.dataset.canvasView));
        });
        document.querySelectorAll('[data-canvas-reset]').forEach(button => {
            this.listen(button, 'click', () => this.resetGame(button.dataset.canvasReset));
        });
        // Prevent browser middle-click autoscroll icon when panning with middle mouse button.
        this.listen(this.canvas, 'mousedown', event => { if (event.button === 1) event.preventDefault(); });
        this.listen(this.canvas, 'auxclick', event => { if (event.button === 1) event.preventDefault(); });
        this.listen(this.canvas, 'pointerdown', event => this.pointerDown(event));
        this.listen(this.canvas, 'pointermove', event => this.pointerMove(event));
        this.listen(this.canvas, 'pointerup', event => this.pointerUp(event));
        this.listen(this.canvas, 'pointercancel', event => this.pointerUp(event, true));
        this.listen(this.canvas, 'lostpointercapture', event => this.pointerUp(event, true));
        this.listen(this.canvas, 'pointerleave', () => { this.state.hasMouse = false; });
        this.listen(this.canvas, 'wheel', event => {
            if (!this.exploring) {
                if (event.ctrlKey) event.preventDefault();
                return;
            }
            event.preventDefault();
            this.camera = null;
            this.zoomAt(event.clientX, event.clientY, this.state.scale * Math.exp(-event.deltaY * 0.001));
        }, { passive: false });
        this.listen(window, 'keydown', event => {
            if (event.target.closest('input, textarea, select, [contenteditable="true"]')) return;
            if (event.key === 'Escape') { this.focusRegion('default'); return; }
            if (this.exploring && this.life && !event.ctrlKey && !event.metaKey && !event.altKey) {
                if (event.code === 'Space' && !event.target.closest('button, a')) {
                    event.preventDefault();
                    this.life.toggleRunning();
                    this.syncLifeUI();
                } else if (event.key === '.' || event.key === 'ArrowRight') {
                    event.preventDefault();
                    this.life.step();
                    this.syncLifeStats();
                    this.draw();
                }
            }
        });
        // Ctrl-wheel must not bypass the normal-view canvas zoom lock.
        this.listen(window, 'wheel', event => {
            if (event.ctrlKey) {
                event.preventDefault();
                if (this.exploring && event.target.closest?.('#canvas-profile')) {
                    this.camera = null;
                    this.zoomAt(event.clientX, event.clientY, this.state.scale * Math.exp(-event.deltaY * 0.001));
                }
            }
        }, { passive: false });
        this.listen(window, 'resize', () => this.resize());
        this.themeManager.onThemeChange(this.onThemeChange);
        this.themeManager.onPackChange?.(this.onPackChange);
        this.syncLifePalette();
        this.resize();
        this.running = true;
        const controller = this;
        this.snakeDebug = Object.freeze({
            get seed() { return controller.snake.seed; },
            newSeed: () => this.planSnake(),
            restart: (seed = this.snake.seed) => this.planSnake(seed)
        });
        window.canvasSnakeDebug = this.snakeDebug;
        console.info('[CanvasSnake] 控制台生成新种子：canvasSnakeDebug.newSeed()；复现：canvasSnakeDebug.restart(seed)');
        this.planSnake();
        this.animationFrame = requestAnimationFrame(this.loop);
    }

    planSnake(rawSeed) {
        if (!rawSeed || !String(rawSeed).trim()) {
            const values = new Uint32Array(2);
            crypto.getRandomValues(values);
            rawSeed = [...values].map(value => value.toString(36)).join('-');
        }
        const seed = String(rawSeed).trim().slice(0, 80);
        console.info(`[CanvasSnake] seed: ${seed}`);
        this.snakeWorker?.terminate();
        this.snake = new CanvasGames.AutoSnake({ seed });
        this.snakePlanning = true;
        const id = ++this.planRequest;
        const fallback = () => {
            if (id !== this.planRequest) return;
            this.snakeWorker?.terminate();
            this.snakeWorker = null;
            this.snakePlanning = false;
            console.warn('[CanvasSnake] 后台计算不可用，改为实时安全寻路。');
        };
        try {
            this.snakeWorker = new Worker('js/canvas-snake-worker.js');
            this.snakeWorker.onmessage = event => {
                const message = event.data;
                if (id !== this.planRequest || message.id !== id || !this.running) return;
                if (message.type === 'complete') {
                    this.snake.applyPlan(message.plan);
                    this.snakePlanning = false;
                    console.info(`[CanvasSnake] seed: ${seed} · ${message.plan.candidates} 条获胜候选中最少 ${message.plan.steps} 步`);
                    this.snakeWorker.terminate();
                    this.snakeWorker = null;
                } else if (message.type === 'error') fallback();
            };
            this.snakeWorker.onerror = fallback;
            this.snakeWorker.postMessage({ id, seed });
        } catch (_) { fallback(); }
        return seed;
    }

    setupLifeControls() {
        if (!this.lifePanel || !this.life) return;
        this.lifeUi = {
            toggleBtn: document.getElementById('life-toggle'),
            stepBtn: document.getElementById('life-step'),
            slowerBtn: document.getElementById('life-slower'),
            fasterBtn: document.getElementById('life-faster'),
            resetBtn: document.getElementById('life-reset'),
            speedLabel: document.getElementById('life-speed'),
            statsLabel: document.getElementById('life-stats'),
            ruleSelect: document.getElementById('life-rule-select'),
            ruleDesc: document.getElementById('life-rule-desc'),
            factionToggle: document.getElementById('life-faction-toggle'),
            factionBar: document.getElementById('life-faction-bar'),
            factionSegments: [...document.querySelectorAll('[data-faction-seg]')],
            factionCounts: [...document.querySelectorAll('[data-faction-count]')],
            brushButtons: [...this.lifePanel.querySelectorAll('[data-life-brush]')],
            collapseBtn: document.getElementById('life-collapse')
        };

        if (this.lifeUi.ruleSelect) {
            this.lifeUi.ruleSelect.replaceChildren(...CanvasLife.LIFE_RULES.map(rule => {
                const option = document.createElement('option');
                option.value = rule.id;
                option.textContent = rule.name;
                return option;
            }));
            this.lifeUi.ruleSelect.value = this.life.ruleId;
            this.listen(this.lifeUi.ruleSelect, 'change', event => {
                this.life.setRule(event.target.value);
                this.syncLifeUI();
            });
        }

        if (this.lifeUi.factionToggle) {
            this.listen(this.lifeUi.factionToggle, 'click', () => {
                this.life.toggleFactionMode();
                this.syncLifeUI();
            });
        }

        this.lifeUi.brushButtons.forEach(button => {
            this.listen(button, 'click', () => {
                this.life.setBrush(button.dataset.lifeBrush);
                this.syncLifeUI();
            });
        });

        if (this.lifeUi.toggleBtn) {
            this.listen(this.lifeUi.toggleBtn, 'click', () => {
                this.life.toggleRunning();
                this.syncLifeUI();
            });
        }
        if (this.lifeUi.stepBtn) {
            this.listen(this.lifeUi.stepBtn, 'click', () => {
                this.life.step();
                this.syncLifeStats();
                this.draw();
            });
        }
        if (this.lifeUi.slowerBtn) {
            this.listen(this.lifeUi.slowerBtn, 'click', () => {
                this.life.slower();
                this.syncLifeUI();
            });
        }
        if (this.lifeUi.fasterBtn) {
            this.listen(this.lifeUi.fasterBtn, 'click', () => {
                this.life.faster();
                this.syncLifeUI();
            });
        }
        if (this.lifeUi.resetBtn) {
            this.listen(this.lifeUi.resetBtn, 'click', () => {
                this.life.reset();
                this.syncLifeUI();
                this.draw();
            });
        }
        if (this.lifeUi.collapseBtn) {
            this.listen(this.lifeUi.collapseBtn, 'click', () => {
                const collapsed = this.lifePanel.classList.toggle('is-collapsed');
                this.lifeUi.collapseBtn.setAttribute('aria-expanded', String(!collapsed));
                this.lifeUi.collapseBtn.textContent = collapsed ? '展开' : '收起';
            });
        }

        this.syncLifePalette();
        this.syncLifeUI();
    }

    getLifePalette() {
        if (typeof this.themeManager.getPaletteColors === 'function') {
            const palette = this.themeManager.getPaletteColors();
            if (palette.length >= 4) return palette;
        }
        return CanvasLife.LIFE_COLORS;
    }

    colorLuminance(hex) {
        if (typeof hex !== 'string') return 0.5;
        const clean = hex.trim().replace('#', '');
        if (clean.length !== 6) return 0.5;
        const r = parseInt(clean.slice(0, 2), 16) / 255;
        const g = parseInt(clean.slice(2, 4), 16) / 255;
        const b = parseInt(clean.slice(4, 6), 16) / 255;
        return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    }

    needsContrastBorder(fillHex, bgHex) {
        return Math.abs(this.colorLuminance(fillHex) - this.colorLuminance(bgHex)) < 0.16;
    }

    syncLifePalette() {
        const palette = this.getLifePalette();
        const root = document.documentElement;
        palette.forEach((entry, idx) => {
            root.style.setProperty(`--life-color-${idx}`, entry.hex);
        });
        if (!this.lifeUi) return;
        this.lifeUi.brushButtons.forEach(btn => {
            const brush = btn.dataset.lifeBrush;
            if (brush === 'random') return;
            const idx = Number(brush);
            const entry = palette[idx];
            if (!entry) return;
            btn.title = `${entry.name}（主题色 ${idx + 1}）`;
            const textSpan = btn.querySelector('span:last-child');
            if (textSpan) textSpan.textContent = entry.shortName || entry.name;
        });
    }

    blockCoordKey(gridX, gridY) {
        return typeof CanvasLife !== 'undefined' ? CanvasLife.packCoord(gridX, gridY) : `${gridX},${gridY}`;
    }

    addErasableBlock(gridX, gridY, colorId) {
        const keys = this.themeManager.getAvailableThemes();
        const safeId = ((colorId % keys.length) + keys.length) % keys.length;
        const key = this.blockCoordKey(gridX, gridY);
        const existing = this.erasableBlockIndex.get(key);
        const targetThemeKey = keys[safeId];
        const blockColor = this.themeManager.getThemeConfig(targetThemeKey)?.canvas?.blockColor || '#ffffff';
        if (existing) {
            existing.colorId = safeId;
            existing.targetThemeKey = targetThemeKey;
            existing.blockColor = blockColor;
            existing.isClicked = false;
            existing.fadeProgress = 0;
            return existing;
        }
        const block = { gridX, gridY, colorId: safeId, targetThemeKey, blockColor, isClicked: false, fadeProgress: 0 };
        this.state.erasableBlocks.push(block);
        this.erasableBlockIndex.set(key, block);
        return block;
    }

    rebuildErasableBlockIndex() {
        this.erasableBlockIndex.clear();
        for (const block of this.state.erasableBlocks) {
            this.erasableBlockIndex.set(this.blockCoordKey(block.gridX, block.gridY), block);
        }
    }

    syncLifeUI() {
        if (!this.lifeUi || !this.life) return;
        const { toggleBtn, slowerBtn, fasterBtn, speedLabel, ruleSelect, ruleDesc, factionToggle, brushButtons } = this.lifeUi;
        if (toggleBtn) {
            toggleBtn.textContent = this.life.running ? '⏸ 暂停' : '▶ 开始';
            toggleBtn.setAttribute('aria-pressed', String(this.life.running));
        }
        if (speedLabel) speedLabel.textContent = `${this.life.speed}/s`;
        if (slowerBtn) slowerBtn.disabled = this.life.speedIndex <= 0;
        if (fasterBtn) fasterBtn.disabled = this.life.speedIndex >= CanvasLife.SPEED_STEPS.length - 1;
        if (ruleSelect && ruleSelect.value !== this.life.ruleId) ruleSelect.value = this.life.ruleId;
        if (factionToggle) {
            factionToggle.setAttribute('aria-checked', String(this.life.factionMode));
        }
        if (ruleDesc) {
            ruleDesc.textContent = this.life.factionMode
                ? `${this.life.rule.notation} · 四色阵营已开启：新生细胞按周围活邻居的多数色决定`
                : this.life.rule.description;
        }
        const currentBrush = String(this.life.brush);
        brushButtons.forEach(btn => {
            btn.setAttribute('aria-pressed', String(btn.dataset.lifeBrush === currentBrush));
        });
        this.syncLifeStats();
    }

    syncLifeStats() {
        if (!this.lifeUi || !this.life) return;
        const total = this.life.cellCount;
        if (this.lifeUi.statsLabel) {
            this.lifeUi.statsLabel.textContent = `第 ${this.life.generation} 代 · ${total} 细胞`;
        }
        if (this.lifeUi.factionBar) {
            const showFactions = this.life.factionMode || total > 0;
            this.lifeUi.factionBar.hidden = !showFactions;
            if (showFactions) {
                const counts = this.life.colorCounts;
                this.lifeUi.factionSegments.forEach(seg => {
                    const idx = Number(seg.dataset.factionSeg);
                    const pct = total > 0 ? (counts[idx] / total) * 100 : 25;
                    seg.style.width = `${pct.toFixed(1)}%`;
                });
                this.lifeUi.factionCounts.forEach(el => {
                    const idx = Number(el.dataset.factionCount);
                    el.textContent = String(counts[idx] || 0);
                });
            }
        }
    }

    setExploration(enabled) {
        const wasExploring = this.exploring;
        this.exploring = enabled;
        document.body.classList.toggle('canvas-exploring', enabled);
        this.nav.hidden = !enabled;
        this.exploreButton.hidden = enabled;
        if (this.lifePanel) this.lifePanel.hidden = !enabled;

        if (enabled && !wasExploring) {
            // Preserve all homepage blocks directly into Exploration Mode's Game of Life.
            if (this.life) {
                const keys = this.themeManager.getAvailableThemes();
                const entries = [];
                for (const block of this.state.erasableBlocks) {
                    if (block.isClicked) continue;
                    const color = Number.isInteger(block.colorId)
                        ? block.colorId
                        : Math.max(0, keys.indexOf(block.targetThemeKey));
                    entries.push({ x: block.gridX, y: block.gridY, color });
                }
                this.life.loadCells(entries);
                this.state.erasableBlocks = [];
                this.erasableBlockIndex.clear();
            }
            this.syncLifePalette();
            this.syncLifeUI();
        } else if (!enabled && wasExploring) {
            // Pause Life and preserve all evolved/drawn cells back onto the homepage canvas.
            this.lifeStroke = null;
            if (this.life) {
                this.life.setRunning(false);
                this.state.erasableBlocks = [];
                this.erasableBlockIndex.clear();
                for (const [key, colorId] of this.life.cells) {
                    this.addErasableBlock(CanvasLife.unpackX(key), CanvasLife.unpackY(key), colorId);
                }
                this.life.cells.clear();
                this.life.colorCounts = [0, 0, 0, 0];
            }
            this.syncLifeUI();
        }
    }

    resetGame(name) {
        if (name === 'snake') {
            this.planSnake();
        } else if (name === 'tetris') this.tetris.reset();
        this.draw();
    }

    enterExploration() {
        this.setExploration(true);
        this.focusRegion('overview');
    }

    exitExploration() { this.focusRegion('default'); }

    resize() {
        const oldWidth = this.state.width, oldHeight = this.state.height;
        this.state.width = window.innerWidth;
        this.state.height = window.innerHeight;
        const ratio = Math.min(window.devicePixelRatio || 1, 2);
        this.canvas.width = Math.round(this.state.width * ratio);
        this.canvas.height = Math.round(this.state.height * ratio);
        this.canvas.style.width = `${this.state.width}px`;
        this.canvas.style.height = `${this.state.height}px`;
        this.ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
        if (!this.defaultView && oldWidth) {
            this.state.offsetX += (this.state.width - oldWidth) / 2;
            this.state.offsetY += (this.state.height - oldHeight) / 2;
            this.camera = null;
            if (this.focusedView) this.fitRegion(this.focusedView, false);
        }
        this.draw();
    }

    getGridFromScreen(x, y) {
        const size = 50 * this.state.scale;
        return { gridX: Math.floor((x - this.state.offsetX) / size), gridY: Math.floor((y - this.state.offsetY) / size) };
    }

    focusRegion(name) {
        this.gesture = null;
        this.lifeStroke = null;
        this.pinch = null;
        this.state.isDragging = this.state.hasMouse = false;
        const captured = [...this.pointers.keys()];
        this.pointers.clear();
        captured.forEach(id => {
            if (this.canvas.hasPointerCapture(id)) this.canvas.releasePointerCapture(id);
        });
        if (name === 'home') name = 'default';
        document.querySelectorAll('#canvas-nav [data-canvas-view]').forEach(button => {
            button.setAttribute('aria-pressed', String(button.dataset.canvasView === name));
        });
        if (name === 'default') {
            this.setExploration(false);
            document.body.classList.remove('canvas-section-open');
            this.defaultView = true;
            this.focusedView = name;
            this.moveCamera({ offsetX: 0, offsetY: 0, scale: 1 });
            // Always land on the homepage introduction, regardless of the
            // document scroll position from which the canvas was entered.
            window.scrollTo(0, 0);
            this.entry.focus?.({ preventScroll: true });
            return;
        }
        if (!this.regions[name]) return;
        document.body.classList.add('canvas-section-open');
        this.defaultView = false;
        this.focusedView = name;
        window.scrollTo(0, 0);
        this.fitRegion(name);
    }

    fitRegion(name, animate = true) {
        const r = this.regions[name === 'profile' && this.exploring ? 'profileView' : name], top = 100;
        const bottom = this.exploring ? 140 : 100;
        const availableWidth = Math.max(180, this.state.width - 48);
        const availableHeight = Math.max(180, this.state.height - top - bottom);
        const isGame = name === 'snake' || name === 'tetris';
        const regionHeight = (r.h + (isGame ? 1.5 : 0)) * 50;
        const scale = this.exploring ? Math.min(name === 'profile' ? 1.2 : 1, availableWidth / (r.w * 50), availableHeight / (regionHeight + 50)) : 1;
        const regionWidth = !this.exploring && name === 'profile' ? Math.min(r.w * 50, availableWidth) : r.w * 50;
        const target = {
            scale,
            offsetX: this.state.width / 2 - (r.x * 50 + regionWidth / 2) * scale,
            offsetY: top + availableHeight / 2 - (r.y * 50 + regionHeight / 2) * scale
        };
        this.moveCamera(target, animate);
    }

    moveCamera(target, animate = true) {
        if (!animate || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            Object.assign(this.state, target);
            this.camera = null;
        } else this.camera = { from: { scale: this.state.scale, offsetX: this.state.offsetX, offsetY: this.state.offsetY }, target, start: performance.now() };
        this.draw();
    }

    zoomAt(x, y, scale) {
        if (!this.exploring) return false;
        const old = this.state.scale;
        this.defaultView = false;
        this.state.scale = Math.max(0.08, Math.min(3, scale));
        const factor = this.state.scale / old;
        this.state.offsetX = x - (x - this.state.offsetX) * factor;
        this.state.offsetY = y - (y - this.state.offsetY) * factor;
        this.focusedView = null;
        return true;
    }

    pointerDown(event) {
        if (event.button !== 0 && event.button !== 1) return;
        event.preventDefault();
        // Finish a mode-exit transition before an input can interrupt its scale reset.
        if (!this.exploring && this.state.scale !== 1) {
            if (this.camera) Object.assign(this.state, this.camera.target);
            else this.state.scale = 1;
        }
        this.camera = null;
        this.canvas.setPointerCapture(event.pointerId);
        this.pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
        if (this.pointers.size === 2) {
            this.gesture = null;
            this.lifeStroke = null;
            this.pinch = this.pinchMetrics();
            return;
        }
        if (this.pointers.size > 2) return;

        if (this.exploring && this.life && event.button === 0) {
            const { gridX, gridY } = this.getGridFromScreen(event.clientX, event.clientY);
            const isOrigin = (gridX === 0 || gridX === -1) && (gridY === 0 || gridY === -1);
            const gameCell = this.getGameCellAtGrid(gridX, gridY);
            if (!isOrigin && !gameCell) {
                const mode = this.life.hasCell(gridX, gridY) ? 'erase' : 'draw';
                const paintedKeys = new Set();
                this.lifeStroke = { pointerId: event.pointerId, mode, lastX: gridX, lastY: gridY, paintedKeys };
                this.life.paintLine(gridX, gridY, gridX, gridY, mode, paintedKeys);
                this.syncLifeStats();
                this.draw();
                this.updateCursor(event.clientX, event.clientY);
                return;
            }
        }

        this.gesture = { button: event.button, x: event.clientX, y: event.clientY, lastX: event.clientX, lastY: event.clientY, moved: false };
        this.state.isDragging = !this.exploring || event.button === 1;
        this.updateCursor(event.clientX, event.clientY);
    }

    pinchMetrics() {
        const [a, b] = [...this.pointers.values()];
        return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, distance: Math.hypot(a.x - b.x, a.y - b.y) };
    }

    pointerMove(event) {
        this.state.hoverX = event.clientX;
        this.state.hoverY = event.clientY;
        this.state.hasMouse = true;
        if (this.pointers.has(event.pointerId)) this.pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
        if (this.pointers.size >= 2) {
            const next = this.pinchMetrics();
            if (this.pinch && this.pinch.distance > 0) {
                if (this.exploring) this.zoomAt(this.pinch.x, this.pinch.y, this.state.scale * next.distance / this.pinch.distance);
                this.state.offsetX += next.x - this.pinch.x;
                this.state.offsetY += next.y - this.pinch.y;
                if (next.x !== this.pinch.x || next.y !== this.pinch.y) {
                    this.defaultView = false;
                    this.focusedView = null;
                }
            }
            this.pinch = next;
            return;
        }
        if (this.lifeStroke && this.lifeStroke.pointerId === event.pointerId) {
            const { gridX, gridY } = this.getGridFromScreen(event.clientX, event.clientY);
            if (gridX !== this.lifeStroke.lastX || gridY !== this.lifeStroke.lastY) {
                this.life.paintLine(this.lifeStroke.lastX, this.lifeStroke.lastY, gridX, gridY, this.lifeStroke.mode, this.lifeStroke.paintedKeys);
                this.lifeStroke.lastX = gridX;
                this.lifeStroke.lastY = gridY;
                this.syncLifeStats();
                this.draw();
            }
            this.updateCursor(event.clientX, event.clientY);
            return;
        }
        const g = this.gesture;
        if (g && this.pointers.has(event.pointerId)) {
            if (Math.hypot(event.clientX - g.x, event.clientY - g.y) > 4) g.moved = true;
            const canPan = !this.exploring || g.button === 1;
            if (g.moved && canPan) {
                this.defaultView = false;
                this.state.offsetX += event.clientX - g.lastX;
                this.state.offsetY += event.clientY - g.lastY;
                this.focusedView = null;
            }
            g.lastX = event.clientX;
            g.lastY = event.clientY;
        } else if (!this.pointers.size && !this.exploring && event.target === this.canvas) this.generateInteractiveBlocks(event.clientX, event.clientY);
        this.updateCursor(event.clientX, event.clientY);
    }

    pointerUp(event, cancelled = false) {
        if (!this.pointers.has(event.pointerId)) return;
        if (this.lifeStroke && this.lifeStroke.pointerId === event.pointerId) {
            this.lifeStroke = null;
        }
        const g = this.gesture;
        if (!cancelled && g && !g.moved && g.button === 0) this.clickAt(event.clientX, event.clientY);
        this.pointers.delete(event.pointerId);
        this.gesture = null;
        this.pinch = null;
        this.state.isDragging = false;
        if (this.canvas.hasPointerCapture(event.pointerId)) this.canvas.releasePointerCapture(event.pointerId);
        // After a pinch, the remaining finger continues panning without a jump.
        if (this.pointers.size === 1) {
            const remaining = [...this.pointers.values()][0];
            this.gesture = { button: 1, x: remaining.x, y: remaining.y, lastX: remaining.x, lastY: remaining.y, moved: true };
            this.state.isDragging = true;
        }
        this.updateCursor(event.clientX, event.clientY);
    }

    getGameCellAtGrid(gridX, gridY) {
        const snake = this.regions.snake;
        if (gridX >= snake.x && gridX < snake.x + snake.w && gridY >= snake.y && gridY < snake.y + snake.h) {
            return { game: 'snake', x: gridX - snake.x, y: gridY - snake.y };
        }
        const tetris = this.regions.tetris;
        if (gridX >= tetris.x && gridX < tetris.x + tetris.w && gridY >= tetris.y && gridY < tetris.y + tetris.h) {
            return { game: 'tetris', x: gridX - tetris.x, y: gridY - tetris.y };
        }
        return null;
    }

    updateCursor(clientX, clientY) {
        if (this.gesture && (!this.exploring || this.gesture.button === 1)) {
            this.canvas.style.cursor = 'grabbing';
            return;
        }
        if (this.lifeStroke) {
            this.canvas.style.cursor = 'crosshair';
            return;
        }
        const { gridX, gridY } = this.getGridFromScreen(clientX, clientY);
        if ((gridX === 0 || gridX === -1) && (gridY === 0 || gridY === -1)) {
            this.canvas.style.cursor = 'pointer';
            return;
        }
        const cell = this.getGameCellAtGrid(gridX, gridY);
        if (cell) {
            const interactive = cell.game === 'snake'
                ? this.snake.canSetFood(cell.x, cell.y)
                : this.tetris.canAddBlock(cell.x, cell.y);
            this.canvas.style.cursor = interactive ? 'pointer' : (this.exploring ? 'default' : 'grab');
            return;
        }
        if (this.exploring && this.life) {
            this.canvas.style.cursor = 'crosshair';
            return;
        }
        const hitBlock = this.erasableBlockIndex.get(this.blockCoordKey(gridX, gridY));
        this.canvas.style.cursor = (hitBlock && !hitBlock.isClicked) ? 'pointer' : 'grab';
    }

    pushEffect(effect) {
        if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
        this.effects.push({ ...effect, start: performance.now() });
    }

    handleSnakeClick(x, y) {
        if (!this.snake.canSetFood(x, y)) return false;
        if (this.snakePlanning || this.snakeWorker) {
            this.planRequest++;
            this.snakeWorker?.terminate();
            this.snakeWorker = null;
            this.snakePlanning = false;
        }
        if (!this.snake.setFood(x, y)) return false;
        const r = this.regions.snake;
        this.pushEffect({ type: 'food-move', gridX: r.x + x, gridY: r.y + y, duration: 320 });
        this.draw();
        return true;
    }

    handleTetrisClick(x, y) {
        const result = this.tetris.addBlock(x, y);
        if (!result.added) return false;
        const r = this.regions.tetris;
        this.pushEffect({ type: 'block-add', gridX: r.x + x, gridY: r.y + y, duration: 260 });
        for (const row of result.clearedRows) {
            this.pushEffect({ type: 'line-clear', gridX: r.x, gridY: r.y + row, w: r.w, duration: 360 });
        }
        this.draw();
        return true;
    }

    clickAt(x, y) {
        const { gridX, gridY } = this.getGridFromScreen(x, y);
        if (gridX === 0 && gridY === 0) { this.focusRegion('profile'); return; }
        if (gridX === -1 && gridY === -1) { this.focusRegion('default'); return; }
        if (gridX === 0 && gridY === -1) { this.focusRegion('snake'); return; }
        if (gridX === -1 && gridY === 0) { this.focusRegion('tetris'); return; }
        const gameCell = this.getGameCellAtGrid(gridX, gridY);
        if (gameCell) {
            if (gameCell.game === 'snake') this.handleSnakeClick(gameCell.x, gameCell.y);
            else this.handleTetrisClick(gameCell.x, gameCell.y);
            return;
        }
        const hit = this.erasableBlockIndex.get(this.blockCoordKey(gridX, gridY));
        if (hit && !hit.isClicked) {
            hit.isClicked = true;
            hit.fadeStartTime = performance.now();
            const keys = this.themeManager.getAvailableThemes();
            const themeKey = Number.isInteger(hit.colorId) ? (keys[hit.colorId] || hit.targetThemeKey) : hit.targetThemeKey;
            if (this.onBlockClickCallback) this.onBlockClickCallback(themeKey);
        }
    }

    generateInteractiveBlocks(x, y) {
        if (this.state.erasableBlocks.length >= this.state.maxErasableBlocks || Math.random() >= 0.04) return;
        const { gridX, gridY } = this.getGridFromScreen(x, y);
        if ((gridX === 0 || gridX === -1) && (gridY === 0 || gridY === -1)) return;
        if (['profile', 'snake', 'tetris'].some(name => {
            const r = this.regions[name];
            return gridX >= r.x - 1 && gridX < r.x + r.w + 1 && gridY >= r.y - 1 && gridY < r.y + r.h + 1;
        })) return;
        if (['snake', 'tetris'].some(name => {
            const r = this.regions[name];
            return gridX >= r.x && gridX < r.x + r.w && gridY === r.y + r.h;
        })) return;
        if (this.erasableBlockIndex.has(this.blockCoordKey(gridX, gridY))) return;
        const keys = this.themeManager.getAvailableThemes();
        const colorId = Math.floor(Math.random() * keys.length);
        this.addErasableBlock(gridX, gridY, colorId);
    }

    draw() {
        const { width, height, offsetX, offsetY, scale } = this.state;
        if (!width) return;
        const ctx = this.ctx, theme = this.themeManager.getCurrentTheme(), c = theme.canvas;
        ctx.fillStyle = c.bgColor;
        ctx.fillRect(0, 0, width, height);
        ctx.save();
        ctx.translate(offsetX, offsetY);
        ctx.scale(scale, scale);
        const left = -offsetX / scale, top = -offsetY / scale;
        const minGridX = Math.floor(left / 50);
        const maxGridX = Math.ceil((left + width / scale) / 50);
        const minGridY = Math.floor(top / 50);
        const maxGridY = Math.ceil((top + height / scale) / 50);
        ctx.lineWidth = 1 / scale;
        const drawMinorGrid = scale >= 0.22;
        for (let x = minGridX; x <= maxGridX; x++) {
            if (x === 0 && this.defaultView) continue;
            if (x !== 0 && !drawMinorGrid) continue;
            ctx.strokeStyle = x === 0 ? c.axisColor : c.lineColor;
            ctx.beginPath(); ctx.moveTo(x * 50, top); ctx.lineTo(x * 50, top + height / scale); ctx.stroke();
        }
        for (let y = minGridY; y <= maxGridY; y++) {
            if (y === 0 && this.defaultView) continue;
            if (y !== 0 && !drawMinorGrid) continue;
            ctx.strokeStyle = y === 0 ? c.axisColor : c.lineColor;
            ctx.beginPath(); ctx.moveTo(left, y * 50); ctx.lineTo(left + width / scale, y * 50); ctx.stroke();
        }
        if (!this.exploring && this.state.erasableBlocks.length > 0) {
            this.drawErasableBlocks(ctx, minGridX, maxGridX, minGridY, maxGridY, scale, theme);
        }
        ctx.globalAlpha = 1;
        if (this.exploring && this.life && this.life.cellCount > 0) {
            this.drawLifeCells(ctx, minGridX, maxGridX, minGridY, maxGridY, scale, theme);
        }
        this.drawRegion('profile', '01 / 关于我', '关于我 · 媒体与联系', theme);
        this.drawRegion('tetris', '02 / 自动俄罗斯方块', `10 × 16 · 已消除 ${this.tetris.lines} 行 · 点击相邻空格添块`, theme, '可交互');
        this.drawRegion('snake', '03 / 自动贪吃蛇', `${this.snake.size} × ${this.snake.size} · 得分 ${this.snake.score} · 点击空格移动食物`, theme, '可交互');
        const snake = this.regions.snake;
        this.snake.body.forEach((cell, index) => {
            ctx.fillStyle = c.highlightColor;
            ctx.globalAlpha = index === 0 ? 1 : 0.25 + 0.55 * (1 - index / this.snake.body.length);
            ctx.fillRect((snake.x + cell.x) * 50 + 3, (snake.y + cell.y) * 50 + 3, 44, 44);
        });
        ctx.globalAlpha = 1;
        if (this.snake.food) {
            const x = (snake.x + this.snake.food.x + 0.5) * 50, y = (snake.y + this.snake.food.y + 0.5) * 50;
            ctx.strokeStyle = c.highlightColor;
            ctx.lineWidth = 2;
            ctx.beginPath(); ctx.arc(x, y, 10, 0, Math.PI * 2); ctx.stroke();
            ctx.fillStyle = c.highlightColor;
            ctx.fillRect(x - 2, y - 2, 4, 4);
        }
        const r = this.regions.tetris;
        const tile = (x, y, color) => {
            if (y < 0) return;
            ctx.fillStyle = c.highlightColor;
            ctx.globalAlpha = color === 8 ? 0.88 : 0.35 + color * 0.075;
            ctx.fillRect((r.x + x) * 50 + 2, (r.y + y) * 50 + 2, 46, 46);
            ctx.globalAlpha = 1;
            ctx.strokeStyle = color === 8 ? c.bgColor : c.axisColor;
            ctx.lineWidth = color === 8 ? 1.5 : 1;
            ctx.strokeRect((r.x + x) * 50 + 5, (r.y + y) * 50 + 5, 40, 40);
        };
        this.tetris.board.forEach((row, y) => row.forEach((color, x) => { if (color) tile(x, y, color); }));
        const piece = this.tetris.piece;
        if (piece) piece.matrix.forEach((row, y) => row.forEach((filled, x) => { if (filled) tile(piece.x + x, piece.y + y, piece.color); }));

        // Draw transient interaction feedback effects.
        const now = performance.now();
        this.effects.forEach(effect => {
            const progress = Math.min(1, (now - effect.start) / effect.duration);
            const alpha = 1 - progress;
            if (effect.type === 'food-move') {
                const cx = (effect.gridX + 0.5) * 50, cy = (effect.gridY + 0.5) * 50;
                ctx.strokeStyle = c.highlightColor;
                ctx.globalAlpha = alpha * 0.85;
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.arc(cx, cy, 10 + 18 * progress, 0, Math.PI * 2);
                ctx.stroke();
            } else if (effect.type === 'block-add') {
                const inset = 2 + 6 * progress;
                ctx.strokeStyle = c.highlightColor;
                ctx.globalAlpha = alpha * 0.9;
                ctx.lineWidth = 2;
                ctx.strokeRect(effect.gridX * 50 + inset, effect.gridY * 50 + inset, 50 - inset * 2, 50 - inset * 2);
            } else if (effect.type === 'line-clear') {
                ctx.fillStyle = c.highlightColor;
                ctx.globalAlpha = alpha * 0.35;
                ctx.fillRect(effect.gridX * 50, effect.gridY * 50, effect.w * 50, 50);
            }
            ctx.globalAlpha = 1;
        });

        if (this.state.hasMouse && !this.gesture) {
            const cell = this.getGridFromScreen(this.state.hoverX, this.state.hoverY);
            const gameCell = this.getGameCellAtGrid(cell.gridX, cell.gridY);
            if (gameCell?.game === 'snake' && this.snake.canSetFood(gameCell.x, gameCell.y)) {
                const cx = (cell.gridX + 0.5) * 50, cy = (cell.gridY + 0.5) * 50;
                ctx.fillStyle = c.highlightColor;
                ctx.globalAlpha = Math.max(c.highlightOpacity, 0.14);
                ctx.fillRect(cell.gridX * 50 + 2, cell.gridY * 50 + 2, 46, 46);
                ctx.save();
                ctx.strokeStyle = c.highlightColor;
                ctx.globalAlpha = 0.72;
                ctx.lineWidth = 1.8;
                ctx.setLineDash([4, 3]);
                ctx.beginPath(); ctx.arc(cx, cy, 11, 0, Math.PI * 2); ctx.stroke();
                ctx.restore();
                ctx.fillStyle = c.highlightColor;
                ctx.globalAlpha = 0.72;
                ctx.fillRect(cx - 2, cy - 2, 4, 4);
                ctx.globalAlpha = 1;
            } else if (gameCell?.game === 'tetris' && this.tetris.canAddBlock(gameCell.x, gameCell.y)) {
                const willClear = this.tetris.wouldClearLine(gameCell.x, gameCell.y);
                if (willClear) {
                    ctx.fillStyle = c.highlightColor;
                    ctx.globalAlpha = 0.16;
                    ctx.fillRect(r.x * 50, cell.gridY * 50, r.w * 50, 50);
                }
                ctx.fillStyle = c.highlightColor;
                ctx.globalAlpha = willClear ? 0.32 : 0.22;
                ctx.fillRect(cell.gridX * 50 + 3, cell.gridY * 50 + 3, 44, 44);
                ctx.save();
                ctx.strokeStyle = c.highlightColor;
                ctx.globalAlpha = 0.85;
                ctx.lineWidth = 1.6;
                ctx.setLineDash([5, 4]);
                ctx.strokeRect(cell.gridX * 50 + 4, cell.gridY * 50 + 4, 42, 42);
                ctx.restore();
                const cx = (cell.gridX + 0.5) * 50, cy = (cell.gridY + 0.5) * 50;
                ctx.strokeStyle = c.highlightColor;
                ctx.globalAlpha = 0.8;
                ctx.lineWidth = 1.8;
                ctx.beginPath();
                ctx.moveTo(cx - 6, cy); ctx.lineTo(cx + 6, cy);
                ctx.moveTo(cx, cy - 6); ctx.lineTo(cx, cy + 6);
                ctx.stroke();
                ctx.globalAlpha = 1;
            } else if (this.exploring && this.life && !((cell.gridX === 0 || cell.gridX === -1) && (cell.gridY === 0 || cell.gridY === -1)) && !gameCell) {
                const exists = this.life.hasCell(cell.gridX, cell.gridY);
                const palette = this.getLifePalette();
                if (exists) {
                    ctx.save();
                    ctx.strokeStyle = c.highlightColor;
                    ctx.globalAlpha = 0.85;
                    ctx.lineWidth = Math.max(1.5, 2 / scale);
                    ctx.setLineDash([5 / Math.max(0.4, scale), 4 / Math.max(0.4, scale)]);
                    ctx.strokeRect(cell.gridX * 50 + 3, cell.gridY * 50 + 3, 44, 44);
                    ctx.restore();
                } else if (this.life.brush === 'random') {
                    ctx.globalAlpha = 0.55;
                    ctx.fillStyle = palette[0].hex; ctx.fillRect(cell.gridX * 50 + 4, cell.gridY * 50 + 4, 21, 21);
                    ctx.fillStyle = palette[1].hex; ctx.fillRect(cell.gridX * 50 + 25, cell.gridY * 50 + 4, 21, 21);
                    ctx.fillStyle = palette[2].hex; ctx.fillRect(cell.gridX * 50 + 4, cell.gridY * 50 + 25, 21, 21);
                    ctx.fillStyle = palette[3].hex; ctx.fillRect(cell.gridX * 50 + 25, cell.gridY * 50 + 25, 21, 21);
                    ctx.globalAlpha = 0.6;
                    ctx.strokeStyle = c.axisColor;
                    ctx.lineWidth = 1 / scale;
                    ctx.strokeRect(cell.gridX * 50 + 4, cell.gridY * 50 + 4, 42, 42);
                    ctx.globalAlpha = 1;
                } else {
                    const brushHex = palette[this.life.brush]?.hex || c.highlightColor;
                    ctx.fillStyle = brushHex;
                    ctx.globalAlpha = 0.55;
                    ctx.fillRect(cell.gridX * 50 + 3, cell.gridY * 50 + 3, 44, 44);
                    if (this.needsContrastBorder(brushHex, c.bgColor)) {
                        ctx.strokeStyle = c.axisColor;
                        ctx.globalAlpha = 0.85;
                        ctx.lineWidth = Math.max(1, 1.5 / scale);
                        ctx.strokeRect(cell.gridX * 50 + 3, cell.gridY * 50 + 3, 44, 44);
                    }
                    ctx.globalAlpha = 1;
                }
            } else {
                ctx.fillStyle = c.highlightColor;
                ctx.globalAlpha = c.highlightOpacity;
                ctx.fillRect(cell.gridX * 50, cell.gridY * 50, 50, 50);
                ctx.globalAlpha = 1;
            }
        }
        ctx.restore();
        this.syncWorldElements();
    }

    drawErasableBlocks(ctx, minGridX, maxGridX, minGridY, maxGridY, scale, theme) {
        const palette = this.getLifePalette();
        const keys = this.themeManager.getAvailableThemes();
        const bgHex = theme.canvas.bgColor;
        const axisColor = theme.canvas.axisColor;
        const buckets = [[], [], [], []];
        const fading = [];
        const minX = minGridX - 1, maxX = maxGridX + 1;
        const minY = minGridY - 1, maxY = maxGridY + 1;

        for (const block of this.state.erasableBlocks) {
            if (block.gridX < minX || block.gridX > maxX || block.gridY < minY || block.gridY > maxY) continue;
            const cid = Number.isInteger(block.colorId)
                ? ((block.colorId % 4) + 4) % 4
                : Math.max(0, keys.indexOf(block.targetThemeKey));
            if (block.isClicked) {
                fading.push({ block, hex: palette[cid]?.hex || block.blockColor });
            } else {
                buckets[cid].push(block.gridX, block.gridY);
            }
        }

        const pad = scale >= 0.45 ? 1 : 0;
        const size = 50 - pad * 2;
        for (let c = 0; c < 4; c++) {
            const coords = buckets[c];
            if (!coords.length) continue;
            const hex = palette[c]?.hex || '#ffffff';
            ctx.fillStyle = hex;
            ctx.globalAlpha = 1;
            for (let i = 0; i < coords.length; i += 2) {
                ctx.fillRect(coords[i] * 50 + pad, coords[i + 1] * 50 + pad, size, size);
            }
            if (scale >= 0.3 && this.needsContrastBorder(hex, bgHex)) {
                ctx.strokeStyle = axisColor;
                ctx.globalAlpha = 0.72;
                ctx.lineWidth = Math.max(1, 1 / scale);
                for (let i = 0; i < coords.length; i += 2) {
                    ctx.strokeRect(coords[i] * 50 + pad + 0.5, coords[i + 1] * 50 + pad + 0.5, size - 1, size - 1);
                }
            }
        }

        for (const { block, hex } of fading) {
            ctx.fillStyle = hex;
            ctx.globalAlpha = 1 - block.fadeProgress;
            const inset = 25 * block.fadeProgress;
            ctx.fillRect(block.gridX * 50 + inset, block.gridY * 50 + inset, 50 - inset * 2, 50 - inset * 2);
        }
        ctx.globalAlpha = 1;
    }

    drawLifeCells(ctx, minGridX, maxGridX, minGridY, maxGridY, scale, theme) {
        const palette = this.getLifePalette();
        const bgHex = theme.canvas.bgColor;
        const axisColor = theme.canvas.axisColor;
        const buckets = [[], [], [], []];
        const minX = minGridX - 1, maxX = maxGridX + 1;
        const minY = minGridY - 1, maxY = maxGridY + 1;
        for (const [key, color] of this.life.cells) {
            const gx = CanvasLife.unpackX(key);
            if (gx < minX || gx > maxX) continue;
            const gy = CanvasLife.unpackY(key);
            if (gy < minY || gy > maxY) continue;
            buckets[color].push(gx, gy);
        }
        const pad = scale >= 0.45 ? 2 : (scale >= 0.2 ? 1 : 0);
        const size = 50 - pad * 2;
        for (let c = 0; c < 4; c++) {
            const coords = buckets[c];
            if (!coords.length) continue;
            const hex = palette[c]?.hex || '#ffffff';
            ctx.fillStyle = hex;
            ctx.globalAlpha = 0.94;
            for (let i = 0; i < coords.length; i += 2) {
                ctx.fillRect(coords[i] * 50 + pad, coords[i + 1] * 50 + pad, size, size);
            }
            if (scale >= 0.28 && this.needsContrastBorder(hex, bgHex)) {
                ctx.strokeStyle = axisColor;
                ctx.globalAlpha = 0.82;
                ctx.lineWidth = Math.max(1, 1.2 / scale);
                for (let i = 0; i < coords.length; i += 2) {
                    ctx.strokeRect(coords[i] * 50 + pad + 0.5, coords[i + 1] * 50 + pad + 0.5, size - 1, size - 1);
                }
            }
        }
        if (scale >= 0.5) {
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
            ctx.lineWidth = 1;
            ctx.globalAlpha = 1;
            for (let c = 0; c < 4; c++) {
                const coords = buckets[c];
                const hex = palette[c]?.hex || '#ffffff';
                if (this.colorLuminance(hex) > 0.85) continue;
                for (let i = 0; i < coords.length; i += 2) {
                    ctx.strokeRect(coords[i] * 50 + 4.5, coords[i + 1] * 50 + 4.5, 41, 41);
                }
            }
        }
        ctx.globalAlpha = 1;
    }

    drawRegion(name, title, subtitle, theme, badge = '') {
        const r = this.regions[name], ctx = this.ctx;
        ctx.strokeStyle = theme.canvas.axisColor;
        ctx.lineWidth = 1.5;
        ctx.strokeRect(r.x * 50, r.y * 50, r.w * 50, r.h * 50);
        ctx.fillStyle = theme.homepage.textColor;
        ctx.font = '600 17px ui-monospace, monospace';
        const titleX = r.x * 50, titleY = r.y * 50 - 36;
        ctx.fillText(title, titleX, titleY);
        if (badge) {
            const titleW = ctx.measureText(title).width;
            ctx.font = '600 11px ui-monospace, monospace';
            const badgeText = `✦ ${badge}`;
            const badgeW = ctx.measureText(badgeText).width + 14;
            const badgeX = titleX + titleW + 10, badgeY = titleY - 14, badgeH = 19;
            ctx.fillStyle = theme.canvas.highlightColor;
            ctx.globalAlpha = 0.12;
            ctx.fillRect(badgeX, badgeY, badgeW, badgeH);
            ctx.globalAlpha = 0.75;
            ctx.strokeStyle = theme.canvas.axisColor;
            ctx.lineWidth = 1;
            ctx.strokeRect(badgeX, badgeY, badgeW, badgeH);
            ctx.fillStyle = theme.canvas.highlightColor;
            ctx.globalAlpha = 0.92;
            ctx.fillText(badgeText, badgeX + 7, titleY - 1);
            ctx.globalAlpha = 1;
        }
        ctx.fillStyle = theme.homepage.textColor;
        ctx.font = '12px ui-monospace, monospace';
        ctx.globalAlpha = 0.65;
        ctx.fillText(subtitle, r.x * 50, r.y * 50 - 14);
        ctx.globalAlpha = 1;
    }

    syncWorldElements() {
        const { scale, offsetX, offsetY, width, height } = this.state;
        const r = this.regions.profile;
        const x = offsetX + r.x * 50 * scale, y = offsetY + r.y * 50 * scale;
        this.profile.hidden = x + r.w * 50 * scale < 0 || x > width || y + r.h * 50 * scale < 0 || y > height;
        this.profile.style.transform = `translate(${x}px, ${y}px) scale(${scale})`;
        const place = (element, gridX, gridY, w, h) => {
            const sx = offsetX + gridX * 50 * scale, sy = offsetY + gridY * 50 * scale;
            element.hidden = sx + w * scale <= 0 || sx >= width || sy + h * scale <= 0 || sy >= height;
            element.style.transform = `translate(${sx}px, ${sy}px) scale(${scale})`;
        };
        place(this.entry, 0, 0, 50, 50);
        place(this.homeButton, -1, -1, 50, 50);
        place(this.snakeLink, 0, -1, 50, 50);
        place(this.tetrisLink, -1, 0, 50, 50);
        for (const name of ['snake', 'tetris']) {
            const game = this.regions[name];
            const controls = name === 'snake' ? this.snakeControls : this.tetrisControls;
            place(controls, game.x, game.y + game.h + 0.2, game.w * 50, 64);
        }
    }

    loop(time) {
        if (!this.running) return;
        const dt = this.lastTime === undefined ? 0 : Math.min(0.1, (time - this.lastTime) / 1000);
        this.lastTime = time;
        this.state.fps = dt ? 1 / dt : 60;
        this.state.frameCount++;
        if (!document.hidden) {
            if (!this.snakePlanning) {
                if (this.snake.won && this.snake.restartIn <= dt) this.planSnake();
                else this.snake.update(dt);
            }
            if (!this.nextAgeCheck || time >= this.nextAgeCheck) {
                CanvasProfile.updateAge?.(this.profile, window.PORTFOLIO_PROFILE?.birthDate);
                this.nextAgeCheck = time + 60000;
            }
            this.tetris.update(dt);
            if (this.exploring && this.life) {
                const stepped = this.life.update(dt);
                if (stepped > 0) this.syncLifeStats();
            }
            if (this.camera) {
                const t = Math.min(1, (time - this.camera.start) / 550), eased = 1 - Math.pow(1 - t, 3);
                for (const key of ['scale', 'offsetX', 'offsetY']) this.state[key] = this.camera.from[key] + (this.camera.target[key] - this.camera.from[key]) * eased;
                if (t === 1) this.camera = null;
            }
            let removedBlocks = false;
            this.state.erasableBlocks = this.state.erasableBlocks.filter(block => {
                if (block.isClicked) block.fadeProgress = Math.min(1, (time - block.fadeStartTime) / 200);
                if (block.fadeProgress >= 1) {
                    removedBlocks = true;
                    return false;
                }
                return true;
            });
            if (removedBlocks) this.rebuildErasableBlockIndex();
            this.effects = this.effects.filter(effect => (time - effect.start) < effect.duration);
            this.draw();
        }
        this.animationFrame = requestAnimationFrame(this.loop);
    }

    onBlockClick(callback) { this.onBlockClickCallback = callback; }
    getBlockInfo() { return this.state.erasableBlocks.map(block => ({ ...block })); }
    clearAllBlocks() { this.state.erasableBlocks = []; this.erasableBlockIndex.clear(); }
    getPerformanceStats() {
        return { fps: Math.round(this.state.fps), blockCount: this.state.erasableBlocks.length, maxBlocks: this.state.maxErasableBlocks, frameCount: this.state.frameCount, canvasSize: { width: this.state.width, height: this.state.height }, performanceGood: this.state.fps >= 30 };
    }
    destroy() {
        this.running = false;
        cancelAnimationFrame(this.animationFrame);
        this.planRequest++;
        this.snakeWorker?.terminate();
        if (window.canvasSnakeDebug === this.snakeDebug) delete window.canvasSnakeDebug;
        this.listeners.forEach(remove => remove());
        this.themeManager.offThemeChange(this.onThemeChange);
        this.themeManager.offPackChange?.(this.onPackChange);
    }
}
