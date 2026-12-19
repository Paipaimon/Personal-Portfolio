/* Unbounded sparse Conway's Game of Life engine with multi-color & faction rules. */
(function (root) {
    'use strict';

    // Supports coordinates in [-1048576, 1048575] (over 4 trillion cells) with zero string allocation.
    const COORD_OFFSET = 1048576;
    const COORD_STRIDE = 2097152;
    const MIN_COORD = -COORD_OFFSET + 2;
    const MAX_COORD = COORD_OFFSET - 3;

    const NEIGHBOR_DELTAS = [
        -COORD_STRIDE - 1, -COORD_STRIDE, -COORD_STRIDE + 1,
        -1, 1,
        COORD_STRIDE - 1, COORD_STRIDE, COORD_STRIDE + 1
    ];

    const LIFE_COLORS = Object.freeze([
        Object.freeze({ id: 0, name: '珊瑚红', hex: '#ef4444' }),
        Object.freeze({ id: 1, name: '琥珀金', hex: '#f59e0b' }),
        Object.freeze({ id: 2, name: '翡翠绿', hex: '#10b981' }),
        Object.freeze({ id: 3, name: '蔚海蓝', hex: '#0ea5e9' })
    ]);

    function maskFromDigits(digits) {
        let mask = 0;
        for (const n of digits) mask |= (1 << n);
        return mask;
    }

    const LIFE_RULES = Object.freeze([
        Object.freeze({
            id: 'classic',
            name: '经典生命 (B3/S23)',
            notation: 'B3/S23',
            bornMask: maskFromDigits([3]),
            surviveMask: maskFromDigits([2, 3]),
            description: '默认经典规则：所有颜色视为同种活细胞，新生细胞随机着色'
        }),
        Object.freeze({
            id: 'highlife',
            name: '高生命 (B36/S23)',
            notation: 'B36/S23',
            bornMask: maskFromDigits([3, 6]),
            surviveMask: maskFromDigits([2, 3]),
            description: '存在自复制体，适合观察扩散与周期复制结构'
        }),
        Object.freeze({
            id: 'daynight',
            name: '昼夜对称 (B3678/S34678)',
            notation: 'B3678/S34678',
            bornMask: maskFromDigits([3, 6, 7, 8]),
            surviveMask: maskFromDigits([3, 4, 6, 7, 8]),
            description: '黑白正负对称生态，稠密区域也能形成稳定团块与飞船'
        }),
        Object.freeze({
            id: 'seeds',
            name: '爆炸种子 (B2/S)',
            notation: 'B2/S',
            bornMask: maskFromDigits([2]),
            surviveMask: 0,
            description: '活细胞下代即逝、两邻即生，形成高速连锁晶体火花'
        }),
        Object.freeze({
            id: 'maze',
            name: '迷宫生长 (B3/S12345)',
            notation: 'B3/S12345',
            bornMask: maskFromDigits([3]),
            surviveMask: maskFromDigits([1, 2, 3, 4, 5]),
            description: '从任意小团块自动向外蔓生出复杂迷宫走廊'
        }),
        Object.freeze({
            id: 'replicator',
            name: '分形复制 (B1357/S1357)',
            notation: 'B1357/S1357',
            bornMask: maskFromDigits([1, 3, 5, 7]),
            surviveMask: maskFromDigits([1, 3, 5, 7]),
            description: '任意绘制的图案都会周期性地自我复制为对称分形阵列'
        })
    ]);

    const RULE_MAP = new Map(LIFE_RULES.map(rule => [rule.id, rule]));
    const SPEED_STEPS = Object.freeze([1, 2, 4, 8, 12, 20, 30, 60]);

    function packCoord(x, y) {
        return (y + COORD_OFFSET) * COORD_STRIDE + (x + COORD_OFFSET);
    }

    function unpackX(key) {
        return (key % COORD_STRIDE) - COORD_OFFSET;
    }

    function unpackY(key) {
        return Math.floor(key / COORD_STRIDE) - COORD_OFFSET;
    }

    function inCoordBounds(x, y) {
        return x >= MIN_COORD && x <= MAX_COORD && y >= MIN_COORD && y <= MAX_COORD;
    }

    class ConwayLife {
        constructor({ random = Math.random } = {}) {
            this.random = random;
            this.cells = new Map();
            this.ruleId = 'classic';
            this.factionMode = false;
            this.brush = 'random'; // 0 | 1 | 2 | 3 | 'random'
            this.running = false;
            this.generation = 0;
            this.speedIndex = 3; // 8 gen/s
            this.elapsed = 0;
            this.colorCounts = [0, 0, 0, 0];
            this.neighborBuffer = new Map();
        }

        get rule() {
            return RULE_MAP.get(this.ruleId) || LIFE_RULES[0];
        }

        get speed() {
            return SPEED_STEPS[this.speedIndex];
        }

        get cellCount() {
            return this.cells.size;
        }

        setRule(ruleId) {
            if (!RULE_MAP.has(ruleId)) return false;
            this.ruleId = ruleId;
            return true;
        }

        setFactionMode(enabled) {
            this.factionMode = Boolean(enabled);
            return this.factionMode;
        }

        toggleFactionMode() {
            this.factionMode = !this.factionMode;
            return this.factionMode;
        }

        setBrush(brush) {
            if (brush === 'random') {
                this.brush = 'random';
                return true;
            }
            const id = Number(brush);
            if (Number.isInteger(id) && id >= 0 && id < LIFE_COLORS.length) {
                this.brush = id;
                return true;
            }
            return false;
        }

        randomColorId() {
            return Math.floor(this.random() * LIFE_COLORS.length) % LIFE_COLORS.length;
        }

        resolveBrushColor() {
            return this.brush === 'random' ? this.randomColorId() : this.brush;
        }

        hasCell(x, y) {
            if (!inCoordBounds(x, y)) return false;
            return this.cells.has(packCoord(x, y));
        }

        getCell(x, y) {
            if (!inCoordBounds(x, y)) return undefined;
            return this.cells.get(packCoord(x, y));
        }

        setCell(x, y, colorId = this.resolveBrushColor()) {
            if (!Number.isInteger(x) || !Number.isInteger(y) || !inCoordBounds(x, y)) return false;
            const color = ((colorId % LIFE_COLORS.length) + LIFE_COLORS.length) % LIFE_COLORS.length;
            const key = packCoord(x, y);
            const prev = this.cells.get(key);
            if (prev === color) return false;
            if (prev !== undefined) this.colorCounts[prev]--;
            this.cells.set(key, color);
            this.colorCounts[color]++;
            return true;
        }

        deleteCell(x, y) {
            if (!Number.isInteger(x) || !Number.isInteger(y) || !inCoordBounds(x, y)) return false;
            const key = packCoord(x, y);
            const prev = this.cells.get(key);
            if (prev === undefined) return false;
            this.cells.delete(key);
            this.colorCounts[prev]--;
            return true;
        }

        paintLine(x0, y0, x1, y1, mode = 'draw', paintedKeys = null) {
            let changed = 0;
            let dx = Math.abs(x1 - x0);
            let dy = Math.abs(y1 - y0);
            const sx = x0 < x1 ? 1 : -1;
            const sy = y0 < y1 ? 1 : -1;
            let err = dx - dy;
            let x = x0;
            let y = y0;

            while (true) {
                if (inCoordBounds(x, y)) {
                    const key = packCoord(x, y);
                    if (mode === 'erase') {
                        if (this.deleteCell(x, y)) changed++;
                    } else if (!paintedKeys || !paintedKeys.has(key)) {
                        const color = this.resolveBrushColor();
                        if (this.setCell(x, y, color)) changed++;
                        if (paintedKeys) paintedKeys.add(key);
                    }
                }
                if (x === x1 && y === y1) break;
                const e2 = err * 2;
                if (e2 > -dy) { err -= dy; x += sx; }
                if (e2 < dx) { err += dx; y += sy; }
            }
            return changed;
        }

        toggleRunning() {
            this.running = !this.running;
            this.elapsed = 0;
            return this.running;
        }

        setRunning(running) {
            this.running = Boolean(running);
            if (!this.running) this.elapsed = 0;
            return this.running;
        }

        faster() {
            if (this.speedIndex < SPEED_STEPS.length - 1) this.speedIndex++;
            return this.speed;
        }

        slower() {
            if (this.speedIndex > 0) this.speedIndex--;
            return this.speed;
        }

        reset() {
            this.cells.clear();
            this.colorCounts = [0, 0, 0, 0];
            this.generation = 0;
            this.running = false;
            this.elapsed = 0;
        }

        loadCells(entries) {
            this.cells.clear();
            this.colorCounts = [0, 0, 0, 0];
            if (!entries) return 0;
            for (const entry of entries) {
                const x = Array.isArray(entry) ? entry[0] : entry.x;
                const y = Array.isArray(entry) ? entry[1] : entry.y;
                const color = Array.isArray(entry) ? entry[2] : entry.color;
                this.setCell(x, y, Number.isInteger(color) ? color : this.randomColorId());
            }
            return this.cells.size;
        }

        exportCells() {
            const list = [];
            for (const [key, color] of this.cells) {
                list.push({ x: unpackX(key), y: unpackY(key), color });
            }
            return list;
        }

        pickMajorityColor(packedCounts) {
            const c0 = packedCounts & 15;
            const c1 = (packedCounts >>> 4) & 15;
            const c2 = (packedCounts >>> 8) & 15;
            const c3 = (packedCounts >>> 12) & 15;
            const max = Math.max(c0, c1, c2, c3);
            if (max === 0) return this.randomColorId();
            let tieCount = 0;
            let winner = 0;
            if (c0 === max) { winner = 0; tieCount++; }
            if (c1 === max) { if (++tieCount === 1) winner = 1; }
            if (c2 === max) { if (++tieCount === 1) winner = 2; }
            if (c3 === max) { if (++tieCount === 1) winner = 3; }
            if (tieCount === 1) return winner;
            // On an exact tie among multiple factions, pick uniformly among the tied top factions.
            let pick = Math.floor(this.random() * tieCount);
            if (c0 === max && pick-- === 0) return 0;
            if (c1 === max && pick-- === 0) return 1;
            if (c2 === max && pick-- === 0) return 2;
            return 3;
        }

        step() {
            if (this.cells.size === 0) {
                this.generation++;
                return 0;
            }
            const rule = this.rule;
            const bornMask = rule.bornMask;
            const surviveMask = rule.surviveMask;
            const useMajority = this.factionMode;
            const counts = this.neighborBuffer;
            counts.clear();

            for (const [key, color] of this.cells) {
                const inc = (1 << 16) | (1 << (color << 2));
                for (let i = 0; i < 8; i++) {
                    const nk = key + NEIGHBOR_DELTAS[i];
                    counts.set(nk, (counts.get(nk) || 0) + inc);
                }
            }

            const nextCells = new Map();
            const nextColorCounts = [0, 0, 0, 0];

            for (const [key, packed] of counts) {
                const total = packed >>> 16;
                const existing = this.cells.get(key);
                if (existing !== undefined) {
                    if (surviveMask & (1 << total)) {
                        nextCells.set(key, existing);
                        nextColorCounts[existing]++;
                    }
                } else if (bornMask & (1 << total)) {
                    const color = useMajority ? this.pickMajorityColor(packed) : this.randomColorId();
                    nextCells.set(key, color);
                    nextColorCounts[color]++;
                }
            }

            // Support rules with S0 if ever added.
            if (surviveMask & 1) {
                for (const [key, color] of this.cells) {
                    if (!counts.has(key)) {
                        nextCells.set(key, color);
                        nextColorCounts[color]++;
                    }
                }
            }

            this.cells = nextCells;
            this.colorCounts = nextColorCounts;
            this.generation++;
            return nextCells.size;
        }

        update(dt) {
            if (!this.running || !Number.isFinite(dt) || dt <= 0) return 0;
            const clampedDt = Math.min(dt, 0.25);
            const interval = 1 / this.speed;
            this.elapsed += clampedDt;
            let stepped = 0;
            // Cap steps per animation frame so ultra-dense patterns keep UI responsive.
            const maxStepsPerFrame = 6;
            while (this.elapsed >= interval && stepped < maxStepsPerFrame) {
                this.elapsed -= interval;
                this.step();
                stepped++;
            }
            if (stepped === maxStepsPerFrame && this.elapsed > interval) {
                this.elapsed = 0;
            }
            return stepped;
        }
    }

    const lifeApi = {
        ConwayLife,
        LIFE_COLORS,
        LIFE_RULES,
        SPEED_STEPS,
        packCoord,
        unpackX,
        unpackY
    };
    root.CanvasLife = lifeApi;
    if (typeof module !== 'undefined' && module.exports) module.exports = lifeApi;
})(typeof globalThis !== 'undefined' ? globalThis : window);
