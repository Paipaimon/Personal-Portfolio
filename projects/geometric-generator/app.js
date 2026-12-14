/**
 * app.js
 * 4×4 几何黑白构成网页艺术工具 — 交互与渲染控制器
 */
(function () {
  "use strict";

  var ALL_SHAPES = ["circle", "square", "triangle"];
  var TOTAL_CELLS = 16;

  var state = {
    selectedShapes: ["circle", "square", "triangle"],
    count: 4,
    groundMode: "checker",
    showGridLines: true,
    showIndices: true,
    activeIndex: 0,
    inspectedIndex: 0,
    cells: []
  };

  for (var i = 0; i < TOTAL_CELLS; i++) {
    state.cells.push({
      pattern: null,
      locked: false
    });
  }

  // DOM 引用
  var dom = {
    matrixGrid: document.getElementById("matrix-grid"),
    shapeChips: Array.prototype.slice.call(document.querySelectorAll(".shape-chip")),
    shapeHint: document.getElementById("shape-selection-hint"),
    countSlider: document.getElementById("shape-count"),
    countOutput: document.getElementById("count-output"),
    btnCountMinus: document.getElementById("btn-count-minus"),
    btnCountPlus: document.getElementById("btn-count-plus"),
    countPills: Array.prototype.slice.call(document.querySelectorAll(".count-pill")),
    groundBtns: Array.prototype.slice.call(document.querySelectorAll(".seg-btn")),
    toggleGridLines: document.getElementById("toggle-grid-lines"),
    toggleCellIndex: document.getElementById("toggle-cell-index"),
    activeSlotLabel: document.getElementById("active-slot-label"),
    filledCounter: document.getElementById("filled-counter"),
    btnGenerateOne: document.getElementById("btn-generate-one"),
    btnGenerateSub: document.getElementById("btn-generate-sub"),
    btnRandomOne: document.getElementById("btn-random-one"),
    btnRandomAll: document.getElementById("btn-random-all"),
    btnClearGrid: document.getElementById("btn-clear-grid"),
    btnExportSvg: document.getElementById("btn-export-svg"),
    btnExportPng: document.getElementById("btn-export-png"),
    lastActionInfo: document.getElementById("last-action-info"),
    posterSpecText: document.getElementById("poster-spec-text"),
    inspectorId: document.getElementById("inspector-id"),
    inspectorDesc: document.getElementById("inspector-desc"),
    btnRegenSelected: document.getElementById("btn-regen-selected"),
    btnLockSelected: document.getElementById("btn-lock-selected")
  };

  var cellEls = [];
  var staggerTimers = [];

  function clearStaggerTimers() {
    while (staggerTimers.length > 0) {
      clearTimeout(staggerTimers.pop());
    }
  }

  function pad2(num) {
    return num < 10 ? "0" + num : String(num);
  }

  /**
   * 初始化 4×4 共 16 个 DOM 单元格
   */
  function initGridDOM() {
    dom.matrixGrid.innerHTML = "";
    cellEls = [];

    for (var idx = 0; idx < TOTAL_CELLS; idx++) {
      (function (cellIndex) {
        var cell = document.createElement("div");
        cell.className = "matrix-cell";
        cell.setAttribute("role", "gridcell");
        cell.setAttribute("tabindex", "0");
        cell.setAttribute("aria-label", "第 " + pad2(cellIndex + 1) + " 格");

        var svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
        svg.setAttribute("viewBox", "0 0 100 100");
        svg.setAttribute("class", "cell-svg");

        var path = document.createElementNS("http://www.w3.org/2000/svg", "path");
        path.setAttribute("fill", "currentColor");
        path.setAttribute("fill-rule", "evenodd");
        svg.appendChild(path);

        var emptyMark = document.createElement("div");
        emptyMark.className = "cell-empty-mark";

        var badge = document.createElement("span");
        badge.className = "cell-badge";
        badge.textContent = pad2(cellIndex + 1);

        var lockIcon = document.createElement("span");
        lockIcon.className = "cell-lock-icon";
        lockIcon.textContent = "LOCK";

        cell.appendChild(svg);
        cell.appendChild(emptyMark);
        cell.appendChild(badge);
        cell.appendChild(lockIcon);

        // 点击单元格：设为当前目标格并检视；双击直接在该格生成一个新图案
        cell.addEventListener("click", function () {
          state.activeIndex = cellIndex;
          state.inspectedIndex = cellIndex;
          syncStatusUI();
          renderGridClasses();
        });

        cell.addEventListener("dblclick", function () {
          state.activeIndex = cellIndex;
          state.inspectedIndex = cellIndex;
          if (state.cells[cellIndex].locked) {
            setActionMessage("第 " + pad2(cellIndex + 1) + " 格已锁定，解锁后可重新生成");
            syncStatusUI();
            renderGridClasses();
            return;
          }
          generateSingleAt(cellIndex, state.selectedShapes, state.count, false);
        });

        cell.addEventListener("keydown", function (e) {
          if (e.key === "Enter") {
            e.preventDefault();
            state.activeIndex = cellIndex;
            state.inspectedIndex = cellIndex;
            generateOneStep();
          }
        });

        dom.matrixGrid.appendChild(cell);
        cellEls.push({
          root: cell,
          svg: svg,
          path: path,
          emptyMark: emptyMark
        });
      })(idx);
    }
  }

  /**
   * 渲染单个格子的图案与底色状态
   */
  function renderCell(index, animate) {
    var item = cellEls[index];
    var cellData = state.cells[index];
    var isBlack = window.PatternGenerator.isCellBlackGround(index, state.groundMode);

    item.root.classList.toggle("ground-black", isBlack);
    item.root.classList.toggle("ground-white", !isBlack);
    item.root.classList.toggle("is-locked", cellData.locked);
    item.root.classList.toggle("is-target", index === state.activeIndex);

    if (cellData.pattern) {
      item.path.setAttribute("d", cellData.pattern.compoundPath);
      item.emptyMark.style.display = "none";
    } else {
      item.path.setAttribute("d", "");
      item.emptyMark.style.display = "flex";
    }

    if (animate) {
      item.root.classList.remove("is-generating");
      // 触发重排以重启动画
      void item.root.offsetWidth;
      item.root.classList.add("is-generating");
    }
  }

  /**
   * 更新全部 16 格的样式与黑白底色（不触发重绘动画）
   */
  function renderGridClasses() {
    dom.matrixGrid.classList.toggle("has-grid-lines", state.showGridLines);
    dom.matrixGrid.classList.toggle("hide-indices", !state.showIndices);

    for (var i = 0; i < TOTAL_CELLS; i++) {
      renderCell(i, false);
    }
  }

  /**
   * 寻找下一个未锁定的目标格索引
   */
  function findNextUnlockedIndex(fromIndex) {
    // 优先顺延查找下一个空置且未锁定的格子，若均已填满则按 01→16 循环步进
    for (var step = 1; step <= TOTAL_CELLS; step++) {
      var candidate = (fromIndex + step) % TOTAL_CELLS;
      if (!state.cells[candidate].locked && !state.cells[candidate].pattern) {
        return candidate;
      }
    }
    for (var s = 1; s <= TOTAL_CELLS; s++) {
      var nextIdx = (fromIndex + s) % TOTAL_CELLS;
      if (!state.cells[nextIdx].locked) {
        return nextIdx;
      }
    }
    return fromIndex;
  }

  /**
   * 在指定格生成单个图案
   */
  function generateSingleAt(targetIdx, shapes, count, advanceCursor) {
    clearStaggerTimers();
    if (state.cells[targetIdx].locked) {
      var unlocked = findNextUnlockedIndex(targetIdx);
      if (state.cells[unlocked].locked) {
        setActionMessage("全部 16 格均已锁定，请先解锁部分格子");
        return;
      }
      targetIdx = unlocked;
    }

    var pattern = window.PatternGenerator.generateCellPattern({
      shapes: shapes,
      count: count
    });

    state.cells[targetIdx].pattern = pattern;
    state.inspectedIndex = targetIdx;

    if (advanceCursor) {
      state.activeIndex = findNextUnlockedIndex(targetIdx);
    } else {
      state.activeIndex = targetIdx;
    }

    renderCell(targetIdx, true);
    renderGridClasses();
    setActionMessage("已生成第 " + pad2(targetIdx + 1) + " 格：" + pattern.summary);
    syncStatusUI();
  }

  /**
   * 主功能 1：每次生成一个图案（按用户当前选择的图形和数量）
   */
  function generateOneStep() {
    generateSingleAt(state.activeIndex, state.selectedShapes, state.count, true);
  }

  /**
   * 随机抽取非空图形子集
   */
  function pickRandomShapeSubset(pool) {
    var source = pool && pool.length > 0 ? pool : ALL_SHAPES;
    var chosen = source.filter(function () {
      return Math.random() < 0.62;
    });
    if (chosen.length === 0) {
      chosen = [source[Math.floor(Math.random() * source.length)]];
    }
    return chosen;
  }

  /**
   * 随机抽取富有构成美感的数量 (1..9)
   */
  function pickRandomCount() {
    var weights = [1, 2, 2, 3, 3, 4, 4, 4, 5, 5, 6, 6, 7, 8, 9];
    return weights[Math.floor(Math.random() * weights.length)];
  }

  /**
   * 主功能 2A：随机生成一个图案（随机切换图形组合与数量，生成当前 1 格并步进）
   */
  function randomGenerateOne() {
    state.selectedShapes = pickRandomShapeSubset(ALL_SHAPES);
    state.count = pickRandomCount();
    syncControlsUI();
    generateSingleAt(state.activeIndex, state.selectedShapes, state.count, true);
  }

  /**
   * 主功能 2B：随机生成全部 16 格（保留锁定格，按当前已选图形范围随机组合构图）
   */
  function randomGenerateAll(stagger) {
    var generatedCount = 0;
    var pool = state.selectedShapes.length > 0 ? state.selectedShapes.slice() : ALL_SHAPES;

    var nextPatterns = [];
    for (var i = 0; i < TOTAL_CELLS; i++) {
      if (state.cells[i].locked) {
        nextPatterns.push(null);
        continue;
      }
      var cellShapes = pickRandomShapeSubset(pool);
      var cellCount = pickRandomCount();
      var pat = window.PatternGenerator.generateCellPattern({
        shapes: cellShapes,
        count: cellCount
      });
      nextPatterns.push(pat);
      generatedCount++;
    }

    if (generatedCount === 0) {
      setActionMessage("全部 16 格均已锁定，未执行随机替换");
      return;
    }

    clearStaggerTimers();
    state.activeIndex = state.cells[0].locked ? findNextUnlockedIndex(0) : 0;
    state.inspectedIndex = state.activeIndex;

    if (stagger) {
      renderGridClasses();
      for (var k = 0; k < TOTAL_CELLS; k++) {
        (function (idx) {
          if (state.cells[idx].locked || !nextPatterns[idx]) return;
          var timerId = setTimeout(function () {
            state.cells[idx].pattern = nextPatterns[idx];
            renderCell(idx, true);
            syncStatusUI();
          }, idx * 24);
          staggerTimers.push(timerId);
        })(k);
      }
    } else {
      for (var m = 0; m < TOTAL_CELLS; m++) {
        if (!state.cells[m].locked && nextPatterns[m]) {
          state.cells[m].pattern = nextPatterns[m];
        }
      }
      renderGridClasses();
    }

    var poolLabel = pool
      .map(function (s) {
        return window.PatternGenerator.SHAPE_NAMES[s];
      })
      .join(" / ");
    setActionMessage("已随机生成 " + generatedCount + " 个图案（图形池：" + poolLabel + "）");
    syncStatusUI();
  }

  /**
   * 清空画布以便从第 01 格开始逐个生成
   */
  function clearGrid() {
    clearStaggerTimers();
    for (var i = 0; i < TOTAL_CELLS; i++) {
      if (!state.cells[i].locked) {
        state.cells[i].pattern = null;
      }
    }
    var firstTarget = 0;
    for (var j = 0; j < TOTAL_CELLS; j++) {
      if (!state.cells[j].locked) {
        firstTarget = j;
        break;
      }
    }
    state.activeIndex = firstTarget;
    state.inspectedIndex = firstTarget;
    renderGridClasses();
    setActionMessage("画布已清空，点击「生成一个图案」从第 " + pad2(firstTarget + 1) + " 格开始逐个生成");
    syncStatusUI();
  }

  /**
   * 同步左侧控制面板的选中态
   */
  function syncControlsUI() {
    dom.shapeChips.forEach(function (chip) {
      var shape = chip.getAttribute("data-shape");
      var active = state.selectedShapes.indexOf(shape) !== -1;
      chip.classList.toggle("is-active", active);
      chip.setAttribute("aria-pressed", active ? "true" : "false");
    });

    dom.countSlider.value = String(state.count);
    dom.countOutput.textContent = state.count + " 个图形";

    dom.countPills.forEach(function (pill) {
      var c = Number(pill.getAttribute("data-count"));
      pill.classList.toggle("is-active", c === state.count);
    });

    dom.groundBtns.forEach(function (btn) {
      var mode = btn.getAttribute("data-ground");
      var active = mode === state.groundMode;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-checked", active ? "true" : "false");
    });

    var symbols = [];
    if (state.selectedShapes.indexOf("circle") !== -1) symbols.push("●");
    if (state.selectedShapes.indexOf("square") !== -1) symbols.push("■");
    if (state.selectedShapes.indexOf("triangle") !== -1) symbols.push("▲");
    dom.posterSpecText.textContent = symbols.join(" ") + " · POSITIVE / NEGATIVE INTERLOCK";
  }

  /**
   * 同步目标格提示、计数器与底部单格检视栏
   */
  function syncStatusUI() {
    var filled = 0;
    for (var i = 0; i < TOTAL_CELLS; i++) {
      if (state.cells[i].pattern) filled++;
    }

    var slotNum = pad2(state.activeIndex + 1);
    dom.activeSlotLabel.textContent = "第 " + slotNum + " / 16 格";
    dom.filledCounter.textContent = "已生成 " + filled + " / 16";

    var shapeText = state.selectedShapes
      .map(function (s) {
        return window.PatternGenerator.SHAPE_NAMES[s];
      })
      .join("+");
    dom.btnGenerateSub.textContent =
      shapeText + " · " + state.count + "个元素 → 填入第 " + slotNum + " 格";

    // 单格检视器
    var inspIdx = state.inspectedIndex;
    var inspCell = state.cells[inspIdx];
    dom.inspectorId.textContent = "CELL " + pad2(inspIdx + 1);
    if (inspCell.pattern) {
      dom.inspectorDesc.textContent = inspCell.pattern.summary;
    } else {
      dom.inspectorDesc.textContent = "空白格（点击「生成一个图案」或双击此格生成）";
    }

    dom.btnLockSelected.setAttribute("aria-pressed", inspCell.locked ? "true" : "false");
    dom.btnLockSelected.textContent = inspCell.locked ? "已锁定" : "锁定此格";
  }

  function setActionMessage(msg) {
    dom.lastActionInfo.textContent = msg;
  }

  /**
   * 构建纯净印刷级 4×4 完整矢量 SVG 字符串
   */
  function buildFullArtworkSVG() {
    var cellSize = 400;
    var boardSize = cellSize * 4; // 1600 x 1600
    var pad = 80;
    var totalW = boardSize + pad * 2;
    var totalH = boardSize + pad * 2;

    var parts = [];
    parts.push(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' +
        totalW +
        " " +
        totalH +
        '" width="' +
        totalW +
        '" height="' +
        totalH +
        '">'
    );
    parts.push('<rect width="100%" height="100%" fill="#ffffff"/>');

    for (var i = 0; i < TOTAL_CELLS; i++) {
      var row = Math.floor(i / 4);
      var col = i % 4;
      var x = pad + col * cellSize;
      var y = pad + row * cellSize;
      var isBlack = window.PatternGenerator.isCellBlackGround(i, state.groundMode);
      var bg = isBlack ? "#0a0a0a" : "#ffffff";
      var fg = isBlack ? "#ffffff" : "#0a0a0a";

      parts.push(
        '<rect x="' + x + '" y="' + y + '" width="' + cellSize + '" height="' + cellSize + '" fill="' + bg + '"/>'
      );

      var pat = state.cells[i].pattern;
      if (pat && pat.compoundPath) {
        parts.push(
          '<g transform="translate(' + x + "," + y + ') scale(4)">' +
            '<path d="' + pat.compoundPath + '" fill="' + fg + '" fill-rule="evenodd"/>' +
          "</g>"
        );
      }
    }

    if (state.showGridLines) {
      for (var g = 1; g < 4; g++) {
        var pos = pad + g * cellSize;
        parts.push(
          '<line x1="' + pos + '" y1="' + pad + '" x2="' + pos + '" y2="' + (pad + boardSize) + '" stroke="#7d7d7d" stroke-width="2"/>'
        );
        parts.push(
          '<line x1="' + pad + '" y1="' + pos + '" x2="' + (pad + boardSize) + '" y2="' + pos + '" stroke="#7d7d7d" stroke-width="2"/>'
        );
      }
    }

    parts.push(
      '<rect x="' +
        pad +
        '" y="' +
        pad +
        '" width="' +
        boardSize +
        '" height="' +
        boardSize +
        '" fill="none" stroke="#0a0a0a" stroke-width="6"/>'
    );
    parts.push("</svg>");
    return parts.join("");
  }

  function triggerDownload(url, filename) {
    var a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  }

  function exportSVG() {
    var svgString = buildFullArtworkSVG();
    var blob = new Blob([svgString], { type: "image/svg+xml;charset=utf-8" });
    var url = URL.createObjectURL(blob);
    triggerDownload(url, "forme-4x4-composition.svg");
    setTimeout(function () {
      URL.revokeObjectURL(url);
    }, 1500);
    setActionMessage("已导出 4×4 矢量构成文件 (forme-4x4-composition.svg)");
  }

  function exportPNG() {
    var svgString = buildFullArtworkSVG();
    var blob = new Blob([svgString], { type: "image/svg+xml;charset=utf-8" });
    var url = URL.createObjectURL(blob);
    var img = new Image();
    img.onload = function () {
      var canvas = document.createElement("canvas");
      canvas.width = 2400;
      canvas.height = 2400;
      var ctx = canvas.getContext("2d");
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);

      canvas.toBlob(function (pngBlob) {
        if (!pngBlob) return;
        var pngUrl = URL.createObjectURL(pngBlob);
        triggerDownload(pngUrl, "forme-4x4-composition.png");
        setTimeout(function () {
          URL.revokeObjectURL(pngUrl);
        }, 1500);
        setActionMessage("已导出 2400×2400 高清 PNG (forme-4x4-composition.png)");
      }, "image/png");
    };
    img.src = url;
  }

  /**
   * 绑定全部控件与键盘快捷键事件
   */
  function bindEvents() {
    // 1. 图形多选切换
    dom.shapeChips.forEach(function (chip) {
      chip.addEventListener("click", function () {
        var shape = chip.getAttribute("data-shape");
        var idx = state.selectedShapes.indexOf(shape);
        if (idx !== -1) {
          if (state.selectedShapes.length === 1) {
            chip.classList.remove("is-shake");
            void chip.offsetWidth;
            chip.classList.add("is-shake");
            dom.shapeHint.textContent = "至少保留 1 种图形";
            return;
          }
          state.selectedShapes.splice(idx, 1);
        } else {
          state.selectedShapes.push(shape);
        }
        dom.shapeHint.textContent = "已选 " + state.selectedShapes.length + " 种基本形";
        syncControlsUI();
        syncStatusUI();
      });
    });

    // 2. 数量滑块、步进按钮、快捷数字
    function updateCount(newVal) {
      state.count = Math.max(1, Math.min(9, Number(newVal) || 1));
      syncControlsUI();
      syncStatusUI();
    }

    dom.countSlider.addEventListener("input", function (e) {
      updateCount(e.target.value);
    });

    dom.btnCountMinus.addEventListener("click", function () {
      updateCount(state.count - 1);
    });

    dom.btnCountPlus.addEventListener("click", function () {
      updateCount(state.count + 1);
    });

    dom.countPills.forEach(function (pill) {
      pill.addEventListener("click", function () {
        updateCount(pill.getAttribute("data-count"));
      });
    });

    // 3. 底色黑白交错方式与辅助开关
    dom.groundBtns.forEach(function (btn) {
      btn.addEventListener("click", function () {
        state.groundMode = btn.getAttribute("data-ground");
        syncControlsUI();
        renderGridClasses();
      });
    });

    dom.toggleGridLines.addEventListener("change", function (e) {
      state.showGridLines = e.target.checked;
      renderGridClasses();
    });

    dom.toggleCellIndex.addEventListener("change", function (e) {
      state.showIndices = e.target.checked;
      renderGridClasses();
    });

    // 4. 生成动作按钮
    dom.btnGenerateOne.addEventListener("click", function () {
      generateOneStep();
    });

    dom.btnRandomOne.addEventListener("click", function () {
      randomGenerateOne();
    });

    dom.btnRandomAll.addEventListener("click", function () {
      randomGenerateAll(true);
    });

    dom.btnClearGrid.addEventListener("click", function () {
      clearGrid();
    });

    dom.btnExportSvg.addEventListener("click", exportSVG);
    dom.btnExportPng.addEventListener("click", exportPNG);

    // 5. 底部单格重绘与锁定
    dom.btnRegenSelected.addEventListener("click", function () {
      var target = state.inspectedIndex;
      if (state.cells[target].locked) {
        setActionMessage("第 " + pad2(target + 1) + " 格已锁定，请先取消锁定");
        return;
      }
      generateSingleAt(target, state.selectedShapes, state.count, false);
    });

    dom.btnLockSelected.addEventListener("click", function () {
      var target = state.inspectedIndex;
      state.cells[target].locked = !state.cells[target].locked;
      renderCell(target, false);
      syncStatusUI();
      setActionMessage(
        "第 " + pad2(target + 1) + " 格" + (state.cells[target].locked ? "已锁定" : "已解除锁定")
      );
    });

    // 6. 键盘快捷创作支持
    document.addEventListener("keydown", function (e) {
      if (e.target && (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA")) {
        return;
      }
      if (e.code === "Space") {
        e.preventDefault();
        generateOneStep();
      } else if (e.key === "r" || e.key === "R") {
        e.preventDefault();
        randomGenerateOne();
      } else if (e.key === "a" || e.key === "A") {
        e.preventDefault();
        randomGenerateAll(true);
      }
    });
  }

  // 启动应用：渲染 4×4 网格并初始化首幅 16 格黑白构成作品，同时将目标光标置于第 01 格方便立即体验“每次生成一个”
  initGridDOM();
  bindEvents();
  syncControlsUI();
  randomGenerateAll(false);
  setActionMessage("准备就绪：点击「生成一个图案」逐格生成，或使用随机生成功能");
})();
