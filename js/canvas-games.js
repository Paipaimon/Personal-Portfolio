/* Automatic game models shared by the homepage canvas and their Node checks. */
(function (root) {
    'use strict';

    function seededRandom(seed) {
        let value = 2166136261;
        for (const character of String(seed)) value = Math.imul(value ^ character.codePointAt(0), 16777619) >>> 0;
        return () => {
            value = (value + 0x6D2B79F5) >>> 0;
            let mixed = Math.imul(value ^ (value >>> 15), value | 1);
            mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), mixed | 61);
            return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
        };
    }

    const SNAKE_SIZE = 12;
    const SNAKE_CELLS = SNAKE_SIZE * SNAKE_SIZE;
    const SNAKE_CELL_X = new Uint8Array(SNAKE_CELLS);
    const SNAKE_CELL_Y = new Uint8Array(SNAKE_CELLS);
    const SNAKE_ADJ = new Int16Array(SNAKE_CELLS * 4);
    const SNAKE_ADJ_COUNT = new Uint8Array(SNAKE_CELLS);

    for (let y = 0; y < SNAKE_SIZE; y++) {
        for (let x = 0; x < SNAKE_SIZE; x++) {
            const c = y * SNAKE_SIZE + x;
            SNAKE_CELL_X[c] = x;
            SNAKE_CELL_Y[c] = y;
            let cnt = 0;
            if (y > 0) SNAKE_ADJ[c * 4 + cnt++] = (y - 1) * SNAKE_SIZE + x;
            if (x < SNAKE_SIZE - 1) SNAKE_ADJ[c * 4 + cnt++] = y * SNAKE_SIZE + (x + 1);
            if (y < SNAKE_SIZE - 1) SNAKE_ADJ[c * 4 + cnt++] = (y + 1) * SNAKE_SIZE + x;
            if (x > 0) SNAKE_ADJ[c * 4 + cnt++] = y * SNAKE_SIZE + (x - 1);
            SNAKE_ADJ_COUNT[c] = cnt;
        }
    }

    function snakeAreNeighbors(a, b) {
        const dx = SNAKE_CELL_X[a] - SNAKE_CELL_X[b];
        const dy = SNAKE_CELL_Y[a] - SNAKE_CELL_Y[b];
        return (dx === 1 || dx === -1) ? dy === 0 : (dx === 0 && (dy === 1 || dy === -1));
    }

    function buildBaseSnakeCycle(orientation = 0) {
        const S = SNAKE_SIZE;
        const raw = [];
        for (let x = 0; x < S; x++) raw.push([x, 0]);
        for (let y = 1; y < S; y++) {
            if (y % 2) {
                for (let x = S - 1; x >= 1; x--) raw.push([x, y]);
            } else {
                for (let x = 1; x < S; x++) raw.push([x, y]);
            }
        }
        for (let y = S - 1; y >= 1; y--) raw.push([0, y]);

        const ids = new Int16Array(SNAKE_CELLS);
        const mode = ((orientation % 4) + 4) % 4;
        for (let i = 0; i < SNAKE_CELLS; i++) {
            let [x, y] = raw[i];
            if (mode === 1) { const nx = S - 1 - y; y = x; x = nx; }
            else if (mode === 2) { x = S - 1 - x; y = S - 1 - y; }
            else if (mode === 3) { const nx = y; y = S - 1 - x; x = nx; }
            ids[i] = y * S + x;
        }
        return ids;
    }

    const SNAKE_PROFILES = [
        { orientation: 0, perturb: 0,  k1: 1.5, k2: 4.0, deformPasses: 6 },
        { orientation: 1, perturb: 0,  k1: 1.5, k2: 4.0, deformPasses: 6 },
        { orientation: 2, perturb: 0,  k1: 1.2, k2: 3.4, deformPasses: 6 },
        { orientation: 3, perturb: 0,  k1: 1.2, k2: 3.4, deformPasses: 6 },
        { orientation: 0, perturb: 18, k1: 1.8, k2: 4.8, deformPasses: 6 },
        { orientation: 1, perturb: 18, k1: 1.8, k2: 4.8, deformPasses: 6 },
        { orientation: 2, perturb: 24, k1: 1.0, k2: 2.8, deformPasses: 6 },
        { orientation: 3, perturb: 24, k1: 1.0, k2: 2.8, deformPasses: 6 },
        { orientation: 0, perturb: 12, k1: 1.4, k2: 3.8, deformPasses: 8 },
        { orientation: 1, perturb: 12, k1: 1.4, k2: 3.8, deformPasses: 8 },
        { orientation: 2, perturb: 30, k1: 2.0, k2: 5.2, deformPasses: 8 },
        { orientation: 3, perturb: 30, k1: 2.0, k2: 5.2, deformPasses: 8 }
    ];

    const DAG_POLICIES = [
        { cleanW: 0.0005, rawW: 0.005 },
        { cleanW: 0.001,  rawW: 0.05 },
        { cleanW: 0.002,  rawW: 0.25 },
        { cleanW: 0.002,  rawW: 1.5 },
        { cleanW: 0.12,   rawW: 1.5 },
        { cleanW: 0.60,   rawW: 5.0 },
        { cleanW: 2.00,   rawW: 100.0 }
    ];

    class AutoSnake {
        constructor({ seed = 'canvas-2026', variant = 0, random = null } = {}) {
            this.seed = String(seed).slice(0, 80);
            this.variant = variant;
            this.randomOverride = random;
            this.size = SNAKE_SIZE;
            this.rounds = 0;
            this.interval = 0.045;
            this.cycleIds = new Int16Array(SNAKE_CELLS);
            this.order = new Int16Array(SNAKE_CELLS);
            this.scratchCycle = new Int16Array(SNAKE_CELLS);
            this.scratchLoop = new Int16Array(SNAKE_CELLS);
            this.scratchMain = new Int16Array(SNAKE_CELLS);
            this.simCycle = new Int16Array(SNAKE_CELLS);
            this.simOrder = new Int16Array(SNAKE_CELLS);
            this.simBody = new Int16Array(SNAKE_CELLS);
            this.dpCost = new Float64Array(SNAKE_CELLS + 1);
            this.dpParent = new Int16Array(SNAKE_CELLS + 1);
            this.plan = null;
            this.reset();
        }

        id(cell) { return cell.y * this.size + cell.x; }
        cell(id) { return { x: SNAKE_CELL_X[id], y: SNAKE_CELL_Y[id] }; }
        distance(from, to) { return (this.order[to] - this.order[from] + SNAKE_CELLS) % SNAKE_CELLS; }

        get cycle() {
            const list = new Array(SNAKE_CELLS);
            for (let i = 0; i < SNAKE_CELLS; i++) list[i] = this.cell(this.cycleIds[i]);
            return list;
        }

        getProfile() {
            const idx = ((this.variant % SNAKE_PROFILES.length) + SNAKE_PROFILES.length) % SNAKE_PROFILES.length;
            return SNAKE_PROFILES[idx];
        }

        rebuildOrder(cycle = this.cycleIds, order = this.order) {
            for (let i = 0; i < SNAKE_CELLS; i++) order[cycle[i]] = i;
        }

        normalizeCycleToTail(cycle = this.cycleIds, order = this.order, tailId = this.id(this.body[this.body.length - 1])) {
            const shift = order[tailId];
            if (shift === 0) return;
            for (let i = 0; i < SNAKE_CELLS; i++) {
                this.scratchCycle[i] = cycle[(shift + i) % SNAKE_CELLS];
            }
            for (let i = 0; i < SNAKE_CELLS; i++) {
                const c = this.scratchCycle[i];
                cycle[i] = c;
                order[c] = i;
            }
        }

        reset(seed = this.seed) {
            this.seed = String(seed).slice(0, 80);
            if (this.plan && this.plan.seed !== this.seed) this.plan = null;
            if (this.plan) this.variant = this.plan.variant;
            this.random = this.randomOverride || seededRandom(this.seed);
            this.choose = seededRandom(`${this.seed} / route / ${this.variant}`);
            const profile = this.getProfile();
            const base = buildBaseSnakeCycle(profile.orientation);
            this.cycleIds.set(base);
            this.rebuildOrder();
            if (profile.perturb > 0) {
                for (let s = 0; s < profile.perturb; s++) {
                    const targetIdx = 8 + Math.floor(this.choose() * (SNAKE_CELLS - 12));
                    this.pullTargetCloserInCycle(3, this.cycleIds[targetIdx], 1);
                }
            }
            this.rounds++;
            this.body = [3, 2, 1, 0].map(index => this.cell(this.cycleIds[index]));
            this.headIndex = 3;
            this.score = 0;
            this.steps = 0;
            this.won = false;
            this.elapsed = 0;
            this.restartIn = 1.8;
            this.route = [];
            this.replayIndex = 0;
            this.lastPathLength = null;
            this.rewires = 0;
            this.directPaths = 0;
            this.foodMoves = 0;
            this.status = this.plan ? 'ready' : 'live';
            this.placeFood();
        }

        placeFood() {
            const occupied = new Uint8Array(SNAKE_CELLS);
            for (let i = 0; i < this.body.length; i++) occupied[this.id(this.body[i])] = 1;
            const available = [];
            for (let id = 0; id < SNAKE_CELLS; id++) if (!occupied[id]) available.push(id);
            this.food = available.length ? this.cell(available[Math.floor(this.random() * available.length)]) : null;
            this.route = [];
        }

        canSetFood(x, y) {
            if (this.won || !Number.isInteger(x) || !Number.isInteger(y)) return false;
            if (x < 0 || x >= this.size || y < 0 || y >= this.size) return false;
            for (let i = 0; i < this.body.length; i++) {
                if (this.body[i].x === x && this.body[i].y === y) return false;
            }
            return true;
        }

        setFood(x, y) {
            if (!this.canSetFood(x, y)) return false;
            this.food = { x, y };
            // Leaving replay mode is safe because cycleIds stays synced with body on live runs.
            this.plan = null;
            this.status = 'interactive';
            this.route = [];
            this.foodMoves++;
            return true;
        }

        /**
         * Splice skipped empty closed sub-loops from between body segments into
         * the empty segment ahead of pHead. Operates on (cycle, pos, bodyIds, bodyLen)
         * where bodyIds[0] is head and bodyIds[bodyLen-1] is tail.
         */
        reclaimSkippedLoopsOn(cycle, pos, bodyIds, bodyLen, countRewires = true) {
            this.normalizeCycleToTail(cycle, pos, bodyIds[bodyLen - 1]);
            let pHead = pos[bodyIds[0]];
            if (pHead === bodyLen - 1) return pHead;

            const scratchLoop = this.scratchLoop;
            const scratchCycle = this.scratchCycle;
            let changed = true;
            let guard = 0;

            while (changed && pHead > bodyLen - 1 && guard++ < 48) {
                changed = false;
                for (let k = 0; k < bodyLen - 1; k++) {
                    const pB = pos[bodyIds[k]];
                    const pA = pos[bodyIds[k + 1]];
                    const m = pB - pA - 1;
                    if (m <= 0) continue;

                    const u1 = cycle[pA + 1];
                    const um = cycle[pB - 1];
                    if (!snakeAreNeighbors(u1, um)) continue;

                    for (let idx = 0; idx < m; idx++) scratchLoop[idx] = cycle[pA + 1 + idx];

                    let insertAfterQ = -1;
                    let reverseLoop = false;
                    let startIdx = 0;

                    outerSearch:
                    for (let idx = 0; idx < m; idx++) {
                        const x = scratchLoop[idx];
                        const y = scratchLoop[(idx + 1) % m];
                        const base = x * 4;
                        const deg = SNAKE_ADJ_COUNT[x];

                        for (let d = 0; d < deg; d++) {
                            const w = SNAKE_ADJ[base + d];
                            const qw = pos[w];

                            if (qw >= pHead) {
                                const wNext = cycle[(qw + 1) % SNAKE_CELLS];
                                if (snakeAreNeighbors(wNext, y)) {
                                    insertAfterQ = qw;
                                    reverseLoop = true;
                                    startIdx = idx;
                                    break outerSearch;
                                }
                            }

                            const qPrev = qw === 0 ? SNAKE_CELLS - 1 : qw - 1;
                            if (qPrev >= pHead) {
                                const wPrev = cycle[qPrev];
                                if (snakeAreNeighbors(wPrev, y)) {
                                    insertAfterQ = qPrev;
                                    reverseLoop = false;
                                    startIdx = (idx + 1) % m;
                                    break outerSearch;
                                }
                            }
                        }
                    }

                    if (insertAfterQ >= pHead) {
                        let wp = pA + 1;
                        for (let q = pB; q <= insertAfterQ; q++) scratchCycle[wp++] = cycle[q];
                        if (reverseLoop) {
                            for (let step = 0; step < m; step++) {
                                scratchCycle[wp++] = scratchLoop[(startIdx - step + m) % m];
                            }
                        } else {
                            for (let step = 0; step < m; step++) {
                                scratchCycle[wp++] = scratchLoop[(startIdx + step) % m];
                            }
                        }
                        for (let q = pA + 1; q <= insertAfterQ; q++) {
                            const c = scratchCycle[q];
                            cycle[q] = c;
                            pos[c] = q;
                        }
                        pHead = pos[bodyIds[0]];
                        if (countRewires) this.rewires++;
                        changed = true;
                        if (pHead === bodyLen - 1) break;
                    }
                }
            }
            return pHead;
        }

        reclaimSkippedLoops() {
            const L = this.body.length;
            for (let i = 0; i < L; i++) this.simBody[i] = this.id(this.body[i]);
            return this.reclaimSkippedLoopsOn(this.cycleIds, this.order, this.simBody, L, true);
        }

        /**
         * If food sits inside a non-clean skipped gap behind pHead, try detaching a
         * closed empty sub-loop containing food from that gap and splicing it ahead of pHead.
         */
        reclaimFoodSubLoop(foodId) {
            const pHead = this.order[this.id(this.body[0])];
            const pFood = this.order[foodId];
            if (pFood >= pHead) return false;

            const L = this.body.length;
            const cycle = this.cycleIds;
            const pos = this.order;
            let gapA = -1, gapB = -1;
            for (let k = 0; k < L - 1; k++) {
                const pB = pos[this.id(this.body[k])];
                const pA = pos[this.id(this.body[k + 1])];
                if (pFood > pA && pFood < pB) { gapA = pA; gapB = pB; break; }
            }
            if (gapA < 0) return false;

            for (let i = gapA; i < pFood; i++) {
                const u1 = cycle[i];
                const u2 = cycle[i + 1];
                const base = u1 * 4;
                const deg = SNAKE_ADJ_COUNT[u1];
                for (let d = 0; d < deg; d++) {
                    const w2 = SNAKE_ADJ[base + d];
                    const jPlus1 = pos[w2];
                    if (jPlus1 <= pFood || jPlus1 > gapB) continue;
                    const j = jPlus1 - 1;
                    if (!snakeAreNeighbors(cycle[j], u2)) continue;
                    const m = j - i;
                    const scratchLoop = this.scratchLoop;
                    for (let idx = 0; idx < m; idx++) scratchLoop[idx] = cycle[i + 1 + idx];

                    for (let idx = 0; idx < m; idx++) {
                        const x = scratchLoop[idx];
                        const y = scratchLoop[(idx + 1) % m];
                        const bx = x * 4;
                        const dx = SNAKE_ADJ_COUNT[x];
                        for (let nd = 0; nd < dx; nd++) {
                            const mw = SNAKE_ADJ[bx + nd];
                            const pmw = pos[mw];
                            if (pmw < pHead) continue;
                            const mq = pmw - m;
                            const mwNext = cycle[(pmw + 1) % SNAKE_CELLS];
                            if (snakeAreNeighbors(mwNext, y)) {
                                this.applyDouble2x2Splice(i, j, mq, true, idx);
                                this.rewires++;
                                return true;
                            }
                            const pmwPrev = pmw === 0 ? SNAKE_CELLS - 1 : pmw - 1;
                            if (pmwPrev >= pHead && snakeAreNeighbors(cycle[pmwPrev], y)) {
                                this.applyDouble2x2Splice(i, j, pmwPrev - m, false, (idx + 1) % m);
                                this.rewires++;
                                return true;
                            }
                        }
                    }
                }
            }
            return false;
        }

        applyDouble2x2Splice(i, j, insertMainQ, reverseLoop, startIdx) {
            const cycle = this.cycleIds;
            const pos = this.order;
            const m = j - i;
            const mainLen = SNAKE_CELLS - m;
            const scratchLoop = this.scratchLoop;
            const scratchMain = this.scratchMain;

            for (let idx = 0; idx < m; idx++) scratchLoop[idx] = cycle[i + 1 + idx];
            let mp = 0;
            for (let k = 0; k <= i; k++) scratchMain[mp++] = cycle[k];
            for (let k = j + 1; k < SNAKE_CELLS; k++) scratchMain[mp++] = cycle[k];

            let wp = 0;
            for (let k = 0; k <= insertMainQ; k++) {
                const c = scratchMain[k];
                cycle[wp] = c;
                pos[c] = wp++;
            }
            if (reverseLoop) {
                for (let step = 0; step < m; step++) {
                    const c = scratchLoop[(startIdx - step + m) % m];
                    cycle[wp] = c;
                    pos[c] = wp++;
                }
            } else {
                for (let step = 0; step < m; step++) {
                    const c = scratchLoop[(startIdx + step) % m];
                    cycle[wp] = c;
                    pos[c] = wp++;
                }
            }
            for (let k = insertMainQ + 1; k < mainLen; k++) {
                const c = scratchMain[k];
                cycle[wp] = c;
                pos[c] = wp++;
            }
        }

        pullTargetCloserInCycle(pHead, targetId, maxPasses) {
            if (targetId < 0) return;
            const cycle = this.cycleIds;
            const pos = this.order;

            for (let pass = 0; pass < maxPasses; pass++) {
                const pTarget = pos[targetId];
                if (pTarget <= pHead + 3) break;

                let bestGain = 2;
                let bestI = -1, bestJ = -1, bestInsertQ = -1, bestRev = false, bestStart = 0;

                for (let i = pHead; i <= SNAKE_CELLS - 4; i++) {
                    const u1 = cycle[i];
                    const u2 = cycle[i + 1];
                    const baseU1 = u1 * 4;
                    const degU1 = SNAKE_ADJ_COUNT[u1];

                    for (let d = 0; d < degU1; d++) {
                        const w2 = SNAKE_ADJ[baseU1 + d];
                        const jPlus1 = pos[w2];
                        if (jPlus1 <= i + 2 || jPlus1 >= SNAKE_CELLS) continue;
                        const j = jPlus1 - 1;
                        const m = j - i;

                        if (!snakeAreNeighbors(cycle[j], u2)) continue;
                        const targetInside = pTarget >= i + 1 && pTarget <= j;
                        const targetAfter = pTarget >= j + 1;
                        if (!targetInside && !targetAfter) continue;

                        const mainLen = SNAKE_CELLS - m;
                        for (let idx = 0; idx < m; idx++) {
                            const x = cycle[i + 1 + idx];
                            const y = cycle[i + 1 + ((idx + 1) % m)];
                            const bx = x * 4;
                            const dx = SNAKE_ADJ_COUNT[x];

                            for (let nd = 0; nd < dx; nd++) {
                                const mw = SNAKE_ADJ[bx + nd];
                                const pmw = pos[mw];
                                if (pmw < pHead || (pmw > i && pmw <= j)) continue;
                                if (targetInside && pmw > i) continue;
                                if (targetAfter && pmw < pTarget) continue;

                                const mq = pmw <= i ? pmw : pmw - m;

                                const mwNext = mq + 1 < mainLen
                                    ? (mq + 1 <= i ? cycle[mq + 1] : cycle[mq + 1 + m])
                                    : cycle[0];
                                if (snakeAreNeighbors(mwNext, y)) {
                                    let newTargetPos = pTarget;
                                    if (targetInside && mq < i) {
                                        const offsetInLoop = (idx - (pTarget - (i + 1)) + m) % m;
                                        newTargetPos = mq + 1 + offsetInLoop;
                                    } else if (targetAfter && mq >= pTarget - m) {
                                        newTargetPos = pTarget - m;
                                    }
                                    const gain = pTarget - newTargetPos;
                                    if (gain > bestGain) {
                                        bestGain = gain;
                                        bestI = i; bestJ = j; bestInsertQ = mq; bestRev = true; bestStart = idx;
                                    }
                                }

                                const mqPrev = mq - 1;
                                if (mqPrev >= pHead) {
                                    const mwPrev = mqPrev <= i ? cycle[mqPrev] : cycle[mqPrev + m];
                                    if (snakeAreNeighbors(mwPrev, y)) {
                                        let newTargetPos = pTarget;
                                        if (targetInside && mqPrev < i) {
                                            const start = (idx + 1) % m;
                                            const offsetInLoop = ((pTarget - (i + 1)) - start + m) % m;
                                            newTargetPos = mqPrev + 1 + offsetInLoop;
                                        } else if (targetAfter && mqPrev >= pTarget - m) {
                                            newTargetPos = pTarget - m;
                                        }
                                        const gain = pTarget - newTargetPos;
                                        if (gain > bestGain) {
                                            bestGain = gain;
                                            bestI = i; bestJ = j; bestInsertQ = mqPrev; bestRev = false; bestStart = (idx + 1) % m;
                                        }
                                    }
                                }
                            }
                        }
                    }
                }

                if (bestI >= 0) {
                    this.applyDouble2x2Splice(bestI, bestJ, bestInsertQ, bestRev, bestStart);
                    this.rewires++;
                } else {
                    break;
                }
            }
        }

        solveCycleDagPath(pHead, targetPos, cleanWeight, rawWeight) {
            const cycle = this.cycleIds;
            const pos = this.order;
            const dpCost = this.dpCost;
            const dpParent = this.dpParent;

            for (let d = pHead + 1; d <= targetPos; d++) {
                dpCost[d] = 1e18;
                dpParent[d] = -1;
            }
            dpCost[pHead] = 0;

            for (let d = pHead; d < targetPos; d++) {
                const baseCost = dpCost[d];
                if (baseCost >= 1e17) continue;

                const u = cycle[d];
                const uNext = cycle[(d + 1) % SNAKE_CELLS];
                const adjBase = u * 4;
                const deg = SNAKE_ADJ_COUNT[u];

                for (let i = 0; i < deg; i++) {
                    const v = SNAKE_ADJ[adjBase + i];
                    const dv = pos[v];
                    if (dv <= d || dv > targetPos) continue;

                    const jump = dv - d - 1;
                    let stepCost = 1.0;
                    if (jump > 0) {
                        const vPrev = cycle[dv - 1];
                        const w = snakeAreNeighbors(uNext, vPrev) ? cleanWeight : rawWeight;
                        stepCost += w * jump;
                    }
                    const cand = baseCost + stepCost;
                    if (cand < dpCost[dv]) {
                        dpCost[dv] = cand;
                        dpParent[dv] = d;
                    }
                }
            }

            if (dpParent[targetPos] < 0) return [];
            const path = [];
            for (let cur = targetPos; cur > pHead; cur = dpParent[cur]) {
                path.push(cycle[cur]);
            }
            return path.reverse();
        }

        /**
         * Evaluate how much un-reclaimable slack remains behind the head after
         * executing `path` to eat the food and reclaiming all clean loops.
         */
        evaluatePostEatSlack(path) {
            const L = this.body.length;
            const newLen = L + 1;
            const steps = path.length;
            const simBody = this.simBody;
            // After walking `path` (and growing on the last step), head is path[steps-1].
            const fromPath = Math.min(steps, newLen);
            for (let i = 0; i < fromPath; i++) {
                simBody[i] = path[steps - 1 - i];
            }
            for (let i = fromPath; i < newLen; i++) {
                simBody[i] = this.id(this.body[i - steps]);
            }
            this.simCycle.set(this.cycleIds);
            this.simOrder.set(this.order);
            const postPHead = this.reclaimSkippedLoopsOn(this.simCycle, this.simOrder, simBody, newLen, false);
            return postPHead - (newLen - 1);
        }

        planRoute() {
            if (!this.food) { this.route = []; return; }
            this.reclaimSkippedLoops();

            const foodId = this.id(this.food);
            let pHead = this.order[this.id(this.body[0])];
            let pFood = this.order[foodId];

            if (pFood < pHead && this.reclaimFoodSubLoop(foodId)) {
                pHead = this.order[this.id(this.body[0])];
                pFood = this.order[foodId];
            }

            const profile = this.getProfile();
            const fillRatio = this.body.length / SNAKE_CELLS;

            if (pFood > pHead) {
                // Evaluate candidate DAG policies both before and after cycle deformation,
                // picking the path minimizing steps + expected future cost from un-reclaimed slack.
                const slackPenalty = profile.k1 * fillRatio + profile.k2 * fillRatio * fillRatio;
                let bestPath = null;
                let bestScore = Infinity;
                let bestCycleSnapshot = null;

                const evaluateCurrentCycle = (curPHead, curPFood) => {
                    for (let p = 0; p < DAG_POLICIES.length; p++) {
                        const pol = DAG_POLICIES[p];
                        const path = this.solveCycleDagPath(curPHead, curPFood, pol.cleanW, pol.rawW);
                        if (!path.length) continue;
                        const slack = this.evaluatePostEatSlack(path);
                        const score = path.length + slackPenalty * slack;
                        if (score < bestScore) {
                            bestScore = score;
                            bestPath = path;
                            bestCycleSnapshot = this.cycleIds.slice();
                        }
                    }
                };

                evaluateCurrentCycle(pHead, pFood);
                if (this.body.length < SNAKE_CELLS - 6) {
                    const manhattan = Math.abs(this.body[0].x - this.food.x) + Math.abs(this.body[0].y - this.food.y);
                    if (!bestPath || bestScore > manhattan + 0.5) {
                        this.pullTargetCloserInCycle(pHead, foodId, profile.deformPasses);
                        pFood = this.order[foodId];
                        evaluateCurrentCycle(pHead, pFood);
                    }
                }
                if (bestCycleSnapshot) {
                    this.cycleIds.set(bestCycleSnapshot);
                    this.rebuildOrder();
                }

                this.route = bestPath || [this.cycleIds[(pHead + 1) % SNAKE_CELLS]];
                const manhattan = Math.abs(this.body[0].x - this.food.x) + Math.abs(this.body[0].y - this.food.y);
                if (this.route.length === manhattan) this.directPaths++;
            } else {
                // Food sits inside a non-reclaimable gap behind the head:
                // advance one cycle step at a time so the tail clears the gap without
                // burning head-to-tail runway, reclaiming loops after each step.
                this.route = [this.cycleIds[(pHead + 1) % SNAKE_CELLS]];
            }
            this.lastPathLength = this.route.length || null;
        }

        chooseMove() {
            if (!this.route.length) this.planRoute();
            if (this.route.length) return this.route.shift();
            const pHead = this.order[this.id(this.body[0])];
            return this.cycleIds[(pHead + 1) % SNAKE_CELLS];
        }

        applyPlan(plan) {
            if (!plan || typeof plan.seed !== 'string' || !Number.isInteger(plan.variant)) {
                throw new Error('Invalid seeded snake plan');
            }
            if (plan.engine === 'cycle-dag-v2') {
                // Run deterministically with the winning variant so cycleIds stays
                // 100% synchronized with body for instant interactive food moves.
                this.plan = null;
                this.variant = plan.variant;
                this.randomOverride = null;
                this.reset(plan.seed);
                this.status = 'ready';
                return;
            }
            if (!Array.isArray(plan.moves) || !plan.moves.length
                || !plan.moves.every(id => Number.isInteger(id) && id >= 0 && id < SNAKE_CELLS)) {
                throw new Error('Invalid seeded snake plan');
            }
            this.plan = { ...plan, moves: plan.moves.slice() };
            this.randomOverride = null;
            this.reset(plan.seed);
        }

        step() {
            if (this.won) return null;
            const nextId = this.plan ? this.plan.moves[this.replayIndex++] : this.chooseMove();
            const next = this.cell(nextId);
            const eating = this.food && next.x === this.food.x && next.y === this.food.y;
            const head = this.body[0];
            if (!Number.isInteger(nextId) || Math.abs(head.x - next.x) + Math.abs(head.y - next.y) !== 1
                || this.body.slice(0, eating ? undefined : -1).some(cell => this.id(cell) === nextId)) {
                throw new Error('Invalid snake replay move');
            }
            this.body.unshift(next);
            if (eating) {
                this.score++;
                this.won = this.body.length === SNAKE_CELLS;
                this.placeFood();
            } else {
                this.body.pop();
            }
            this.headIndex = this.order[nextId];
            this.steps++;
            return nextId;
        }

        update(dt) {
            if (!Number.isFinite(dt) || dt <= 0) return;
            // Do not fast-forward a hidden tab through several minutes of play.
            dt = Math.min(dt, 0.5);
            if (this.won) {
                this.restartIn -= dt;
                if (this.restartIn <= 0) this.reset();
                return;
            }
            this.elapsed += dt;
            while (this.elapsed >= this.interval) {
                this.elapsed -= this.interval;
                this.step();
                if (this.won) break;
            }
        }
    }

    function planSnakeCandidates(seed, { candidates = 12, onProgress = () => {} } = {}) {
        seed = String(seed).slice(0, 80);
        candidates = Math.max(1, Math.min(24, Math.floor(candidates) || 12));
        let best = null;
        const candidateSteps = [];
        for (let variant = 0; variant < candidates; variant++) {
            const trial = new AutoSnake({ seed, variant });
            const moves = [];
            while (!trial.won && trial.steps < 21000) moves.push(trial.step());
            if (!trial.won) throw new Error('Seeded snake candidate did not fill the board');
            candidateSteps.push(trial.steps);
            if (!best || trial.steps < best.steps) {
                best = {
                    engine: 'cycle-dag-v2',
                    seed,
                    variant,
                    moves,
                    steps: trial.steps,
                    rewires: trial.rewires,
                    directPaths: trial.directPaths
                };
            }
            onProgress({ completed: variant + 1, total: candidates, bestSteps: best.steps });
        }
        return {
            ...best,
            candidates,
            candidateSteps,
            strategy: 'Dynamic Hamiltonian deformation, loop-neck reclamation, and slack-aware Cycle-DAG shortest path'
        };
    }

    const SHAPES = [
        [[1, 1, 1, 1]],
        [[1, 1], [1, 1]],
        [[0, 1, 0], [1, 1, 1]],
        [[0, 1, 1], [1, 1, 0]],
        [[1, 1, 0], [0, 1, 1]],
        [[1, 0, 0], [1, 1, 1]],
        [[0, 0, 1], [1, 1, 1]]
    ];

    function rotate(matrix) {
        return matrix[0].map((_, x) => matrix.map(row => row[x]).reverse());
    }

    class AutoTetris {
        constructor({ random = Math.random } = {}) {
            this.random = random;
            this.columns = 10;
            this.rows = 16;
            this.interval = 0.075;
            this.rounds = 0;
            this.reset();
        }

        reset() {
            this.rounds++;
            this.board = Array.from({ length: this.rows }, () => Array(this.columns).fill(0));
            this.lines = 0;
            this.score = 0;
            this.pieces = 0;
            this.userBlocks = 0;
            this.lastClearedRows = [];
            this.elapsed = 0;
            this.bag = [];
            this.spawnPiece();
        }

        nextShape() {
            if (!this.bag.length) {
                this.bag = [0, 1, 2, 3, 4, 5, 6];
                for (let i = this.bag.length - 1; i > 0; i--) {
                    const j = Math.floor(this.random() * (i + 1));
                    [this.bag[i], this.bag[j]] = [this.bag[j], this.bag[i]];
                }
            }
            return this.bag.pop();
        }

        fits(matrix, x, y, board = this.board) {
            return matrix.every((row, dy) => row.every((cell, dx) => {
                if (!cell) return true;
                const bx = x + dx;
                const by = y + dy;
                return bx >= 0 && bx < this.columns && by < this.rows && (by < 0 || !board[by][bx]);
            }));
        }

        isPieceCell(x, y) {
            if (!this.piece) return false;
            const { matrix, x: px, y: py } = this.piece;
            const localY = y - py;
            const localX = x - px;
            return localY >= 0 && localY < matrix.length
                && localX >= 0 && localX < matrix[0].length
                && Boolean(matrix[localY][localX]);
        }

        hasAdjacentBlock(x, y) {
            const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
            for (const [dx, dy] of dirs) {
                const nx = x + dx, ny = y + dy;
                if (nx >= 0 && nx < this.columns && ny >= 0 && ny < this.rows && this.board[ny][nx]) {
                    return true;
                }
            }
            return false;
        }

        canAddBlock(x, y) {
            if (!Number.isInteger(x) || !Number.isInteger(y)) return false;
            if (x < 0 || x >= this.columns || y < 0 || y >= this.rows) return false;
            if (this.board[y][x]) return false;
            if (this.isPieceCell(x, y)) return false;
            return this.hasAdjacentBlock(x, y);
        }

        wouldClearLine(x, y) {
            if (!this.canAddBlock(x, y)) return false;
            const row = this.board[y];
            for (let col = 0; col < this.columns; col++) {
                if (col !== x && !row[col]) return false;
            }
            return true;
        }

        addBlock(x, y) {
            if (!this.canAddBlock(x, y)) return { added: false, cleared: 0, clearedRows: [] };
            this.board[y][x] = 8;
            this.userBlocks++;
            const clearedRows = [];
            for (let r = 0; r < this.rows; r++) {
                if (this.board[r].every(Boolean)) clearedRows.push(r);
            }
            const cleared = this.clearLines();
            // If the current piece has not entered the board yet, re-plan it for the updated terrain.
            if (this.piece && this.piece.y <= 0 && Number.isInteger(this.piece.shapeIndex)) {
                const plan = this.planPiece(SHAPES[this.piece.shapeIndex]);
                if (plan) {
                    this.piece.matrix = plan.matrix;
                    this.piece.x = plan.x;
                    this.piece.y = -plan.matrix.length;
                }
            }
            return { added: true, cleared, clearedRows };
        }

        planPiece(shape) {
            let matrix = shape;
            let best = null;
            const seen = new Set();
            for (let rotation = 0; rotation < 4; rotation++, matrix = rotate(matrix)) {
                const signature = JSON.stringify(matrix);
                if (seen.has(signature)) continue;
                seen.add(signature);
                for (let x = 0; x <= this.columns - matrix[0].length; x++) {
                    let y = -matrix.length;
                    while (this.fits(matrix, x, y + 1)) y++;
                    // A placement that leaves a cell above the board tops out.
                    if (matrix.some((row, dy) => row.some(cell => cell && y + dy < 0))) continue;
                    const board = this.board.map(row => row.slice());
                    matrix.forEach((row, dy) => row.forEach((cell, dx) => {
                        if (cell) board[y + dy][x + dx] = 1;
                    }));
                    const remaining = board.filter(row => row.some(cell => !cell));
                    const cleared = this.rows - remaining.length;
                    while (remaining.length < this.rows) remaining.unshift(Array(this.columns).fill(0));
                    const heights = Array(this.columns).fill(0);
                    let holes = 0;
                    for (let column = 0; column < this.columns; column++) {
                        let filled = false;
                        for (let row = 0; row < this.rows; row++) {
                            if (remaining[row][column]) {
                                if (!filled) heights[column] = this.rows - row;
                                filled = true;
                            } else if (filled) holes++;
                        }
                    }
                    const totalHeight = heights.reduce((sum, height) => sum + height, 0);
                    const bumpiness = heights.slice(1).reduce((sum, height, i) => sum + Math.abs(height - heights[i]), 0);
                    const score = cleared * 7 - holes * 4 - totalHeight * 0.51
                        - bumpiness * 0.36 - Math.max(...heights) * 0.4;
                    if (!best || score > best.score) best = { matrix, x, y, score };
                }
            }
            return best;
        }

        spawnPiece() {
            const shapeIndex = this.nextShape();
            const plan = this.planPiece(SHAPES[shapeIndex]);
            if (!plan) {
                this.reset();
                return;
            }
            this.piece = { shapeIndex, matrix: plan.matrix, x: plan.x, y: -plan.matrix.length, color: shapeIndex + 1 };
        }

        clearLines() {
            const clearedRows = [];
            for (let r = 0; r < this.rows; r++) {
                if (this.board[r].every(Boolean)) clearedRows.push(r);
            }
            this.lastClearedRows = clearedRows;
            const remaining = this.board.filter(row => row.some(cell => !cell));
            const cleared = this.rows - remaining.length;
            while (remaining.length < this.rows) remaining.unshift(Array(this.columns).fill(0));
            this.board = remaining;
            this.lines += cleared;
            this.score += [0, 100, 300, 500, 800][cleared] || cleared * 200;
            return cleared;
        }

        lockPiece() {
            const { matrix, x, y, color } = this.piece;
            if (matrix.some((row, dy) => row.some(cell => cell && y + dy < 0))) {
                this.reset();
                return;
            }
            matrix.forEach((row, dy) => row.forEach((cell, dx) => {
                if (cell) this.board[y + dy][x + dx] = color;
            }));
            this.pieces++;
            this.clearLines();
            this.spawnPiece();
        }

        step() {
            const { matrix, x, y } = this.piece;
            if (this.fits(matrix, x, y + 1)) this.piece.y++;
            else this.lockPiece();
        }

        update(dt) {
            if (!Number.isFinite(dt) || dt <= 0) return;
            this.elapsed += Math.min(dt, 0.5);
            while (this.elapsed >= this.interval) {
                this.elapsed -= this.interval;
                this.step();
            }
        }
    }

    const games = { AutoSnake, AutoTetris, planSnakeCandidates };
    root.CanvasGames = games;
    if (typeof module !== 'undefined' && module.exports) module.exports = games;
})(typeof globalThis !== 'undefined' ? globalThis : window);
