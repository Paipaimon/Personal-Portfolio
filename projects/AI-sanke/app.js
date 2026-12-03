/**
 * AUTO-SNAKE 20×20 — Interactive Monochrome Renderer, Daily Seed & Persistent Settings
 */
(function () {
  'use strict';

  const W = 20;
  const H = 20;
  const N = W * H;
  const DIR_DX = [0, 1, 0, -1];
  const DIR_DY = [-1, 0, 1, 0];

  const STORAGE_KEY = 'auto_snake_20x20_prefs_v1';

  const SPEED_OPTIONS = [
    { label: '1×', mult: 1, stepsPerSec: 10 },
    { label: '2×', mult: 2, stepsPerSec: 20 },
    { label: '5×', mult: 5, stepsPerSec: 50 },
    { label: '10×', mult: 10, stepsPerSec: 110 },
    { label: '25×', mult: 25, stepsPerSec: 280 },
    { label: '50×', mult: 50, stepsPerSec: 600 },
    { label: '100×', mult: 100, stepsPerSec: 1400 },
    { label: 'MAX', mult: 'MAX', stepsPerSec: 9600 }
  ];

  const DEFAULT_PREFS = {
    themeMode: 'system', // 'system' | 'light' | 'dark' (default base = 'light' 白底黑蛇)
    speedIndex: 2,       // Default 5×
    layers: {
      path: true,
      nextApple: true,
      cycle: false,
      grid: true
    },
    lastCustomSeed: '',
    lastVisitDate: ''
  };

  function getDailySeed() {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return '' + y + m + d;
  }

  function loadPreferences() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return cloneDefaultPrefs();
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return cloneDefaultPrefs();

      const themeMode =
        parsed.themeMode === 'light' || parsed.themeMode === 'dark' || parsed.themeMode === 'system'
          ? parsed.themeMode
          : DEFAULT_PREFS.themeMode;

      const speedIdx =
        typeof parsed.speedIndex === 'number' &&
        parsed.speedIndex >= 0 &&
        parsed.speedIndex < SPEED_OPTIONS.length
          ? parsed.speedIndex | 0
          : DEFAULT_PREFS.speedIndex;

      const srcLayers = parsed.layers && typeof parsed.layers === 'object' ? parsed.layers : {};
      return {
        themeMode: themeMode,
        speedIndex: speedIdx,
        layers: {
          path: typeof srcLayers.path === 'boolean' ? srcLayers.path : DEFAULT_PREFS.layers.path,
          nextApple:
            typeof srcLayers.nextApple === 'boolean' ? srcLayers.nextApple : DEFAULT_PREFS.layers.nextApple,
          cycle: typeof srcLayers.cycle === 'boolean' ? srcLayers.cycle : DEFAULT_PREFS.layers.cycle,
          grid: typeof srcLayers.grid === 'boolean' ? srcLayers.grid : DEFAULT_PREFS.layers.grid
        },
        lastCustomSeed: typeof parsed.lastCustomSeed === 'string' ? parsed.lastCustomSeed : '',
        lastVisitDate: typeof parsed.lastVisitDate === 'string' ? parsed.lastVisitDate : ''
      };
    } catch (_e) {
      return cloneDefaultPrefs();
    }
  }

  function cloneDefaultPrefs() {
    return {
      themeMode: DEFAULT_PREFS.themeMode,
      speedIndex: DEFAULT_PREFS.speedIndex,
      layers: {
        path: DEFAULT_PREFS.layers.path,
        nextApple: DEFAULT_PREFS.layers.nextApple,
        cycle: DEFAULT_PREFS.layers.cycle,
        grid: DEFAULT_PREFS.layers.grid
      },
      lastCustomSeed: '',
      lastVisitDate: ''
    };
  }

  function getSystemEffectiveTheme() {
    try {
      if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
        return 'dark';
      }
    } catch (_e) {}
    return 'light'; // 默认白底黑蛇主题
  }

  function resolveEffectiveTheme(themeMode) {
    if (themeMode === 'light' || themeMode === 'dark') return themeMode;
    return getSystemEffectiveTheme();
  }

  // DOM References
  const canvas = document.getElementById('boardCanvas');
  const ctx = canvas.getContext('2d');

  const statusPill = document.getElementById('statusPill');
  const statusText = document.getElementById('statusText');
  const hudSeed = document.getElementById('hudSeed');
  const hudDailyBadge = document.getElementById('hudDailyBadge');
  const hudStep = document.getElementById('hudStep');

  const computeOverlay = document.getElementById('computeOverlay');
  const computeMsg = document.getElementById('computeMsg');
  const completeOverlay = document.getElementById('completeOverlay');
  const completeSummary = document.getElementById('completeSummary');
  const btnInspectBoard = document.getElementById('btnInspectBoard');
  const btnReplayOverlay = document.getElementById('btnReplayOverlay');
  const btnNextSeedOverlay = document.getElementById('btnNextSeedOverlay');

  const timelineSlider = document.getElementById('timelineSlider');
  const timelineLabel = document.getElementById('timelineLabel');

  const btnRestart = document.getElementById('btnRestart');
  const btnStepBack = document.getElementById('btnStepBack');
  const btnPlayPause = document.getElementById('btnPlayPause');
  const btnStepFwd = document.getElementById('btnStepFwd');
  const btnJumpEnd = document.getElementById('btnJumpEnd');
  const speedStrip = document.getElementById('speedStrip');

  const seedInput = document.getElementById('seedInput');
  const btnSolveSeed = document.getElementById('btnSolveSeed');
  const btnRandomSeed = document.getElementById('btnRandomSeed');
  const chipDailySeed = document.getElementById('chipDailySeed');
  const chipLastSeed = document.getElementById('chipLastSeed');
  const presetChips = document.querySelectorAll('[data-preset-seed]');

  const strategyText = document.getElementById('strategyText');
  const solveTimeText = document.getElementById('solveTimeText');

  const fillCountText = document.getElementById('fillCountText');
  const fillPctText = document.getElementById('fillPctText');
  const fillProgressBar = document.getElementById('fillProgressBar');

  const statTotalSteps = document.getElementById('statTotalSteps');
  const statCurrentStep = document.getElementById('statCurrentStep');
  const statSavedPct = document.getElementById('statSavedPct');
  const statNaiveSteps = document.getElementById('statNaiveSteps');
  const statAvgSteps = document.getElementById('statAvgSteps');
  const statSeedHex = document.getElementById('statSeedHex');

  const btnTogglePath = document.getElementById('btnTogglePath');
  const btnToggleNext = document.getElementById('btnToggleNext');
  const btnToggleCycle = document.getElementById('btnToggleCycle');
  const btnToggleGrid = document.getElementById('btnToggleGrid');

  const btnThemeSystem = document.getElementById('btnThemeSystem');
  const btnThemeLight = document.getElementById('btnThemeLight');
  const btnThemeDark = document.getElementById('btnThemeDark');

  const memoryStatusText = document.getElementById('memoryStatusText');
  const btnResetPrefs = document.getElementById('btnResetPrefs');

  // Initialize State from Persistent Preferences
  const savedPrefs = loadPreferences();
  const solverRunner = window.AutoSnakeSolver.createWorkerRunner();

  const appState = {
    themeMode: savedPrefs.themeMode,
    theme: resolveEffectiveTheme(savedPrefs.themeMode),
    layers: {
      path: savedPrefs.layers.path,
      nextApple: savedPrefs.layers.nextApple,
      cycle: savedPrefs.layers.cycle,
      grid: savedPrefs.layers.grid
    },
    speedIndex: savedPrefs.speedIndex,
    lastCustomSeed: savedPrefs.lastCustomSeed,
    lastVisitDate: savedPrefs.lastVisitDate,
    isPlaying: true,
    isSolving: false,
    solution: null,

    // Live board playback state
    step: 0,
    subStep: 0,
    body: [],
    appleIdx: 0,
    apple: -1,
    dismissedCompleteModal: false
  };

  let lastFrameTime = performance.now();
  let solveSequenceId = 0;
  let memoryStatusTimer = null;

  function savePreferences(showFeedback) {
    try {
      const payload = {
        themeMode: appState.themeMode,
        speedIndex: appState.speedIndex,
        layers: {
          path: appState.layers.path,
          nextApple: appState.layers.nextApple,
          cycle: appState.layers.cycle,
          grid: appState.layers.grid
        },
        lastCustomSeed: appState.lastCustomSeed,
        lastVisitDate: getDailySeed()
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
      if (showFeedback && memoryStatusText) {
        memoryStatusText.textContent = '✓ 设置已记忆';
        if (memoryStatusTimer) clearTimeout(memoryStatusTimer);
        memoryStatusTimer = setTimeout(function () {
          memoryStatusText.textContent = '记忆已同步';
        }, 1600);
      }
    } catch (_e) {
      if (memoryStatusText) memoryStatusText.textContent = '记忆受限';
    }
  }

  // Theme Management (System / Light / Dark)
  function applyThemeUI() {
    appState.theme = resolveEffectiveTheme(appState.themeMode);
    document.documentElement.setAttribute('data-theme', appState.theme);
    btnThemeSystem.classList.toggle('active', appState.themeMode === 'system');
    btnThemeLight.classList.toggle('active', appState.themeMode === 'light');
    btnThemeDark.classList.toggle('active', appState.themeMode === 'dark');
  }

  function setThemeMode(mode, persist) {
    if (mode !== 'system' && mode !== 'light' && mode !== 'dark') return;
    appState.themeMode = mode;
    applyThemeUI();
    if (persist !== false) {
      savePreferences(true);
    }
  }

  // Listen to live OS theme switches when in 'system' mode
  if (window.matchMedia) {
    try {
      const mql = window.matchMedia('(prefers-color-scheme: dark)');
      const onSystemChange = function () {
        if (appState.themeMode === 'system') {
          applyThemeUI();
        }
      };
      if (typeof mql.addEventListener === 'function') {
        mql.addEventListener('change', onSystemChange);
      } else if (typeof mql.addListener === 'function') {
        mql.addListener(onSystemChange);
      }
    } catch (_e) {}
  }

  // Build Speed Multiplier Buttons
  const speedButtons = SPEED_OPTIONS.map(function (opt, idx) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.textContent = opt.label;
    if (idx === appState.speedIndex) btn.classList.add('active');
    btn.addEventListener('click', function () {
      setSpeedIndex(idx, true);
    });
    speedStrip.appendChild(btn);
    return btn;
  });

  function setSpeedIndex(idx, persist) {
    const clamped = Math.max(0, Math.min(SPEED_OPTIONS.length - 1, idx));
    appState.speedIndex = clamped;
    appState.subStep = 0;
    speedButtons.forEach(function (b, i) {
      b.classList.toggle('active', i === clamped);
    });
    syncPlayPauseUI();
    if (persist) {
      savePreferences(true);
    }
  }

  // Sync Layer Toggle Buttons to State
  function syncLayerButtonsUI() {
    const map = [
      [btnTogglePath, 'path'],
      [btnToggleNext, 'nextApple'],
      [btnToggleCycle, 'cycle'],
      [btnToggleGrid, 'grid']
    ];
    map.forEach(function (pair) {
      const btn = pair[0];
      const key = pair[1];
      const on = !!appState.layers[key];
      btn.classList.toggle('active', on);
      const ind = btn.querySelector('.toggle-indicator');
      if (ind) ind.textContent = on ? 'ON' : 'OFF';
    });
  }

  // Sync Daily & Last Custom Seed Chips
  function syncSeedChipsUI(currentSeed) {
    const today = getDailySeed();
    if (chipDailySeed) {
      chipDailySeed.setAttribute('data-preset-seed', today);
      chipDailySeed.textContent = '今日 #' + today;
      chipDailySeed.classList.toggle('active', currentSeed === today);
    }
    if (chipLastSeed) {
      const custom = appState.lastCustomSeed;
      if (custom && custom !== today) {
        chipLastSeed.setAttribute('data-preset-seed', custom);
        chipLastSeed.textContent = '上次 #' + custom;
        chipLastSeed.classList.remove('hidden');
        chipLastSeed.classList.toggle('active', currentSeed === custom);
      } else {
        chipLastSeed.classList.add('hidden');
        chipLastSeed.classList.remove('active');
      }
    }
    if (hudDailyBadge) {
      hudDailyBadge.classList.toggle('hidden', currentSeed !== today);
    }
  }

  // Seek to exact step [0 .. totalSteps] in O(keyframeStride) ≈ O(64)
  function seekToStep(targetStep) {
    const sol = appState.solution;
    if (!sol) return;

    const clamped = Math.max(0, Math.min(sol.totalSteps, targetStep | 0));
    const kfIdx = Math.min(
      sol.keyframes.length - 1,
      Math.floor(clamped / sol.keyframeStride)
    );
    let kf = sol.keyframes[kfIdx];
    while (kf.step > clamped && kfIdx > 0) {
      kf = sol.keyframes[kfIdx - 1];
      break;
    }

    const body = Array.from(kf.body);
    let appleIdx = kf.appleIdx;
    let apple = kf.apple;
    const moves = sol.moves;
    const apples = sol.appleSequence;

    for (let s = kf.step; s < clamped; s++) {
      const head = body[body.length - 1];
      const dir = moves[s];
      const nextCell = head + DIR_DY[dir] * W + DIR_DX[dir];
      if (nextCell === apple) {
        body.push(nextCell);
        appleIdx++;
        apple = appleIdx < apples.length ? apples[appleIdx] : -1;
      } else {
        body.shift();
        body.push(nextCell);
      }
    }

    appState.step = clamped;
    appState.subStep = 0;
    appState.body = body;
    appState.appleIdx = appleIdx;
    appState.apple = apple;
    if (clamped < sol.totalSteps) {
      appState.dismissedCompleteModal = false;
    }
    syncTelemetryUI();
  }

  // Advance 1 discrete move forward in O(1)
  function advanceOneStep() {
    const sol = appState.solution;
    if (!sol || appState.step >= sol.totalSteps) return false;

    const dir = sol.moves[appState.step];
    const body = appState.body;
    const head = body[body.length - 1];
    const nextCell = head + DIR_DY[dir] * W + DIR_DX[dir];

    if (nextCell === appState.apple) {
      body.push(nextCell);
      appState.appleIdx++;
      appState.apple = appState.appleIdx < sol.appleSequence.length
        ? sol.appleSequence[appState.appleIdx]
        : -1;
    } else {
      body.shift();
      body.push(nextCell);
    }

    appState.step++;
    if (appState.step >= sol.totalSteps) {
      appState.isPlaying = false;
      appState.subStep = 0;
    }
    return true;
  }

  function formatInt(n) {
    return Number(n).toLocaleString('en-US');
  }

  function syncPlayPauseUI() {
    const sol = appState.solution;
    const finished = sol && appState.step >= sol.totalSteps;

    if (appState.isSolving) {
      statusPill.classList.add('is-running');
      statusText.textContent = '推演计算中';
      btnPlayPause.textContent = '计算中';
      return;
    }

    if (finished) {
      statusPill.classList.remove('is-running');
      statusText.textContent = '400/400 已吃满全屏';
      btnPlayPause.textContent = '↻ 重播';
      if (!appState.dismissedCompleteModal) {
        completeSummary.textContent =
          '种子 #' + sol.seedInput + ' · 共 ' + formatInt(sol.totalSteps) +
          ' 步吃满 20×20 全屏（较传统哈密顿减少 ' +
          ((1 - sol.totalSteps / sol.naiveSteps) * 100).toFixed(1) + '%）';
        completeOverlay.classList.remove('hidden');
      } else {
        completeOverlay.classList.add('hidden');
      }
      return;
    }

    completeOverlay.classList.add('hidden');
    if (appState.isPlaying) {
      statusPill.classList.add('is-running');
      statusText.textContent = '自动寻路运行中 · ' + SPEED_OPTIONS[appState.speedIndex].label;
      btnPlayPause.textContent = '⏸ 暂停';
    } else {
      statusPill.classList.remove('is-running');
      statusText.textContent = '已暂停';
      btnPlayPause.textContent = '▶ 播放';
    }
  }

  function syncTelemetryUI() {
    const sol = appState.solution;
    if (!sol) return;

    const len = appState.body.length;
    const pct = ((len / N) * 100).toFixed(1);

    hudSeed.textContent = sol.seedInput;
    syncSeedChipsUI(sol.seedInput);
    hudStep.textContent = formatInt(appState.step) + ' / ' + formatInt(sol.totalSteps);

    timelineSlider.max = String(sol.totalSteps);
    timelineSlider.value = String(appState.step);
    timelineLabel.textContent = formatInt(appState.step) + ' 步';

    fillCountText.textContent = String(len).padStart(3, '0') + ' / 400';
    fillPctText.textContent = pct + '%';
    fillProgressBar.style.width = (len / N) * 100 + '%';

    statCurrentStep.textContent = '当前第 ' + formatInt(appState.step) + ' 步';
    syncPlayPauseUI();
  }

  function applyStaticSolutionStats(sol) {
    const savedPct = ((1 - sol.totalSteps / sol.naiveSteps) * 100).toFixed(1);
    const avgPerApple = (sol.totalSteps / (N - sol.initialSnake.length)).toFixed(2);

    strategyText.textContent = (sol.verified ? '✓ 满屏验证 · ' : '') + sol.strategyName;
    solveTimeText.textContent = sol.solveTimeMs + ' ms';

    statTotalSteps.textContent = formatInt(sol.totalSteps);
    statSavedPct.textContent = '-' + savedPct + '%';
    statNaiveSteps.textContent = '基准哈密顿 ' + formatInt(sol.naiveSteps) + ' 步';
    statAvgSteps.textContent = avgPerApple + ' 步/果';
    statSeedHex.textContent = 'HASH ' + sol.seedHex;
  }

  async function loadAndSolveSeed(seedValue, autoStart, isManualCustom) {
    const today = getDailySeed();
    const cleanSeed = String(seedValue == null || seedValue === '' ? today : seedValue).trim();
    seedInput.value = cleanSeed;

    if (isManualCustom && cleanSeed !== today) {
      appState.lastCustomSeed = cleanSeed;
      savePreferences(true);
    } else {
      savePreferences(false);
    }
    syncSeedChipsUI(cleanSeed);

    const reqId = ++solveSequenceId;
    appState.isSolving = true;
    appState.isPlaying = false;
    appState.dismissedCompleteModal = false;
    completeOverlay.classList.add('hidden');
    computeOverlay.classList.remove('hidden');
    computeMsg.textContent = '正在基于种子 #' + cleanSeed + ' 推演全局最优满屏路径...';
    syncPlayPauseUI();

    try {
      const result = await solverRunner.solve(cleanSeed, function (prog) {
        if (reqId !== solveSequenceId) return;
        if (prog.phase === 'search') {
          computeMsg.textContent =
            '多拓扑前瞻搜索 (' + prog.current + '/' + prog.total + ') · 种子 #' + cleanSeed;
        } else {
          computeMsg.textContent = '正在生成 400/400 满屏关键帧轨迹...';
        }
      });

      if (reqId !== solveSequenceId) return;

      appState.solution = result;
      appState.isSolving = false;
      computeOverlay.classList.add('hidden');

      applyStaticSolutionStats(result);
      seekToStep(0);
      appState.isPlaying = autoStart !== false;
      syncPlayPauseUI();
    } catch (err) {
      if (reqId !== solveSequenceId) return;
      appState.isSolving = false;
      computeMsg.textContent = '推演异常: ' + (err && err.message ? err.message : String(err));
    }
  }

  function generateRandomSeedString() {
    const arr = new Uint32Array(1);
    if (window.crypto && window.crypto.getRandomValues) {
      window.crypto.getRandomValues(arr);
    } else {
      arr[0] = (Math.random() * 0xffffffff) >>> 0;
    }
    return String(100000 + (arr[0] % 900000));
  }

  // High-DPI Canvas Resize
  let logicalSize = 520;
  function resizeCanvas() {
    const rect = canvas.parentElement.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    logicalSize = Math.max(240, Math.floor(rect.width));
    const targetPx = Math.round(logicalSize * dpr);
    if (canvas.width !== targetPx || canvas.height !== targetPx) {
      canvas.width = targetPx;
      canvas.height = targetPx;
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  window.addEventListener('resize', resizeCanvas);

  // Locate active cycle snapshot for optional cycle overlay
  function getCycleAtStep(sol, step) {
    const snaps = sol.cycleSnapshots;
    if (!snaps || snaps.length === 0) return null;
    let lo = 0;
    let hi = snaps.length - 1;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (snaps[mid].step <= step) lo = mid;
      else hi = mid - 1;
    }
    return snaps[lo].cycle;
  }

  // Monochrome Canvas Renderer
  function renderBoard(now) {
    const isLight = appState.theme === 'light';
    const bgCol = isLight ? '#fcfcfa' : '#060608';
    const gridLineCol = isLight ? 'rgba(0, 0, 0, 0.055)' : 'rgba(255, 255, 255, 0.048)';
    const gridDotCol = isLight ? 'rgba(0, 0, 0, 0.16)' : 'rgba(255, 255, 255, 0.13)';
    const cycleCol = isLight ? 'rgba(0, 0, 0, 0.11)' : 'rgba(255, 255, 255, 0.10)';
    const pathPrimaryCol = isLight ? 'rgba(0, 0, 0, 0.42)' : 'rgba(255, 255, 255, 0.44)';
    const pathSecondaryCol = isLight ? 'rgba(0, 0, 0, 0.18)' : 'rgba(255, 255, 255, 0.19)';
    const fgCol = isLight ? '#09090b' : '#fafafa';

    const size = logicalSize;
    const cs = size / W;

    ctx.fillStyle = bgCol;
    ctx.fillRect(0, 0, size, size);

    // 1. Optional 20×20 Monochrome Grid
    if (appState.layers.grid) {
      ctx.strokeStyle = gridLineCol;
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let i = 1; i < W; i++) {
        const p = Math.round(i * cs) + 0.5;
        ctx.moveTo(p, 0);
        ctx.lineTo(p, size);
        ctx.moveTo(0, p);
        ctx.lineTo(size, p);
      }
      ctx.stroke();

      ctx.fillStyle = gridDotCol;
      for (let y = 5; y < H; y += 5) {
        for (let x = 5; x < W; x += 5) {
          ctx.fillRect(Math.round(x * cs) - 1, Math.round(y * cs) - 1, 2.5, 2.5);
        }
      }
    }

    const sol = appState.solution;
    if (!sol || appState.body.length === 0) return;

    // 2. Optional Dynamic Hamiltonian Cycle Topology Overlay
    if (appState.layers.cycle) {
      const cyc = getCycleAtStep(sol, appState.step);
      if (cyc) {
        ctx.save();
        ctx.strokeStyle = cycleCol;
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        for (let i = 0; i <= N; i++) {
          const c = cyc[i % N];
          const cx = ((c % W) + 0.5) * cs;
          const cy = (((c / W) | 0) + 0.5) * cs;
          if (i === 0) ctx.moveTo(cx, cy);
          else ctx.lineTo(cx, cy);
        }
        ctx.stroke();
        ctx.restore();
      }
    }

    const body = appState.body;
    const len = body.length;
    const sub = appState.isPlaying && appState.step < sol.totalSteps ? appState.subStep : 0;

    // 3. Optimal Planned Path Overlay
    if (appState.layers.path && appState.apple >= 0 && appState.step < sol.totalSteps) {
      const endStep1 = sol.appleStepOffsets[appState.appleIdx + 1];
      if (endStep1 > appState.step) {
        ctx.save();
        ctx.strokeStyle = pathPrimaryCol;
        ctx.lineWidth = Math.max(1.25, cs * 0.065);
        ctx.setLineDash([cs * 0.16, cs * 0.14]);
        ctx.beginPath();

        let curCell = body[len - 1];
        let hx = ((curCell % W) + 0.5) * cs;
        let hy = (((curCell / W) | 0) + 0.5) * cs;
        if (sub > 0) {
          const d0 = sol.moves[appState.step];
          hx += DIR_DX[d0] * sub * cs;
          hy += DIR_DY[d0] * sub * cs;
        }
        ctx.moveTo(hx, hy);

        for (let s = appState.step; s < endStep1; s++) {
          const dir = sol.moves[s];
          curCell = curCell + DIR_DY[dir] * W + DIR_DX[dir];
          ctx.lineTo(((curCell % W) + 0.5) * cs, (((curCell / W) | 0) + 0.5) * cs);
        }
        ctx.stroke();

        if (appState.layers.nextApple && appState.appleIdx + 1 < sol.appleSequence.length) {
          const endStep2 = sol.appleStepOffsets[appState.appleIdx + 2];
          if (endStep2 > endStep1 && endStep2 - endStep1 <= 65) {
            ctx.strokeStyle = pathSecondaryCol;
            ctx.lineWidth = 1;
            ctx.setLineDash([2, 4]);
            ctx.beginPath();
            ctx.moveTo(((curCell % W) + 0.5) * cs, (((curCell / W) | 0) + 0.5) * cs);
            for (let s = endStep1; s < endStep2; s++) {
              const dir = sol.moves[s];
              curCell = curCell + DIR_DY[dir] * W + DIR_DX[dir];
              ctx.lineTo(((curCell % W) + 0.5) * cs, (((curCell / W) | 0) + 0.5) * cs);
            }
            ctx.stroke();
          }
        }
        ctx.restore();
      }
    }

    // 4. Seed-Predicted Next Apple Ghost Marker (A_2)
    if (
      appState.layers.nextApple &&
      appState.appleIdx + 1 < sol.appleSequence.length &&
      appState.step < sol.totalSteps
    ) {
      const nextApple = sol.appleSequence[appState.appleIdx + 1];
      if (nextApple >= 0) {
        const nx = ((nextApple % W) + 0.5) * cs;
        const ny = (((nextApple / W) | 0) + 0.5) * cs;
        const r = cs * 0.23;
        ctx.save();
        ctx.translate(nx, ny);
        ctx.rotate(Math.PI / 4);
        ctx.strokeStyle = isLight ? 'rgba(0,0,0,0.38)' : 'rgba(255,255,255,0.38)';
        ctx.lineWidth = 1.2;
        ctx.setLineDash([2.5, 2.5]);
        ctx.strokeRect(-r, -r, r * 2, r * 2);
        ctx.restore();
      }
    }

    // 5. Current Apple Marker
    if (appState.apple >= 0) {
      const ax = ((appState.apple % W) + 0.5) * cs;
      const ay = (((appState.apple / W) | 0) + 0.5) * cs;
      const pulse = 1 + 0.08 * Math.sin(now * 0.007);
      const outerR = cs * 0.28 * pulse;
      const innerR = cs * 0.12;

      ctx.save();
      ctx.translate(ax, ay);
      ctx.rotate(Math.PI / 4);
      ctx.strokeStyle = fgCol;
      ctx.lineWidth = Math.max(1.6, cs * 0.085);
      ctx.strokeRect(-outerR, -outerR, outerR * 2, outerR * 2);
      ctx.fillStyle = fgCol;
      ctx.fillRect(-innerR, -innerR, innerR * 2, innerR * 2);
      ctx.restore();
    }

    // 6. Snake Connected Labyrinth Ribbon (Tail -> Head)
    const ribbonW = Math.max(4, cs * 0.64);
    const halfW = ribbonW / 2;

    let nextMoveEats = false;
    let headDir = 0;
    if (appState.step < sol.totalSteps) {
      headDir = sol.moves[appState.step];
      const hCell = body[len - 1];
      const targetCell = hCell + DIR_DY[headDir] * W + DIR_DX[headDir];
      nextMoveEats = targetCell === appState.apple;
    } else if (len >= 2) {
      const prev = body[len - 2];
      const curr = body[len - 1];
      const diff = curr - prev;
      if (diff === -W) headDir = 0;
      else if (diff === 1) headDir = 1;
      else if (diff === W) headDir = 2;
      else headDir = 3;
    }

    function segColor(index) {
      const t = len <= 1 ? 1 : index / (len - 1);
      const eased = Math.pow(t, 0.72);
      const lum = isLight
        ? Math.round(158 - 149 * eased)
        : Math.round(86 + 169 * eased);
      return 'rgb(' + lum + ',' + lum + ',' + lum + ')';
    }

    for (let i = 0; i < len - 1; i++) {
      const cA = body[i];
      const cB = body[i + 1];
      let x1 = ((cA % W) + 0.5) * cs;
      let y1 = (((cA / W) | 0) + 0.5) * cs;
      const x2 = ((cB % W) + 0.5) * cs;
      const y2 = (((cB / W) | 0) + 0.5) * cs;

      if (i === 0 && sub > 0 && !nextMoveEats) {
        x1 += (x2 - x1) * sub;
        y1 += (y2 - y1) * sub;
      }

      const minX = Math.min(x1, x2) - halfW;
      const minY = Math.min(y1, y2) - halfW;
      const rectW = Math.abs(x2 - x1) + ribbonW;
      const rectH = Math.abs(y2 - y1) + ribbonW;

      ctx.fillStyle = segColor(i + 1);
      ctx.fillRect(minX, minY, rectW, rectH);
    }

    const headCell = body[len - 1];
    const baseHx = ((headCell % W) + 0.5) * cs;
    const baseHy = (((headCell / W) | 0) + 0.5) * cs;
    let tipHx = baseHx;
    let tipHy = baseHy;
    if (sub > 0) {
      tipHx += DIR_DX[headDir] * sub * cs;
      tipHy += DIR_DY[headDir] * sub * cs;
    }

    ctx.fillStyle = fgCol;
    ctx.fillRect(
      Math.min(baseHx, tipHx) - halfW,
      Math.min(baseHy, tipHy) - halfW,
      Math.abs(tipHx - baseHx) + ribbonW,
      Math.abs(tipHy - baseHy) + ribbonW
    );

    const eyeSize = Math.max(2, cs * 0.12);
    const fwdOffset = cs * 0.13;
    const sideOffset = cs * 0.15;
    const dx = DIR_DX[headDir];
    const dy = DIR_DY[headDir];
    const px = -dy;
    const py = dx;

    ctx.fillStyle = bgCol;
    const e1x = tipHx + dx * fwdOffset + px * sideOffset - eyeSize / 2;
    const e1y = tipHy + dy * fwdOffset + py * sideOffset - eyeSize / 2;
    const e2x = tipHx + dx * fwdOffset - px * sideOffset - eyeSize / 2;
    const e2y = tipHy + dy * fwdOffset - py * sideOffset - eyeSize / 2;
    ctx.fillRect(e1x, e1y, eyeSize, eyeSize);
    ctx.fillRect(e2x, e2y, eyeSize, eyeSize);
  }

  // Main 60fps Animation Loop
  function tick(now) {
    const dt = Math.min(0.08, Math.max(0, (now - lastFrameTime) / 1000));
    lastFrameTime = now;

    const sol = appState.solution;
    if (sol && appState.isPlaying && !appState.isSolving && appState.step < sol.totalSteps) {
      const speedCfg = SPEED_OPTIONS[appState.speedIndex];
      const deltaSteps = dt * speedCfg.stepsPerSec;
      appState.subStep += deltaSteps;

      if (appState.subStep >= 1) {
        const wholeSteps = Math.floor(appState.subStep);
        appState.subStep -= wholeSteps;

        const limit = Math.min(wholeSteps, 450);
        for (let i = 0; i < limit; i++) {
          if (!advanceOneStep()) break;
        }
        syncTelemetryUI();
      }
    }

    renderBoard(now);
    requestAnimationFrame(tick);
  }

  // Wire Up Transport & Timeline Controls
  btnPlayPause.addEventListener('click', function () {
    const sol = appState.solution;
    if (!sol || appState.isSolving) return;
    if (appState.step >= sol.totalSteps) {
      seekToStep(0);
      appState.isPlaying = true;
    } else {
      appState.isPlaying = !appState.isPlaying;
    }
    syncPlayPauseUI();
  });

  btnRestart.addEventListener('click', function () {
    if (!appState.solution || appState.isSolving) return;
    seekToStep(0);
    appState.isPlaying = true;
    syncPlayPauseUI();
  });

  btnStepBack.addEventListener('click', function () {
    if (!appState.solution || appState.isSolving) return;
    appState.isPlaying = false;
    seekToStep(appState.step - 1);
  });

  btnStepFwd.addEventListener('click', function () {
    if (!appState.solution || appState.isSolving) return;
    appState.isPlaying = false;
    seekToStep(appState.step + 1);
  });

  btnJumpEnd.addEventListener('click', function () {
    if (!appState.solution || appState.isSolving) return;
    appState.isPlaying = false;
    seekToStep(appState.solution.totalSteps);
  });

  timelineSlider.addEventListener('input', function () {
    if (!appState.solution || appState.isSolving) return;
    appState.isPlaying = false;
    seekToStep(Number(timelineSlider.value));
  });

  // Seed Actions
  btnSolveSeed.addEventListener('click', function () {
    loadAndSolveSeed(seedInput.value, true, true);
  });

  seedInput.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') {
      e.preventDefault();
      loadAndSolveSeed(seedInput.value, true, true);
    }
  });

  btnRandomSeed.addEventListener('click', function () {
    loadAndSolveSeed(generateRandomSeedString(), true, true);
  });

  presetChips.forEach(function (chip) {
    chip.addEventListener('click', function () {
      const s = chip.getAttribute('data-preset-seed');
      if (s) loadAndSolveSeed(s, true, s !== getDailySeed());
    });
  });

  // Completion Overlay Buttons
  btnInspectBoard.addEventListener('click', function () {
    appState.dismissedCompleteModal = true;
    completeOverlay.classList.add('hidden');
  });

  btnReplayOverlay.addEventListener('click', function () {
    seekToStep(0);
    appState.isPlaying = true;
    syncPlayPauseUI();
  });

  btnNextSeedOverlay.addEventListener('click', function () {
    loadAndSolveSeed(generateRandomSeedString(), true, true);
  });

  // Layer Toggles with Persistent Storage
  function bindLayerToggle(btn, key) {
    btn.addEventListener('click', function () {
      appState.layers[key] = !appState.layers[key];
      syncLayerButtonsUI();
      savePreferences(true);
    });
  }

  bindLayerToggle(btnTogglePath, 'path');
  bindLayerToggle(btnToggleNext, 'nextApple');
  bindLayerToggle(btnToggleCycle, 'cycle');
  bindLayerToggle(btnToggleGrid, 'grid');

  // Theme Mode Buttons & Reset Preferences
  btnThemeSystem.addEventListener('click', function () {
    setThemeMode('system', true);
  });
  btnThemeLight.addEventListener('click', function () {
    setThemeMode('light', true);
  });
  btnThemeDark.addEventListener('click', function () {
    setThemeMode('dark', true);
  });

  btnResetPrefs.addEventListener('click', function () {
    const def = cloneDefaultPrefs();
    appState.themeMode = def.themeMode;
    appState.layers = def.layers;
    appState.lastCustomSeed = '';
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch (_e) {}
    applyThemeUI();
    syncLayerButtonsUI();
    setSpeedIndex(def.speedIndex, false);
    syncSeedChipsUI(appState.solution ? appState.solution.seedInput : getDailySeed());
    if (memoryStatusText) {
      memoryStatusText.textContent = '✓ 已恢复默认';
      if (memoryStatusTimer) clearTimeout(memoryStatusTimer);
      memoryStatusTimer = setTimeout(function () {
        memoryStatusText.textContent = '记忆已同步';
      }, 1600);
    }
  });

  // Refresh daily chip if date rolls over while tab stays open
  document.addEventListener('visibilitychange', function () {
    if (!document.hidden && appState.solution) {
      syncSeedChipsUI(appState.solution.seedInput);
    }
  });

  // Keyboard Shortcuts
  window.addEventListener('keydown', function (e) {
    if (document.activeElement === seedInput) return;

    if (e.code === 'Space') {
      e.preventDefault();
      btnPlayPause.click();
    } else if (e.code === 'ArrowLeft') {
      e.preventDefault();
      appState.isPlaying = false;
      seekToStep(appState.step - (e.shiftKey ? 25 : 1));
    } else if (e.code === 'ArrowRight') {
      e.preventDefault();
      appState.isPlaying = false;
      seekToStep(appState.step + (e.shiftKey ? 25 : 1));
    } else if (e.key >= '1' && e.key <= '8') {
      setSpeedIndex(Number(e.key) - 1, true);
    } else if (e.key === 'r' || e.key === 'R') {
      loadAndSolveSeed(generateRandomSeedString(), true, true);
    } else if (e.key === 'i' || e.key === 'I') {
      const nextExplicit = appState.theme === 'light' ? 'dark' : 'light';
      setThemeMode(nextExplicit, true);
    }
  });

  // Expose controlled API for diagnostics & verification
  window.__autoSnakeApp = {
    state: appState,
    getDailySeed: getDailySeed,
    loadAndSolveSeed: loadAndSolveSeed,
    seekToStep: seekToStep,
    setSpeedIndex: setSpeedIndex,
    setThemeMode: setThemeMode
  };

  // Boot: apply persisted theme & layer settings, then solve today's daily seed
  applyThemeUI();
  syncLayerButtonsUI();
  resizeCanvas();

  const urlParams = new URLSearchParams(window.location.search);
  const querySeed = urlParams.get('seed');
  const bootSeed = querySeed ? querySeed : getDailySeed();
  loadAndSolveSeed(bootSeed, true, Boolean(querySeed));
  requestAnimationFrame(tick);
})();
