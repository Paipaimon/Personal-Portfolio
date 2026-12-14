/**
 * generator.js
 * 4×4 平面构成几何图案生成引擎
 * 核心原则：
 * 1. 严格遵循用户所选图形种类（圆形 / 正方形 / 三角形）与精确数量 N
 * 2. 基于对称轨道分解（Symmetry Orbit Partition）保证每一格均具备严谨的轴对称/中心对称/放射对称美感
 * 3. 采用复合 SVG Path + fill-rule="evenodd" 实现数学级精确的正负形黑白交错（布尔 XOR 图底反转）
 */
(function (global) {
  "use strict";

  var SHAPE_NAMES = {
    circle: "圆形",
    square: "正方形",
    triangle: "三角形"
  };

  function fmt(n) {
    return Number(n.toFixed(2));
  }

  function pick(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }

  function shuffle(arr) {
    var copy = arr.slice();
    for (var i = copy.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = copy[i];
      copy[i] = copy[j];
      copy[j] = tmp;
    }
    return copy;
  }

  /**
   * 生成单个几何基本形的闭合 SVG 子路径
   * @param {"circle"|"square"|"triangle"} type
   * @param {number} cx 中心 X (0..100)
   * @param {number} cy 中心 Y (0..100)
   * @param {number} r  特征半径
   * @param {number} rotDeg 旋转角度（仅限工整模数角：0, 45, 90, 180, 270 等）
   * @param {boolean} opticalCenter 三角形是否采用视觉包围盒居中
   */
  function buildShapeSubpath(type, cx, cy, r, rotDeg, opticalCenter) {
    var rot = ((rotDeg % 360) + 360) % 360;

    if (type === "circle") {
      var x1 = fmt(cx - r);
      var x2 = fmt(cx + r);
      var y = fmt(cy);
      var rr = fmt(r);
      return (
        "M " + x1 + " " + y +
        " A " + rr + " " + rr + " 0 1 0 " + x2 + " " + y +
        " A " + rr + " " + rr + " 0 1 0 " + x1 + " " + y + " Z"
      );
    }

    if (type === "square") {
      // 45° 为菱形姿态（外接半径 r），0°/90° 为正置姿态（视觉等重系数 0.86）
      var isDiamond = Math.abs((rot % 90) - 45) < 1;
      if (isDiamond) {
        return (
          "M " + fmt(cx) + " " + fmt(cy - r) +
          " L " + fmt(cx + r) + " " + fmt(cy) +
          " L " + fmt(cx) + " " + fmt(cy + r) +
          " L " + fmt(cx - r) + " " + fmt(cy) + " Z"
        );
      }
      var h = r * 0.86;
      return (
        "M " + fmt(cx - h) + " " + fmt(cy - h) +
        " L " + fmt(cx + h) + " " + fmt(cy - h) +
        " L " + fmt(cx + h) + " " + fmt(cy + h) +
        " L " + fmt(cx - h) + " " + fmt(cy + h) + " Z"
      );
    }

    // 正三角形：默认朝上（rot = 0 时顶点在上方 -90°）
    var rt = r * 1.03;
    var baseRad = ((rot - 90) * Math.PI) / 180;
    var ox = cx;
    var oy = cy;
    if (opticalCenter) {
      // 沿顶点反方向微移 0.22r，使正三角形在独立格位中视觉重心居中
      ox = cx - Math.cos(baseRad) * (rt * 0.22);
      oy = cy - Math.sin(baseRad) * (rt * 0.22);
    }

    var pts = [];
    for (var k = 0; k < 3; k++) {
      var ang = baseRad + (k * 2 * Math.PI) / 3;
      var px = Math.max(6.5, Math.min(93.5, ox + Math.cos(ang) * rt));
      var py = Math.max(6.5, Math.min(93.5, oy + Math.sin(ang) * rt));
      pts.push(fmt(px) + " " + fmt(py));
    }
    return "M " + pts[0] + " L " + pts[1] + " L " + pts[2] + " Z";
  }

  /**
   * 构造对应数量 N (1..9) 的工整构图骨格库
   * 每个骨格包含 name（构成名称）与 orbits（对称轨道数组，所有轨道槽位之和严格等于 N）
   * 每个槽位: { cx, cy, r, rot, optical }
   */
  function getArchetypesForCount(count) {
    var axisFlip = Math.random() < 0.5; // 水平/垂直主轴切换，丰富对称变体
    var diagFlip = Math.random() < 0.5;

    function swapXY(slot) {
      if (!axisFlip) return slot;
      return {
        cx: slot.cy,
        cy: slot.cx,
        r: slot.r,
        rot: (slot.rot + 90) % 360,
        optical: slot.optical
      };
    }

    switch (count) {
      case 1:
        return [
          {
            name: "中心独白骨格",
            orbits: [
              [{ cx: 50, cy: 50, r: pick([33, 35, 37]), rot: pick([0, 45, 180]), optical: true }]
            ]
          }
        ];

      case 2:
        return [
          {
            name: "同心正负套叠",
            orbits: [
              [{ cx: 50, cy: 50, r: 38, rot: pick([0, 45]), optical: false }],
              [{ cx: 50, cy: 50, r: pick([19, 22]), rot: pick([0, 45, 180]), optical: false }]
            ]
          },
          {
            name: "双轴对称交错",
            orbits: [
              [
                swapXY({ cx: 35, cy: 50, r: 23, rot: 90, optical: true }),
                swapXY({ cx: 65, cy: 50, r: 23, rot: 270, optical: true })
              ]
            ]
          },
          {
            name: "上下主从均衡",
            orbits: [
              [{ cx: 50, cy: 38, r: 25, rot: 0, optical: false }],
              [{ cx: 50, cy: 64, r: 20, rot: 180, optical: false }]
            ]
          },
          {
            name: "对角双生交叠",
            orbits: [
              [
                { cx: diagFlip ? 37 : 63, cy: 37, r: 23.5, rot: 45, optical: true },
                { cx: diagFlip ? 63 : 37, cy: 63, r: 23.5, rot: 225, optical: true }
              ]
            ]
          }
        ];

      case 3:
        return [
          {
            name: "三层同心回环",
            orbits: [
              [{ cx: 50, cy: 50, r: 39, rot: pick([0, 45]), optical: false }],
              [{ cx: 50, cy: 50, r: 26, rot: pick([0, 45, 180]), optical: false }],
              [{ cx: 50, cy: 50, r: 13, rot: pick([0, 45]), optical: false }]
            ]
          },
          {
            name: "中心主形双翼对称",
            orbits: [
              [{ cx: 50, cy: 50, r: 28, rot: pick([0, 45]), optical: false }],
              [
                swapXY({ cx: 24, cy: 50, r: 14.5, rot: 90, optical: true }),
                swapXY({ cx: 76, cy: 50, r: 14.5, rot: 270, optical: true })
              ]
            ]
          },
          {
            name: "中轴三阶韵律",
            orbits: [
              [swapXY({ cx: 50, cy: 25, r: 15, rot: 0, optical: true })],
              [{ cx: 50, cy: 50, r: 23, rot: pick([0, 45]), optical: false }],
              [swapXY({ cx: 50, cy: 75, r: 15, rot: 180, optical: true })]
            ]
          },
          {
            name: "三角鼎立交错",
            orbits: [
              [
                { cx: 50, cy: 31, r: 20.5, rot: 0, optical: false },
                { cx: 33.5, cy: 60, r: 20.5, rot: 240, optical: false },
                { cx: 66.5, cy: 60, r: 20.5, rot: 120, optical: false }
              ]
            ]
          }
        ];

      case 4:
        return [
          {
            name: "四层同心靶向构成",
            orbits: [
              [{ cx: 50, cy: 50, r: 40, rot: 0, optical: false }],
              [{ cx: 50, cy: 50, r: 30, rot: 45, optical: false }],
              [{ cx: 50, cy: 50, r: 20, rot: 180, optical: false }],
              [{ cx: 50, cy: 50, r: 10, rot: 45, optical: false }]
            ]
          },
          {
            name: "四象限对角交错",
            orbits: [
              [
                { cx: 33, cy: 33, r: 21.5, rot: 0, optical: true },
                { cx: 67, cy: 67, r: 21.5, rot: 180, optical: true }
              ],
              [
                { cx: 67, cy: 33, r: 21.5, rot: 45, optical: true },
                { cx: 33, cy: 67, r: 21.5, rot: 45, optical: true }
              ]
            ]
          },
          {
            name: "双核嵌套与双翼均衡",
            orbits: [
              [{ cx: 50, cy: 50, r: 33, rot: pick([0, 45]), optical: false }],
              [{ cx: 50, cy: 50, r: 15, rot: pick([0, 45, 180]), optical: false }],
              [
                swapXY({ cx: 22, cy: 50, r: 13.5, rot: 90, optical: true }),
                swapXY({ cx: 78, cy: 50, r: 13.5, rot: 270, optical: true })
              ]
            ]
          },
          {
            name: "十字四方放射",
            orbits: [
              [
                { cx: 50, cy: 28, r: 18.5, rot: 0, optical: false },
                { cx: 50, cy: 72, r: 18.5, rot: 180, optical: false }
              ],
              [
                { cx: 28, cy: 50, r: 18.5, rot: 270, optical: false },
                { cx: 72, cy: 50, r: 18.5, rot: 90, optical: false }
              ]
            ]
          },
          {
            name: "四宫格严谨模数",
            orbits: [
              [
                { cx: 29, cy: 29, r: 15.5, rot: 0, optical: true },
                { cx: 71, cy: 71, r: 15.5, rot: 180, optical: true }
              ],
              [
                { cx: 71, cy: 29, r: 15.5, rot: 0, optical: true },
                { cx: 29, cy: 71, r: 15.5, rot: 180, optical: true }
              ]
            ]
          },
          {
            name: "主核偏轴对称构成",
            orbits: [
              [swapXY({ cx: 42, cy: 50, r: 29, rot: 0, optical: false })],
              [swapXY({ cx: 71, cy: 50, r: 17, rot: 45, optical: false })],
              [
                swapXY({ cx: 42, cy: 23, r: 11.5, rot: 0, optical: true }),
                swapXY({ cx: 42, cy: 77, r: 11.5, rot: 180, optical: true })
              ]
            ]
          }
        ];

      case 5:
        return [
          {
            name: "十字中枢对称骨格",
            orbits: [
              [{ cx: 50, cy: 50, r: 27, rot: pick([0, 45]), optical: false }],
              [
                { cx: 50, cy: 23, r: 13.5, rot: 0, optical: true },
                { cx: 50, cy: 77, r: 13.5, rot: 180, optical: true }
              ],
              [
                { cx: 23, cy: 50, r: 13.5, rot: 270, optical: true },
                { cx: 77, cy: 50, r: 13.5, rot: 90, optical: true }
              ]
            ]
          },
          {
            name: "梅花五点正负交错",
            orbits: [
              [{ cx: 50, cy: 50, r: 28, rot: pick([0, 45]), optical: false }],
              [
                { cx: 28, cy: 28, r: 14.5, rot: 45, optical: true },
                { cx: 72, cy: 72, r: 14.5, rot: 45, optical: true }
              ],
              [
                { cx: 72, cy: 28, r: 14.5, rot: 0, optical: true },
                { cx: 28, cy: 72, r: 14.5, rot: 180, optical: true }
              ]
            ]
          },
          {
            name: "三层同心双卫对称",
            orbits: [
              [{ cx: 50, cy: 50, r: 36, rot: 0, optical: false }],
              [{ cx: 50, cy: 50, r: 23, rot: 45, optical: false }],
              [{ cx: 50, cy: 50, r: 11, rot: 0, optical: false }],
              [
                swapXY({ cx: 21, cy: 50, r: 12, rot: 90, optical: true }),
                swapXY({ cx: 79, cy: 50, r: 12, rot: 270, optical: true })
              ]
            ]
          }
        ];

      case 6:
        return [
          {
            name: "双核同心与四隅护卫",
            orbits: [
              [{ cx: 50, cy: 50, r: 34, rot: 0, optical: false }],
              [{ cx: 50, cy: 50, r: 18, rot: 45, optical: false }],
              [
                { cx: 26, cy: 26, r: 13, rot: 0, optical: true },
                { cx: 74, cy: 74, r: 13, rot: 180, optical: true }
              ],
              [
                { cx: 74, cy: 26, r: 13, rot: 0, optical: true },
                { cx: 26, cy: 74, r: 13, rot: 180, optical: true }
              ]
            ]
          },
          {
            name: "双核十字四极构成",
            orbits: [
              [{ cx: 50, cy: 50, r: 32, rot: 45, optical: false }],
              [{ cx: 50, cy: 50, r: 15, rot: 0, optical: false }],
              [
                { cx: 50, cy: 22, r: 12.5, rot: 0, optical: true },
                { cx: 50, cy: 78, r: 12.5, rot: 180, optical: true }
              ],
              [
                { cx: 22, cy: 50, r: 12.5, rot: 270, optical: true },
                { cx: 78, cy: 50, r: 12.5, rot: 90, optical: true }
              ]
            ]
          },
          {
            name: "2×3 瑞士网格阵列",
            orbits: [
              [
                swapXY({ cx: 33, cy: 25, r: 12.5, rot: 0, optical: true }),
                swapXY({ cx: 67, cy: 75, r: 12.5, rot: 180, optical: true })
              ],
              [
                swapXY({ cx: 67, cy: 25, r: 12.5, rot: 0, optical: true }),
                swapXY({ cx: 33, cy: 75, r: 12.5, rot: 180, optical: true })
              ],
              [
                swapXY({ cx: 33, cy: 50, r: 14, rot: 45, optical: true }),
                swapXY({ cx: 67, cy: 50, r: 14, rot: 45, optical: true })
              ]
            ]
          }
        ];

      case 7:
        return [
          {
            name: "三层同心与十字四极",
            orbits: [
              [{ cx: 50, cy: 50, r: 36, rot: 0, optical: false }],
              [{ cx: 50, cy: 50, r: 23, rot: 45, optical: false }],
              [{ cx: 50, cy: 50, r: 11, rot: 0, optical: false }],
              [
                { cx: 50, cy: 21, r: 12, rot: 0, optical: true },
                { cx: 50, cy: 79, r: 12, rot: 180, optical: true }
              ],
              [
                { cx: 21, cy: 50, r: 12, rot: 270, optical: true },
                { cx: 79, cy: 50, r: 12, rot: 90, optical: true }
              ]
            ]
          },
          {
            name: "中枢六芒环绕骨格",
            orbits: [
              [{ cx: 50, cy: 50, r: 24, rot: pick([0, 45]), optical: false }],
              [
                { cx: 50, cy: 23, r: 12.5, rot: 0, optical: false },
                { cx: 50, cy: 77, r: 12.5, rot: 180, optical: false }
              ],
              [
                { cx: 26.6, cy: 36.5, r: 12.5, rot: 300, optical: false },
                { cx: 73.4, cy: 63.5, r: 12.5, rot: 120, optical: false }
              ],
              [
                { cx: 73.4, cy: 36.5, r: 12.5, rot: 60, optical: false },
                { cx: 26.6, cy: 63.5, r: 12.5, rot: 240, optical: false }
              ]
            ]
          }
        ];

      case 8:
        return [
          {
            name: "八方米字放射曼陀罗",
            orbits: [
              [
                { cx: 50, cy: 24, r: 14, rot: 0, optical: false },
                { cx: 50, cy: 76, r: 14, rot: 180, optical: false }
              ],
              [
                { cx: 24, cy: 50, r: 14, rot: 270, optical: false },
                { cx: 76, cy: 50, r: 14, rot: 90, optical: false }
              ],
              [
                { cx: 30, cy: 30, r: 14, rot: 45, optical: true },
                { cx: 70, cy: 70, r: 14, rot: 45, optical: true }
              ],
              [
                { cx: 70, cy: 30, r: 14, rot: 45, optical: true },
                { cx: 30, cy: 70, r: 14, rot: 45, optical: true }
              ]
            ]
          },
          {
            name: "四核同心与四隅交错",
            orbits: [
              [{ cx: 50, cy: 50, r: 37, rot: 0, optical: false }],
              [{ cx: 50, cy: 50, r: 27, rot: 45, optical: false }],
              [{ cx: 50, cy: 50, r: 18, rot: 0, optical: false }],
              [{ cx: 50, cy: 50, r: 9, rot: 45, optical: false }],
              [
                { cx: 24, cy: 24, r: 11.5, rot: 0, optical: true },
                { cx: 76, cy: 24, r: 11.5, rot: 0, optical: true },
                { cx: 24, cy: 76, r: 11.5, rot: 180, optical: true },
                { cx: 76, cy: 76, r: 11.5, rot: 180, optical: true }
              ]
            ]
          }
        ];

      case 9:
      default:
        var rNine = pick([11.2, 14.8]); // 11.2 为独立工整九宫格，14.8 为相邻交错正负形九宫格
        return [
          {
            name: rNine > 13 ? "九宫格交错正负矩阵" : "九宫格严谨模数矩阵",
            orbits: [
              [{ cx: 50, cy: 50, r: rNine * 1.12, rot: pick([0, 45]), optical: true }],
              [
                { cx: 50, cy: 25, r: rNine, rot: 0, optical: true },
                { cx: 50, cy: 75, r: rNine, rot: 180, optical: true }
              ],
              [
                { cx: 25, cy: 50, r: rNine, rot: 270, optical: true },
                { cx: 75, cy: 50, r: rNine, rot: 90, optical: true }
              ],
              [
                { cx: 25, cy: 25, r: rNine, rot: 45, optical: true },
                { cx: 75, cy: 75, r: rNine, rot: 45, optical: true }
              ],
              [
                { cx: 75, cy: 25, r: rNine, rot: 45, optical: true },
                { cx: 25, cy: 75, r: rNine, rot: 45, optical: true }
              ]
            ]
          },
          {
            name: "中枢八星对称曼陀罗",
            orbits: [
              [{ cx: 50, cy: 50, r: 29, rot: pick([0, 45]), optical: false }],
              [
                { cx: 50, cy: 22, r: 12.5, rot: 0, optical: true },
                { cx: 50, cy: 78, r: 12.5, rot: 180, optical: true }
              ],
              [
                { cx: 22, cy: 50, r: 12.5, rot: 270, optical: true },
                { cx: 78, cy: 50, r: 12.5, rot: 90, optical: true }
              ],
              [
                { cx: 28, cy: 28, r: 11, rot: 45, optical: true },
                { cx: 72, cy: 72, r: 11, rot: 45, optical: true }
              ],
              [
                { cx: 72, cy: 28, r: 11, rot: 45, optical: true },
                { cx: 28, cy: 72, r: 11, rot: 45, optical: true }
              ]
            ]
          }
        ];
    }
  }

  /**
   * 生成单个图案格的数据对象
   * @param {Object} options
   * @param {Array<"circle"|"square"|"triangle">} options.shapes 选中的图形数组（非空）
   * @param {number} options.count 元素数量 (1..9)
   */
  function generateCellPattern(options) {
    var allowedShapes =
      options && options.shapes && options.shapes.length > 0
        ? options.shapes.slice()
        : ["circle", "square", "triangle"];
    var count = Math.max(1, Math.min(9, Number(options && options.count) || 4));

    var candidates = getArchetypesForCount(count);
    // 保留全部对称骨格以保证 16 格构成丰富多变；当只选了 2 种图形时优先使用双轨道及以上骨格确保两种图形同时呈现
    var archetype;
    if (allowedShapes.length === 2 && count >= 2) {
      var multiOrbit = candidates.filter(function (arch) {
        return arch.orbits.length >= 2;
      });
      archetype = pick(multiOrbit.length > 0 ? multiOrbit : candidates);
    } else {
      archetype = pick(candidates);
    }

    // 为每个对称轨道分配同一图形类别，保证镜像/旋转对称性
    var shuffledTypes = shuffle(allowedShapes);
    var orbitShapes = [];
    for (var i = 0; i < archetype.orbits.length; i++) {
      if (i < shuffledTypes.length) {
        orbitShapes.push(shuffledTypes[i]);
      } else {
        orbitShapes.push(pick(allowedShapes));
      }
    }
    orbitShapes = shuffle(orbitShapes);

    var elements = [];
    var subpaths = [];
    var countsByType = { circle: 0, square: 0, triangle: 0 };

    for (var o = 0; o < archetype.orbits.length; o++) {
      var shapeType = orbitShapes[o];
      var slots = archetype.orbits[o];
      // 同一轨道若是正方形，统一决定正置或 45° 菱形以保持严格对称
      var squareDiamondOverride = Math.random() < 0.45 ? 45 : 0;

      for (var s = 0; s < slots.length; s++) {
        var slot = slots[s];
        var rot = slot.rot;
        if (shapeType === "square") {
          var baseDiamond = Math.abs((slot.rot % 90) - 45) < 1 ? 45 : 0;
          rot = (baseDiamond + squareDiamondOverride) % 90;
        }
        var d = buildShapeSubpath(
          shapeType,
          slot.cx,
          slot.cy,
          slot.r,
          rot,
          Boolean(slot.optical)
        );
        subpaths.push(d);
        countsByType[shapeType] = (countsByType[shapeType] || 0) + 1;
        elements.push({
          type: shapeType,
          cx: slot.cx,
          cy: slot.cy,
          r: slot.r,
          rot: rot
        });
      }
    }

    // 组装图形摘要文本（例如：“圆形×2 · 正方形×2｜四象限对角交错”）
    var summaryParts = [];
    ["circle", "square", "triangle"].forEach(function (t) {
      if (countsByType[t] > 0) {
        summaryParts.push(SHAPE_NAMES[t] + "×" + countsByType[t]);
      }
    });

    return {
      archetypeName: archetype.name,
      count: count,
      shapesUsed: allowedShapes.slice(),
      countsByType: countsByType,
      elements: elements,
      compoundPath: subpaths.join(" "),
      summary: summaryParts.join(" · ") + " ｜ " + archetype.name
    };
  }

  /**
   * 根据行列位置与交错模式计算某格是否为黑底
   * @param {number} index 0..15
   * @param {"checker"|"checker-inv"|"stripe"} groundMode
   */
  function isCellBlackGround(index, groundMode) {
    var row = Math.floor(index / 4);
    var col = index % 4;
    if (groundMode === "checker-inv") {
      return (row + col) % 2 === 0;
    }
    if (groundMode === "stripe") {
      return col % 2 === 1;
    }
    // 默认标准棋盘黑白交错：左上角白底黑形，相邻格黑底白形
    return (row + col) % 2 === 1;
  }

  global.PatternGenerator = {
    SHAPE_NAMES: SHAPE_NAMES,
    generateCellPattern: generateCellPattern,
    isCellBlackGround: isCellBlackGround
  };
})(window);
