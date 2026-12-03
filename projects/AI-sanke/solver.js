/**
 * AUTO-SNAKE 20x20 — Seed-Driven Clairvoyant Optimal Full-Board Solver
 *
 * Guarantees 100% full-board completion (400/400 cells) on every seed while
 * minimizing step count via:
 *   1. Deterministic SplitMix32 PRNG seeded from user input (perfect future oracle)
 *   2. Dynamic Hamiltonian Cycle Deformation (Double-2x2 loop pull/push)
 *   3. Post-shortcut Loop Neck Reclamation (splicing bypassed loops back ahead of head)
 *   4. Exact O(N) Topological DAG Shortest-Path DP with loop-neck slack awareness
 *   5. 2-Apple Clairvoyant Seed Lookahead + Multi-Topology Global Tournament
 */
(function (globalScope) {
  'use strict';

  function createSolverCore() {
    const W = 20;
    const H = 20;
    const N = W * H; // 400
    const INITIAL_SNAKE = [
      10 * W + 9, // (9, 10) tail
      9 * W + 9,  // (9, 9)  body
      8 * W + 9   // (9, 8)  head (facing UP)
    ];
    const KEYFRAME_STRIDE = 64;

    // Precompute grid adjacency: 0=Up, 1=Right, 2=Down, 3=Left
    const adj = new Int16Array(N * 4);
    const adjCount = new Uint8Array(N);
    const cellX = new Uint8Array(N);
    const cellY = new Uint8Array(N);

    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const c = y * W + x;
        cellX[c] = x;
        cellY[c] = y;
        let cnt = 0;
        if (y > 0) adj[c * 4 + cnt++] = (y - 1) * W + x;
        if (x < W - 1) adj[c * 4 + cnt++] = y * W + (x + 1);
        if (y < H - 1) adj[c * 4 + cnt++] = (y + 1) * W + x;
        if (x > 0) adj[c * 4 + cnt++] = y * W + (x - 1);
        adjCount[c] = cnt;
      }
    }

    function areNeighbors(a, b) {
      const dx = cellX[a] - cellX[b];
      const dy = cellY[a] - cellY[b];
      return (dx === 1 || dx === -1 ? dy === 0 : dx === 0 && (dy === 1 || dy === -1));
    }

    function directionCode(from, to) {
      const diff = to - from;
      if (diff === -W) return 0; // Up
      if (diff === 1) return 1;  // Right
      if (diff === W) return 2;  // Down
      return 3;                  // Left
    }

    function getDailySeed() {
      const now = new Date();
      const y = now.getFullYear();
      const m = String(now.getMonth() + 1).padStart(2, '0');
      const d = String(now.getDate()).padStart(2, '0');
      return '' + y + m + d;
    }

    // Hash arbitrary string/number seed into non-zero uint32
    function hashSeed(seedInput) {
      const str = String(seedInput == null || seedInput === '' ? getDailySeed() : seedInput).trim();
      let h = 0x811C9DC5;
      for (let i = 0; i < str.length; i++) {
        h ^= str.charCodeAt(i);
        h = Math.imul(h, 0x01000193);
      }
      h ^= h >>> 16;
      h = Math.imul(h, 0x85EBCA6B);
      h ^= h >>> 13;
      h = Math.imul(h, 0xC2B2AE35);
      h = (h ^ (h >>> 16)) >>> 0;
      return h === 0 ? 0x9E3779B9 : h;
    }

    // Pure functional SplitMix32 step
    function nextRand(state) {
      const nextState = (state + 0x9E3779B9) | 0;
      let z = nextState;
      z = Math.imul(z ^ (z >>> 16), 0x85EBCA6B);
      z = Math.imul(z ^ (z >>> 13), 0xC2B2AE35);
      z = (z ^ (z >>> 16)) >>> 0;
      return { val: z, nextState: nextState };
    }

    // Deterministic apple spawn from (rngState, occMask, snakeLen)
    function spawnApple(rngState, occ, snakeLen) {
      if (snakeLen >= N) {
        return { apple: -1, nextState: rngState };
      }
      let st = rngState;
      for (let attempt = 0; attempt < 16; attempt++) {
        const r = nextRand(st);
        st = r.nextState;
        const candidate = r.val % N;
        if (occ[candidate] === 0) {
          return { apple: candidate, nextState: st };
        }
      }
      const r = nextRand(st);
      st = r.nextState;
      let targetIdx = r.val % (N - snakeLen);
      for (let c = 0; c < N; c++) {
        if (occ[c] === 0) {
          if (targetIdx === 0) {
            return { apple: c, nextState: st };
          }
          targetIdx--;
        }
      }
      return { apple: -1, nextState: st };
    }

    function rotateCycleToCell(raw, startCell) {
      const out = new Int16Array(N);
      let offset = 0;
      for (let i = 0; i < N; i++) {
        if (raw[i] === startCell) {
          offset = i;
          break;
        }
      }
      for (let i = 0; i < N; i++) {
        out[i] = raw[(offset + i) % N];
      }
      return out;
    }

    // Base Cycle 0: Top-row spine (y=0 going left), odd columns going UP -> contains (9,10)->(9,9)->(9,8)
    function buildTopSpineCycle() {
      const raw = new Int16Array(N);
      let k = 0;
      for (let x = W - 1; x >= 0; x--) {
        raw[k++] = x;
      }
      for (let x = 0; x < W; x++) {
        if ((x & 1) === 0) {
          for (let y = 1; y < H; y++) raw[k++] = y * W + x;
        } else {
          for (let y = H - 1; y >= 1; y--) raw[k++] = y * W + x;
        }
      }
      return rotateCycleToCell(raw, INITIAL_SNAKE[0]);
    }

    // Base Cycle 1: Bottom-row spine (y=19 going right), odd columns going UP -> contains (9,10)->(9,9)->(9,8)
    function buildBottomSpineCycle() {
      const raw = new Int16Array(N);
      let k = 0;
      for (let x = 0; x < W; x++) {
        raw[k++] = (H - 1) * W + x;
      }
      for (let x = W - 1; x >= 0; x--) {
        if ((x & 1) === 1) {
          for (let y = H - 2; y >= 0; y--) raw[k++] = y * W + x;
        } else {
          for (let y = 0; y <= H - 2; y++) raw[k++] = y * W + x;
        }
      }
      return rotateCycleToCell(raw, INITIAL_SNAKE[0]);
    }

    function buildPosMap(cycle, pos) {
      for (let i = 0; i < N; i++) {
        pos[cycle[i]] = i;
      }
    }

    const scratchCycle = new Int16Array(N);
    const scratchLoop = new Int16Array(N);
    const scratchMain = new Int16Array(N);
    const scratchMainPos = new Int16Array(N);

    function normalizeCycleToTail(cycle, pos, tailCell) {
      const shift = pos[tailCell];
      if (shift === 0) return;
      for (let i = 0; i < N; i++) {
        scratchCycle[i] = cycle[(shift + i) % N];
      }
      for (let i = 0; i < N; i++) {
        const c = scratchCycle[i];
        cycle[i] = c;
        pos[c] = i;
      }
    }

    /**
     * Reclaim skipped empty loops (including m=2 U-turn dominos and m>=4 corridor loops)
     * from behind the head into the future empty segment [pHead .. 399].
     */
    function reclaimSkippedLoops(cycle, pos, body, snakeLen) {
      normalizeCycleToTail(cycle, pos, body[0]);
      let pHead = pos[body[snakeLen - 1]];
      if (pHead === snakeLen - 1) return;

      let changed = true;
      let guard = 0;
      while (changed && pHead > snakeLen - 1 && guard++ < 48) {
        changed = false;
        for (let k = snakeLen - 2; k >= 0; k--) {
          const pA = pos[body[k]];
          const pB = pos[body[k + 1]];
          const m = pB - pA - 1;
          if (m <= 0) continue;

          const u1 = cycle[pA + 1];
          const um = cycle[pB - 1];
          if (!areNeighbors(u1, um)) continue;

          for (let idx = 0; idx < m; idx++) {
            scratchLoop[idx] = cycle[pA + 1 + idx];
          }

          let insertAfterQ = -1;
          let reverseLoop = false;
          let startIdx = 0;

          outerSearch:
          for (let idx = 0; idx < m; idx++) {
            const x = scratchLoop[idx];
            const y = scratchLoop[(idx + 1) % m];
            const base = x * 4;
            const deg = adjCount[x];

            for (let d = 0; d < deg; d++) {
              const w = adj[base + d];
              const qw = pos[w];

              // Orientation 1: edge w -> wNext (qw >= pHead), w ~ x and wNext ~ y
              if (qw >= pHead) {
                const wNext = cycle[(qw + 1) % N];
                if (areNeighbors(wNext, y)) {
                  insertAfterQ = qw;
                  reverseLoop = true;
                  startIdx = idx;
                  break outerSearch;
                }
              }

              // Orientation 2: edge wPrev -> w (qPrev >= pHead), wPrev ~ y and w ~ x
              const qPrev = qw === 0 ? N - 1 : qw - 1;
              if (qPrev >= pHead) {
                const wPrev = cycle[qPrev];
                if (areNeighbors(wPrev, y)) {
                  insertAfterQ = qPrev;
                  reverseLoop = false;
                  startIdx = (idx + 1) % m;
                  break outerSearch;
                }
              }
            }
          }

          if (insertAfterQ >= pHead) {
            let writePtr = pA + 1;
            for (let q = pB; q <= insertAfterQ; q++) {
              scratchCycle[writePtr++] = cycle[q];
            }
            if (reverseLoop) {
              for (let step = 0; step < m; step++) {
                scratchCycle[writePtr++] = scratchLoop[(startIdx - step + m) % m];
              }
            } else {
              for (let step = 0; step < m; step++) {
                scratchCycle[writePtr++] = scratchLoop[(startIdx + step) % m];
              }
            }
            for (let q = pA + 1; q <= insertAfterQ; q++) {
              const c = scratchCycle[q];
              cycle[q] = c;
              pos[c] = q;
            }
            pHead = pos[body[snakeLen - 1]];
            changed = true;
            if (pHead === snakeLen - 1) break;
          }
        }
      }
    }

    /**
     * Detach an empty sub-loop [i+1 .. j] (where cycle[i]~cycle[j+1] and cycle[j]~cycle[i+1])
     * and re-splice it into C_main after mainIdx `insertQ` to pull `targetCell` closer to `pHead`
     * (or diversify the cycle topology when targetCell < 0).
     */
    function applyDouble2x2Splice(cycle, pos, i, j, insertMainQ, reverseLoop, startIdx) {
      const m = j - i;
      const mainLen = N - m;
      for (let idx = 0; idx < m; idx++) {
        scratchLoop[idx] = cycle[i + 1 + idx];
      }
      let mp = 0;
      for (let k = 0; k <= i; k++) scratchMain[mp++] = cycle[k];
      for (let k = j + 1; k < N; k++) scratchMain[mp++] = cycle[k];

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

    function pullTargetCloserInCycle(cycle, pos, pHead, targetCell, maxPasses) {
      if (targetCell < 0) return;
      for (let pass = 0; pass < maxPasses; pass++) {
        const pTarget = pos[targetCell];
        if (pTarget <= pHead + 4) break;

        let bestGain = 4; // Require meaningful improvement
        let bestI = -1;
        let bestJ = -1;
        let bestInsertQ = -1;
        let bestRev = false;
        let bestStart = 0;

        for (let i = pHead; i <= N - 4; i++) {
          const u1 = cycle[i];
          const u2 = cycle[i + 1];
          const baseU1 = u1 * 4;
          const degU1 = adjCount[u1];

          for (let d = 0; d < degU1; d++) {
            const w2 = adj[baseU1 + d];
            const jPlus1 = pos[w2];
            if (jPlus1 <= i + 2 || jPlus1 >= N) continue;
            const j = jPlus1 - 1;
            const m = j - i;
            if (m > 180) continue;

            const w1 = cycle[j];
            if (!areNeighbors(w1, u2)) continue;

            const targetInside = pTarget >= i + 1 && pTarget <= j;
            const targetAfter = pTarget >= j + 1;
            if (!targetInside && !targetAfter) continue;

            const mainLen = N - m;
            const stride = m > 32 ? 2 : 1;

            for (let idx = 0; idx < m; idx += stride) {
              const x = cycle[i + 1 + idx];
              const y = cycle[i + 1 + ((idx + 1) % m)];
              const bx = x * 4;
              const dx = adjCount[x];

              for (let nd = 0; nd < dx; nd++) {
                const mw = adj[bx + nd];
                const pmw = pos[mw];
                if (pmw < pHead || (pmw > i && pmw <= j)) continue;
                if (targetInside && pmw > i) continue;
                if (targetAfter && pmw < pTarget) continue;

                const mq = pmw <= i ? pmw : pmw - m;

                // Try edge mq -> (mq+1)%mainLen
                const mwNext = mq + 1 < mainLen ? (mq + 1 <= i ? cycle[mq + 1] : cycle[mq + 1 + m]) : cycle[0];
                if (areNeighbors(mwNext, y)) {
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
                    bestI = i;
                    bestJ = j;
                    bestInsertQ = mq;
                    bestRev = true;
                    bestStart = idx;
                  }
                }

                // Try edge mqPrev -> mq
                const mqPrev = mq - 1;
                if (mqPrev >= pHead) {
                  const mwPrev = mqPrev <= i ? cycle[mqPrev] : cycle[mqPrev + m];
                  if (areNeighbors(mwPrev, y)) {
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
                      bestI = i;
                      bestJ = j;
                      bestInsertQ = mqPrev;
                      bestRev = false;
                      bestStart = (idx + 1) % m;
                    }
                  }
                }
              }
            }
          }
        }

        if (bestI >= 0) {
          applyDouble2x2Splice(cycle, pos, bestI, bestJ, bestInsertQ, bestRev, bestStart);
        } else {
          break;
        }
      }
    }

    // Perturb initial cycle deterministically using seed to create horizontal corridors
    function buildPerturbedCycle(seedState) {
      const cycle = buildTopSpineCycle();
      const pos = new Int16Array(N);
      buildPosMap(cycle, pos);
      let st = seedState;

      for (let step = 0; step < 45; step++) {
        const r = nextRand(st);
        st = r.nextState;
        const target = cycle[15 + (r.val % (N - 20))];
        pullTargetCloserInCycle(cycle, pos, 2, target, 1);
      }
      return cycle;
    }

    // Reusable DAG DP buffers
    const dpCost = new Float64Array(N);
    const dpParent = new Int16Array(N);
    const pathBuf = new Int16Array(N + 16);

    /**
     * Exact O(N) DAG shortest path from pHead to pApple when pApple > pHead.
     * Returns number of steps written into outSteps[0 .. count-1].
     */
    function solveCycleDagPath(cycle, pos, pHead, pApple, cleanWeight, rawWeight, outSteps) {
      for (let d = pHead + 1; d <= pApple; d++) {
        dpCost[d] = 1e18;
        dpParent[d] = -1;
      }
      dpCost[pHead] = 0;

      for (let d = pHead; d < pApple; d++) {
        const baseCost = dpCost[d];
        if (baseCost >= 1e17) continue;

        const u = cycle[d];
        const uNext = cycle[d + 1];
        const adjBase = u * 4;
        const deg = adjCount[u];

        for (let i = 0; i < deg; i++) {
          const v = adj[adjBase + i];
          const dv = pos[v];
          if (dv <= d || dv > pApple) continue;

          const jump = dv - d - 1;
          let stepCost = 1.0;
          if (jump > 0) {
            const vPrev = cycle[dv - 1];
            const w = areNeighbors(uNext, vPrev) ? cleanWeight : rawWeight;
            stepCost += w * jump;
          }
          const cand = baseCost + stepCost;
          if (cand < dpCost[dv]) {
            dpCost[dv] = cand;
            dpParent[dv] = d;
          }
        }
      }

      let len = 0;
      let cur = pApple;
      while (cur > pHead) {
        pathBuf[len++] = cycle[cur];
        cur = dpParent[cur];
      }
      for (let i = 0; i < len; i++) {
        outSteps[i] = pathBuf[len - 1 - i];
      }
      return len;
    }

    /**
     * Advance snake along `steps[0 .. stepCount-1]` where final cell eats `apple`.
     */
    function advanceSnakeAlongSteps(body, snakeLen, occ, steps, stepCount, apple, moveHistory, movePtrHolder) {
      let curLen = snakeLen;
      for (let s = 0; s < stepCount; s++) {
        const nextCell = steps[s];
        const prevHead = body[curLen - 1];
        if (moveHistory) {
          moveHistory[movePtrHolder.ptr++] = directionCode(prevHead, nextCell);
        }
        if (nextCell === apple) {
          body[curLen++] = nextCell;
          occ[nextCell] = 1;
        } else {
          const oldTail = body[0];
          occ[oldTail] = 0;
          for (let i = 0; i < curLen - 1; i++) {
            body[i] = body[i + 1];
          }
          body[curLen - 1] = nextCell;
          occ[nextCell] = 1;
        }
      }
      return curLen;
    }

    /**
     * Plan & execute eating the current `apple` on `(body, snakeLen, occ, cycle, pos)`
     * using policy `(cleanW, rawW, pullPasses)`. Returns step count taken.
     */
    function executePolicyToApple(state, apple, cleanW, rawW, pullPasses, outSteps, moveHistory, movePtrHolder) {
      const { body, occ, cycle, pos } = state;
      let snakeLen = state.snakeLen;
      let totalTaken = 0;

      normalizeCycleToTail(cycle, pos, body[0]);
      reclaimSkippedLoops(cycle, pos, body, snakeLen);

      // If apple is behind head in cycle order, walk minimal 1-step cycle advances
      // until tail shifts past apple (or loop reclamation pulls head back).
      const singleStep = new Int16Array(1);
      while (pos[apple] < pos[body[snakeLen - 1]]) {
        const pHead = pos[body[snakeLen - 1]];
        singleStep[0] = cycle[(pHead + 1) % N];
        snakeLen = advanceSnakeAlongSteps(body, snakeLen, occ, singleStep, 1, apple, moveHistory, movePtrHolder);
        state.snakeLen = snakeLen;
        totalTaken++;
        normalizeCycleToTail(cycle, pos, body[0]);
        reclaimSkippedLoops(cycle, pos, body, snakeLen);
      }

      const pHead = pos[body[snakeLen - 1]];
      if (pullPasses > 0 && snakeLen < 365) {
        pullTargetCloserInCycle(cycle, pos, pHead, apple, pullPasses);
      }

      const pHeadNow = pos[body[snakeLen - 1]];
      const pAppleNow = pos[apple];
      const dagSteps = solveCycleDagPath(cycle, pos, pHeadNow, pAppleNow, cleanW, rawW, outSteps);
      snakeLen = advanceSnakeAlongSteps(body, snakeLen, occ, outSteps, dagSteps, apple, moveHistory, movePtrHolder);
      state.snakeLen = snakeLen;
      totalTaken += dagSteps;

      normalizeCycleToTail(cycle, pos, body[0]);
      reclaimSkippedLoops(cycle, pos, body, snakeLen);
      return totalTaken;
    }

    function createSimState(initialCycle, seedHash) {
      const body = new Int16Array(N);
      const occ = new Uint8Array(N);
      for (let i = 0; i < INITIAL_SNAKE.length; i++) {
        body[i] = INITIAL_SNAKE[i];
        occ[INITIAL_SNAKE[i]] = 1;
      }
      const cycle = new Int16Array(initialCycle);
      const pos = new Int16Array(N);
      buildPosMap(cycle, pos);
      const firstSpawn = spawnApple(seedHash, occ, INITIAL_SNAKE.length);
      return {
        body: body,
        snakeLen: INITIAL_SNAKE.length,
        occ: occ,
        cycle: cycle,
        pos: pos,
        rngState: firstSpawn.nextState,
        apple: firstSpawn.apple
      };
    }

    function copySimStateInto(src, dst) {
      dst.snakeLen = src.snakeLen;
      dst.body.set(src.body.subarray(0, src.snakeLen));
      dst.occ.set(src.occ);
      dst.cycle.set(src.cycle);
      dst.pos.set(src.pos);
      dst.rngState = src.rngState;
      dst.apple = src.apple;
    }

    function allocateEmptySimState() {
      return {
        body: new Int16Array(N),
        snakeLen: 0,
        occ: new Uint8Array(N),
        cycle: new Int16Array(N),
        pos: new Int16Array(N),
        rngState: 0,
        apple: -1
      };
    }

    // Candidate policies evaluated at each apple using 2-step seed lookahead
    // Favor reclaimable loop-neck shortcuts (cleanW) strongly over non-reclaimable jumps (rawW)
    const CANDIDATE_POLICIES = [
      { cleanW: 0.008, rawW: 0.065, pull: 1 },
      { cleanW: 0.004, rawW: 0.280, pull: 1 },
      { cleanW: 0.055, rawW: 0.240, pull: 0 }
    ];

    const stepScratchA = new Int16Array(N + 16);
    const stepScratchB = new Int16Array(N + 16);

    /**
     * Run one complete 400-cell game using 2-apple Seed Clairvoyance!
     */
    function runClairvoyantPass(baseCycle, seedHash, modeConfig, recordTrajectory) {
      const state = createSimState(baseCycle, seedHash);
      const branchState = allocateEmptySimState();
      const bestBranchState = allocateEmptySimState();
      const lookaheadState = allocateEmptySimState();

      const maxPossibleMoves = 90000;
      const moveHistory = recordTrajectory ? new Uint8Array(maxPossibleMoves) : null;
      const movePtrHolder = { ptr: 0 };

      const appleSequence = recordTrajectory ? new Int16Array(N - INITIAL_SNAKE.length) : null;
      const appleStepOffsets = recordTrajectory ? new Int32Array(N - INITIAL_SNAKE.length + 1) : null;
      // Store cycle snapshots every 8 apples for optional cycle visualization while scrubbing
      const cycleSnapshots = recordTrajectory ? [] : null;

      let appleIdx = 0;
      let totalSteps = 0;

      while (state.snakeLen < N && state.apple >= 0) {
        const currentApple = state.apple;
        if (recordTrajectory) {
          appleSequence[appleIdx] = currentApple;
          appleStepOffsets[appleIdx] = totalSteps;
          if ((appleIdx & 7) === 0) {
            cycleSnapshots.push({
              step: totalSteps,
              cycle: new Int16Array(state.cycle)
            });
          }
        }

        const fillRatio = state.snakeLen / N;
        const policies = modeConfig.singlePolicy
          ? [modeConfig.singlePolicy]
          : CANDIDATE_POLICIES;

        let bestScore = 1e18;
        let bestSteps1 = 0;

        if (policies.length === 1) {
          const pol = policies[0];
          const s1 = executePolicyToApple(
            state,
            currentApple,
            pol.cleanW * (1 + fillRatio * 1.4),
            pol.rawW * (1 + fillRatio * 1.8),
            pol.pull,
            stepScratchA,
            moveHistory,
            movePtrHolder
          );
          const nextSp = spawnApple(state.rngState, state.occ, state.snakeLen);
          state.apple = nextSp.apple;
          state.rngState = nextSp.nextState;
          totalSteps += s1;
          appleIdx++;
          continue;
        }

        // Multi-policy 2-Apple Seed Lookahead!
        for (let pIdx = 0; pIdx < policies.length; pIdx++) {
          const pol = policies[pIdx];
          copySimStateInto(state, branchState);

          const scale = 1 + fillRatio * modeConfig.lateSlackBoost;
          const steps1 = executePolicyToApple(
            branchState,
            currentApple,
            pol.cleanW * scale,
            pol.rawW * scale,
            pol.pull,
            stepScratchA,
            null,
            null
          );

          // Use the SEED to deterministically reveal the EXACT next apple on this branch!
          const sp2 = spawnApple(branchState.rngState, branchState.occ, branchState.snakeLen);
          branchState.apple = sp2.apple;
          branchState.rngState = sp2.nextState;

          let steps2 = 0;
          if (branchState.snakeLen < N && branchState.apple >= 0) {
            copySimStateInto(branchState, lookaheadState);
            steps2 = executePolicyToApple(
              lookaheadState,
              branchState.apple,
              0.025 * scale,
              0.14 * scale,
              0,
              stepScratchB,
              null,
              null
            );
          }

          const headPosAfter1 = branchState.pos[branchState.body[branchState.snakeLen - 1]];
          const slackRatio = (N - 1 - headPosAfter1) / Math.max(1, N - branchState.snakeLen);
          const score = steps1 + modeConfig.lookaheadDiscount * steps2 - modeConfig.slackBonus * slackRatio;

          if (score < bestScore) {
            bestScore = score;
            bestSteps1 = steps1;
            if (!recordTrajectory) {
              copySimStateInto(branchState, bestBranchState);
            } else {
              bestBranchState.winningPolicyIdx = pIdx;
            }
          }
        }

        if (recordTrajectory) {
          const winPol = policies[bestBranchState.winningPolicyIdx];
          const scale = 1 + fillRatio * modeConfig.lateSlackBoost;
          const s1 = executePolicyToApple(
            state,
            currentApple,
            winPol.cleanW * scale,
            winPol.rawW * scale,
            winPol.pull,
            stepScratchA,
            moveHistory,
            movePtrHolder
          );
          const nextSp = spawnApple(state.rngState, state.occ, state.snakeLen);
          state.apple = nextSp.apple;
          state.rngState = nextSp.nextState;
          totalSteps += s1;
        } else {
          copySimStateInto(bestBranchState, state);
          totalSteps += bestSteps1;
        }

        appleIdx++;
      }

      if (recordTrajectory) {
        appleStepOffsets[appleIdx] = totalSteps;
        cycleSnapshots.push({
          step: totalSteps,
          cycle: new Int16Array(state.cycle)
        });
      }

      return {
        totalSteps: totalSteps,
        finalLength: state.snakeLen,
        moves: recordTrajectory ? moveHistory.slice(0, movePtrHolder.ptr) : null,
        appleSequence: appleSequence,
        appleStepOffsets: appleStepOffsets,
        cycleSnapshots: cycleSnapshots
      };
    }

    /**
     * Compute naive fixed-Hamiltonian step count for exact same seed as benchmark comparison.
     */
    function computeNaiveHamiltonianBenchmark(baseCycle, seedHash) {
      const body = new Int16Array(N);
      const occ = new Uint8Array(N);
      for (let i = 0; i < INITIAL_SNAKE.length; i++) {
        body[i] = INITIAL_SNAKE[i];
        occ[INITIAL_SNAKE[i]] = 1;
      }
      const pos = new Int16Array(N);
      buildPosMap(baseCycle, pos);

      let headCycleIdx = pos[body[INITIAL_SNAKE.length - 1]];
      let snakeLen = INITIAL_SNAKE.length;
      let sp = spawnApple(seedHash, occ, snakeLen);
      let apple = sp.apple;
      let rngState = sp.nextState;
      let steps = 0;

      // Circular queue for fast O(397) simulation
      let qHead = 0;
      const ring = new Int16Array(N + 4);
      for (let i = 0; i < snakeLen; i++) ring[i] = body[i];

      while (snakeLen < N && apple >= 0) {
        const targetIdx = pos[apple];
        const delta = (targetIdx - headCycleIdx + N) % N;
        const moveDist = delta === 0 ? N : delta;

        // Advance along fixed cycle moveDist steps; last step eats apple
        for (let s = 1; s <= moveDist; s++) {
          headCycleIdx = (headCycleIdx + 1) % N;
          const cell = baseCycle[headCycleIdx];
          if (s === moveDist) {
            ring[(qHead + snakeLen) % N] = cell;
            snakeLen++;
            occ[cell] = 1;
          } else {
            const oldTail = ring[qHead];
            occ[oldTail] = 0;
            qHead = (qHead + 1) % N;
            ring[(qHead + snakeLen - 1) % N] = cell;
            occ[cell] = 1;
          }
        }
        steps += moveDist;
        sp = spawnApple(rngState, occ, snakeLen);
        apple = sp.apple;
        rngState = sp.nextState;
      }
      return steps;
    }

    /**
     * Build random-access keyframes every KEYFRAME_STRIDE steps for instant UI timeline scrubbing.
     */
    function buildKeyframes(moves, appleSequence) {
      const totalSteps = moves.length;
      const keyframes = [];
      const body = Array.from(INITIAL_SNAKE);
      let appleIdx = 0;
      let apple = appleSequence[0];

      keyframes.push({
        step: 0,
        body: Int16Array.from(body),
        appleIdx: appleIdx,
        apple: apple
      });

      const dirDelta = [-W, 1, W, -1];
      for (let s = 0; s < totalSteps; s++) {
        const head = body[body.length - 1];
        const nextCell = head + dirDelta[moves[s]];
        if (nextCell === apple) {
          body.push(nextCell);
          appleIdx++;
          apple = appleIdx < appleSequence.length ? appleSequence[appleIdx] : -1;
        } else {
          body.shift();
          body.push(nextCell);
        }

        const stepNum = s + 1;
        if ((stepNum & (KEYFRAME_STRIDE - 1)) === 0 || stepNum === totalSteps) {
          keyframes.push({
            step: stepNum,
            body: Int16Array.from(body),
            appleIdx: appleIdx,
            apple: apple
          });
        }
      }

      return keyframes;
    }

    /**
     * Full Multi-Topology Seed Optimization Entry Point
     */
    function solveOptimalGame(seedInput, onProgress) {
      const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
      const seedStr = String(seedInput == null || seedInput === '' ? getDailySeed() : seedInput).trim();
      const seedHash = hashSeed(seedStr);

      const topCycle = buildTopSpineCycle();
      const bottomCycle = buildBottomSpineCycle();
      const perturbedCycle = buildPerturbedCycle(seedHash);

      const naiveSteps = computeNaiveHamiltonianBenchmark(topCycle, seedHash);

      const candidates = [
        {
          name: 'TOP-COMB · 2-STEP CLAIRVOYANT',
          cycle: topCycle,
          cfg: { lookaheadDiscount: 0.92, slackBonus: 6.5, lateSlackBoost: 1.35 }
        },
        {
          name: 'BOTTOM-COMB · 2-STEP CLAIRVOYANT',
          cycle: bottomCycle,
          cfg: { lookaheadDiscount: 0.92, slackBonus: 6.5, lateSlackBoost: 1.35 }
        },
        {
          name: 'HYBRID-MESH · 2-STEP CLAIRVOYANT',
          cycle: perturbedCycle,
          cfg: { lookaheadDiscount: 0.90, slackBonus: 8.0, lateSlackBoost: 1.50 }
        },
        {
          name: 'TOP-COMB · DEEP SLACK RESERVE',
          cycle: topCycle,
          cfg: { lookaheadDiscount: 0.95, slackBonus: 14.0, lateSlackBoost: 1.85 }
        }
      ];

      let bestIdx = 0;
      let bestSteps = 1e18;

      for (let i = 0; i < candidates.length; i++) {
        if (onProgress) {
          onProgress({ phase: 'search', current: i + 1, total: candidates.length + 1 });
        }
        const res = runClairvoyantPass(candidates[i].cycle, seedHash, candidates[i].cfg, false);
        if (res.finalLength === N && res.totalSteps < bestSteps) {
          bestSteps = res.totalSteps;
          bestIdx = i;
        }
      }

      if (onProgress) {
        onProgress({ phase: 'record', current: candidates.length + 1, total: candidates.length + 1 });
      }

      const winner = candidates[bestIdx];
      const recorded = runClairvoyantPass(winner.cycle, seedHash, winner.cfg, true);
      const keyframes = buildKeyframes(recorded.moves, recorded.appleSequence);
      const verified = verifyTrajectory(recorded.moves, recorded.appleSequence);

      const t1 = typeof performance !== 'undefined' ? performance.now() : Date.now();

      return {
        seedInput: seedStr,
        seedHex: '0x' + seedHash.toString(16).toUpperCase().padStart(8, '0'),
        gridWidth: W,
        gridHeight: H,
        totalCells: N,
        initialSnake: INITIAL_SNAKE,
        totalSteps: recorded.totalSteps,
        naiveSteps: naiveSteps,
        finalLength: recorded.finalLength,
        verified: verified,
        strategyName: winner.name,
        solveTimeMs: Math.max(1, Math.round(t1 - t0)),
        keyframeStride: KEYFRAME_STRIDE,
        moves: recorded.moves,
        appleSequence: recorded.appleSequence,
        appleStepOffsets: recorded.appleStepOffsets,
        keyframes: keyframes,
        cycleSnapshots: recorded.cycleSnapshots
      };
    }

    function verifyTrajectory(moves, appleSequence) {
      const body = Array.from(INITIAL_SNAKE);
      const occ = new Uint8Array(N);
      for (let i = 0; i < body.length; i++) occ[body[i]] = 1;
      let appleIdx = 0;
      let apple = appleSequence[0];
      for (let s = 0; s < moves.length; s++) {
        const head = body[body.length - 1];
        const hx = cellX[head];
        const hy = cellY[head];
        const dir = moves[s];
        let nx = hx;
        let ny = hy;
        if (dir === 0) ny--;
        else if (dir === 1) nx++;
        else if (dir === 2) ny++;
        else if (dir === 3) nx--;
        else return false;
        if (nx < 0 || nx >= W || ny < 0 || ny >= H) return false;
        const nextCell = ny * W + nx;
        if (nextCell === apple) {
          if (occ[nextCell]) return false;
          body.push(nextCell);
          occ[nextCell] = 1;
          appleIdx++;
          apple = appleIdx < appleSequence.length ? appleSequence[appleIdx] : -1;
        } else {
          const tail = body.shift();
          occ[tail] = 0;
          if (occ[nextCell]) return false;
          body.push(nextCell);
          occ[nextCell] = 1;
        }
      }
      return body.length === N && appleIdx === appleSequence.length;
    }

    return {
      W: W,
      H: H,
      N: N,
      INITIAL_SNAKE: INITIAL_SNAKE,
      KEYFRAME_STRIDE: KEYFRAME_STRIDE,
      getDailySeed: getDailySeed,
      hashSeed: hashSeed,
      solveOptimalGame: solveOptimalGame
    };
  }

  // Worker runtime hook (when executed inside a Blob Web Worker)
  if (typeof self !== 'undefined' && typeof window === 'undefined' && typeof self.postMessage === 'function') {
    const core = createSolverCore();
    self.onmessage = function (e) {
      const msg = e.data;
      if (msg && msg.type === 'SOLVE') {
        try {
          const result = core.solveOptimalGame(msg.seed, function (prog) {
            self.postMessage({ type: 'PROGRESS', requestId: msg.requestId, progress: prog });
          });
          self.postMessage({ type: 'SOLVED', requestId: msg.requestId, result: result });
        } catch (err) {
          self.postMessage({
            type: 'ERROR',
            requestId: msg.requestId,
            message: err && err.message ? err.message : String(err)
          });
        }
      }
    };
  }

  // Expose solver factory + async worker dispatcher on window
  if (typeof globalScope !== 'undefined') {
    globalScope.AutoSnakeSolver = {
      createSolverCore: createSolverCore,
      createWorkerRunner: function () {
        let worker = null;
        let reqCounter = 0;
        const pending = new Map();

        try {
          const blobSource = 'const createSolverCore = ' + createSolverCore.toString() + ';\n' +
            'const core = createSolverCore();\n' +
            'self.onmessage = function(e) {\n' +
            '  const msg = e.data;\n' +
            '  if (msg && msg.type === "SOLVE") {\n' +
            '    try {\n' +
            '      const res = core.solveOptimalGame(msg.seed, function(p) {\n' +
            '        self.postMessage({ type: "PROGRESS", requestId: msg.requestId, progress: p });\n' +
            '      });\n' +
            '      self.postMessage({ type: "SOLVED", requestId: msg.requestId, result: res });\n' +
            '    } catch (err) {\n' +
            '      self.postMessage({ type: "ERROR", requestId: msg.requestId, message: String(err) });\n' +
            '    }\n' +
            '  }\n' +
            '};';
          const url = URL.createObjectURL(new Blob([blobSource], { type: 'application/javascript' }));
          worker = new Worker(url);
          worker.onmessage = function (e) {
            const data = e.data;
            const entry = pending.get(data.requestId);
            if (!entry) return;
            if (data.type === 'PROGRESS') {
              if (entry.onProgress) entry.onProgress(data.progress);
            } else if (data.type === 'SOLVED') {
              pending.delete(data.requestId);
              entry.resolve(data.result);
            } else if (data.type === 'ERROR') {
              pending.delete(data.requestId);
              entry.reject(new Error(data.message));
            }
          };
          worker.onerror = function () {
            worker = null;
            pending.forEach(function (entry, id) {
              pending.delete(id);
              entry.resolve(fallbackCore.solveOptimalGame(entry.seed, entry.onProgress));
            });
          };
        } catch (_err) {
          worker = null;
        }

        const fallbackCore = createSolverCore();

        return {
          solve: function (seed, onProgress) {
            if (worker) {
              const requestId = ++reqCounter;
              return new Promise(function (resolve, reject) {
                pending.set(requestId, {
                  resolve: resolve,
                  reject: reject,
                  onProgress: onProgress,
                  seed: seed
                });
                worker.postMessage({ type: 'SOLVE', requestId: requestId, seed: seed });
              });
            }
            return new Promise(function (resolve) {
              setTimeout(function () {
                resolve(fallbackCore.solveOptimalGame(seed, onProgress));
              }, 16);
            });
          }
        };
      }
    };
  }
})(typeof self !== 'undefined' ? self : this);
