# Personal Portfolio

一个静态个人作品集网站，汇集多个 Web 小应用、交互游戏与工具演示。项目采用纯 HTML / CSS / JavaScript 编写，无需构建工具，可直接在浏览器中打开或通过本地静态服务器访问。

主页标题为「个人电子垃圾」，以项目卡片形式展示各子项目，并配有可交互的 Canvas 无限网格背景与多套主题切换。

## 主要特性

- **作品集首页**：按工具、游戏和动画筛选卡片，支持随机进入一个项目，自动统计项目总数、标签与分类数量；卡片支持 3D 透视倾斜、聚光灯、邻近感知流光边框、磁吸按钮与点击涟漪
- **主题系统**：内置 4 套整体主题方案（经典四色、暖金幻紫、森境霓虹、红黄蓝绿），每套含 4 个子主题，支持右上角一键切换整体方案与快捷键 `1`–`4` 切换子主题，偏好持久化保存至本地
- **Canvas 背景与生命游戏**：主页嵌入可拖动的无限网格 Canvas；进入探索模式后解锁无界康威生命游戏（主题色联动、主页/探索双向方块保留、6 套规则 + 四色阵营开关、左键绘制/擦除、中键平移、滚轮/双指缩放）
- **四象限画布**：左上是个人信息（支持自定义图标与互动头像），右上是可交互自动俄罗斯方块，左下是可交互 12×12 自动贪吃蛇，右下是随机主题方块背景。资料和游戏跟随网格移动，首页标题和项目卡片保持页面布局
- **独立子项目**：站内项目各有 `index.html` 入口，卡片也可链接到外部项目
- **响应式布局**：移动端友好，适配常见现代浏览器
- **模块化架构**：JavaScript 采用模块化设计，代码结构清晰，易于维护和扩展

## 子项目一览

| 项目 | 类型 | 路径 | 简介 |
|------|------|------|------|
| ABC 交互应用 | Tool | [projects/ABC/](projects/ABC/) | 查询英文缩写与网络用语，基于 Vue.js |
| ClickHere 游戏 | Game | [projects/ClickHere/](projects/ClickHere/) | 点击反应游戏，含音效与动画 |
| PinkBang 特效 | Animation | [projects/PinkBang/](projects/PinkBang/) | CSS 动画与粒子特效 |
| 计数器应用 | Game | [projects/counter/](projects/counter/) | 数字小球数量判断游戏，连接外部 API |
| CPS 测试器 | Tool | [projects/cps/](projects/cps/) | 点击速度（CPS）测试与统计 |
| 打字练习 | Tool | [projects/typing/](projects/typing/) | 在线打字练习工具，支持预设与自定义文本模式、可视化键位提示、计时与最快记录统计 |
| 错误选择 | Game | [projects/error-choice/](projects/error-choice/) | 交互式选择后果演示 |
| 收藏夹样式 | Tool | [projects/favorites-style/](projects/favorites-style/) | 浏览器书签美化样式工具，支持文件上传与查看 |
| 圆周率记忆游戏 | Game | [projects/pi-memory/](projects/pi-memory/) | 圆周率背诵练习 |
| 膨胀圆圈挑战 | Game | [projects/fill-ring/](projects/fill-ring/) | 高难度反应力 Canvas 游戏 |
| 2D 挖矿世界 | Game | [projects/2d-miner-game/](projects/2d-miner-game/) | 像素风 2D 挖矿游戏，支持挖掘建造、合成镐子、自动存档与触屏操作 |
| 自动贪吃蛇 | Animation | [projects/AI-sanke/](projects/AI-sanke/) | 20×20 网格每日种子全局最优满屏推演，支持倍速回放、图层切换与黑白主题 |
| 无限交互网格 | Tool | [projects/grid-painting/](projects/grid-painting/) | 可无限平移缩放的交互网格画布，点击高亮线条与斜对角 |
| 彩色模糊背景 | Animation | [projects/colorful-blur-bg/](projects/colorful-blur-bg/) | 基于 Canvas 的彩色模糊背景动画 |
| 动力网格 | Animation | [projects/kinetic-grid/](projects/kinetic-grid/) | 基于物理模拟的交互式网格展示，响应指针移动与波纹扰动 |
| 几何艺术生成器 | Tool | [projects/geometric-generator/](projects/geometric-generator/) | 基于 4×4 网格的黑白几何构成生成艺术工具，支持逐格/随机生成、锁定与 SVG/PNG 导出 |
| Color Blind Runner | Game | [game.jlands.cn](https://game.jlands.cn) | 基于颜色可见性规则的多人在线生存游戏 |
| 双色争夺战 | Game | [game2.jlands.cn](https://game2.jlands.cn) | 在线双人颜色翻转对战 |
| 装甲前线 | Game | [fun.jlands.cn](https://fun.jlands.cn) | 多人合作坦克游戏，支持四款战车、随机关卡与移动端 |
| 多人第一人称射击游戏 | Game | [sh.jlands.cn:5174](http://sh.jlands.cn:5174/) | 基于 Three.js 与 WebSocket 的多人第一人称射击游戏，支持实时对战与团队合作 |

### 项目分类

点击首页介绍下方的箭头可跳到项目分类。分类由 [js/projects-data.js](js/projects-data.js) 中的 `type` 生成，切换时会更新数量并播放卡片过渡动画。系统启用「减少动态效果」时会省略动画。

点击「随机项目」会从全部项目中抽取一个，抽取范围独立于当前筛选。站内项目在当前标签页打开，外部项目在新标签页打开。

旧版本实现保存在 [old/](old/) 目录下，包含早期迭代和实验性功能。

## 技术栈

| 类别 | 说明 |
|------|------|
| 前端核心 | HTML5、CSS3（Flexbox / Grid、CSS 自定义属性）、ES6+ Vanilla JavaScript、Web Worker |
| 框架 / 样式 | Vue.js 2.x（仅 ABC 项目使用本地 `vue.min.js`）、Tailwind CSS（打字练习使用预编译本地 `styles.css`，错误选择使用 CDN） |
| Canvas | HTML5 Canvas API（背景网格、游戏渲染） |
| 音频 | HTML5 Audio API（`.ogg` 格式音效） |
| 存储 | LocalStorage（主题偏好、游戏数据持久化） |
| 构建 | 无需构建工具，纯静态站点 |
| 浏览器兼容 | 现代浏览器（Chrome、Firefox、Safari、Edge） |

### 架构设计

- **模块化 JavaScript**：采用控制器模式，核心模块包括：
  - `ThemeManager` / `ThemeSystemController` / `HomepageThemeAdapter`：主题管理、持久化与主页/画布联动
  - `CanvasBackgroundController`：四象限 Canvas 网格背景、镜头导航与交互控制
  - `CanvasGames` / `canvas-snake-worker.js`：画布内自动贪吃蛇（含后台 Worker 推演）与自动俄罗斯方块
  - `CanvasProfile` / `profile-config.js`：个人资料配置与画布内个人信息面板渲染
  - `ProjectDisplayController`：项目卡片、分类筛选、统计与随机跳转
  - `HomepageController`：主页统一初始化与快捷键管理
- **主题系统**：基于 CSS 自定义属性（CSS Variables）切换站点与画布配色
- **响应式设计**：使用媒体查询和相对单位，适配多种屏幕尺寸

### 外部依赖

- ABC 缩写查询：`https://lab.magiconch.com/nbnhhsh/`（脚本 `nbnhhsh.user.js`）
- Counter 游戏后端：`https://api.jlands.cn/counter/`
- 错误选择界面：`https://cdn.tailwindcss.com`（Tailwind CSS CDN）

## 快速开始

### 在线访问

访问 [items.jlands.cn](https://items.jlands.cn) 查看在线演示。

### 首页画布与个人信息配置

默认视图由右下象限占满，隐藏中心线。鼠标经过网格时随机生成主题方块，点击方块切换对应主题。拖动画布时，首页标题、统计和项目卡片保持在页面布局中。点击角落按钮进入资料或游戏区域时，首页内容暂时隐藏，返回首页时恢复显示。

原点右下 `(0, 0)` 前往关于我，左上 `(-1, -1)` 返回首页，右上 `(0, -1)` 前往贪吃蛇，左下 `(-1, 0)` 前往俄罗斯方块。四个导航按钮带平移动画。资料和游戏的文字及按钮位于项目卡片后方。普通视图保持原始比例，滚轮用于滚动首页项目列表。进入探索模式后可缩放画布。

点击左下「探索画布」进入探索模式，可使用底部菜单查看全景或定位各区，并解锁**无界康威生命游戏**：细胞颜色自动跟随当前整体主题方案的 4 个子主题色，进网页时在主页随机生成的主题方块会直接保留进入生命游戏，生命游戏绘制和演化出的所有方块也会在退出探索模式时保留回主页网格（可继续点击消去并切换对应主题）。支持选择当前主题 4 色或随机色共 5 种画笔，**左键拖动空白格连续绘制**、**左键拖动已有方块连续擦除**、**中键拖动平移**、**滚轮或双指缩放**，且**取消方块数量限制**。左上角控制面板提供开始/暂停（支持 `Space` 快捷键）、下一步（`.` / `→`）、减速/加速（`1/s`–`60/s`）、重置、规则切换、**四色阵营开关**及实时四色阵营占比条；内置默认**经典生命（B3/S23，关闭阵营模式时全色通用、新生随机着色）**，以及高生命（`B36/S23`）、昼夜对称（`B3678/S34678`）、爆炸种子（`B2/S`）、迷宫生长（`B3/S12345`）、分形复制（`B1357/S1357`）共 6 套规则。开启**四色阵营**开关后，所有规则均将 4 种主题色视为不同阵营，新生细胞按周围多个活邻居中的多数色决定（平局时在并列最多的邻居颜色中随机决定）。「关于我」位于左上象限，右边缘和下边缘距中心线各两格。「返回首页」、原点返回按钮或 `Esc` 会退出探索模式并暂停生命游戏，以动画恢复默认视图。

返回默认视图会定位到首页介绍顶部。左下贪吃蛇棋盘为 12×12，右边距纵轴两格、上边距横轴两格。右上俄罗斯方块为 10×16，左边距纵轴两格、下边距横轴两格。两款游戏下方均有本局重置、关于我、另一款游戏和返回首页按钮，位置与棋盘一起平移和缩放。

个人信息由仓库中的 [js/profile-config.js](js/profile-config.js) 配置，修改后随站点发布，所有访客读取同一份配置。支持名字、标题、介绍、所在地、头像及媒体/联系方式图标链接；页面不再提供资料编辑或本地保存表单。这是静态站点的源配置文件，无需另建后台服务，配置中不要放密码或私密令牌。

当前资料为 AckerLi，`birthDate: '2004-11-16'` 按上海时区的当前日期自动计算周岁，并在生日更新。`links` 已配置哔哩哔哩、网易云音乐、QQ、邮箱、GitHub 五个图标链接；其中 `bilibili`、`netease`、`qq`、`github` 自动使用 `assets/icons/` 下的矢量图标并随当前主题着色（也支持在 `icon` 中直接填写站内图标路径），其余内置图标键包括 `mail`、`link`、`phone`、`wechat`、`video`；空链接自动隐藏。`avatar` 可填写站内图片路径或 HTTP(S) 图片地址；留空显示名字缩写。

当前头像使用 `assets/profile.jpg`。鼠标移动时轻微倾斜，点击、触摸或通过 Enter / Space 激活时轻摇。系统启用「减少动态效果」时停止这些运动。图片无法加载时保留名字缩写。

贪吃蛇采用动态哈密顿环变形（Double-2×2 拼接）、跳过空环回收与松弛度感知的 Cycle-DAG 多策略最短路算法，在保证吃满全部 144 格的同时显著降低总步数。Worker 后台试算 12 条不同拓扑与权重的完整获胜候选，选择总步数最少的一条播放；棋盘标题旁标注「✦ 可交互」并在底部提供操作提示。点击贪吃蛇棋盘任意未被蛇身占用的空格（支持任意次数），即可将当前食物移动到点击位置，贪吃蛇会实时重新规划路线去吃新位置的食物。

控制台可执行 `canvasSnakeDebug.newSeed()` 生成新种子，执行 `canvasSnakeDebug.restart('某个种子')` 复现路线，读取 `canvasSnakeDebug.seed` 查看当前种子。贪吃蛇标题下显示尺寸、当前得分与交互提示，棋盘下方「重置」每次生成新种子并重新计算路线。Worker 不可用时降级为实时安全寻路。自动俄罗斯方块同样标注「✦ 可交互」：点击紧邻已有方块（上下左右四邻域）的空白位置即可添加一个方块（支持任意次数），悬停可预览落块与整行消除高亮；填满一整行会立即触发消行并计入消行数与得分。「重置」会清空棋盘、分数和消行数，保持自动落子、消行及重开。

### 本地运行

#### 方式一：直接打开（基础功能）

在文件管理器中双击根目录的 `index.html`，或在命令行中执行：

```powershell
# Windows PowerShell
start index.html
```

> **注意**：部分功能（如跨域请求）在 `file://` 协议下可能受限。

#### 方式二：本地静态服务器（推荐）

使用静态服务器可以完整体验所有功能：

```powershell
# Python 3
python -m http.server 8000

# Node.js (需安装 http-server)
npx http-server -p 8000

# PHP
php -S localhost:8000
```

然后访问 [http://localhost:8000](http://localhost:8000)

### 主题切换

- **整体主题方案切换**：点击右上角方案切换按钮，可在 4 套整体主题配置之间切换（偏好持久化至本地）：
  1. **经典四色**（`js/theme-config.js`）：浅色 / 深色 / 粉色 / 蓝色
  2. **暖金幻紫**（`js/theme-config-2.js`）：暖白 / 黑金 / 幻紫 / 深海
  3. **森境霓虹**（`js/theme-config-3.js`）：森林绿 / 暮夜紫 / 暖阳橙 / 赛博霓虹
  4. **红黄蓝绿**（`js/theme-config-4.js`）：绯红 / 琥珀黄 / 蔚海蓝 / 翡翠绿
- **子主题切换**：按键盘数字键 `1`–`4`、点击右上角 4 个色块按钮，或在主页点击对应颜色的画布方块即可切换当前方案下的子主题

### Canvas 背景操作

- **拖拽**：按住鼠标左键拖动网格
- **缩放**：在探索模式下使用滚轮或双指缩放
- **返回**：通过「返回首页」或 `Esc` 恢复默认视图

## 项目结构

```
Personal-Portfolio/
├── index.html                          # 作品集主页入口
├── canvas.html                         # Canvas 无限网格独立演示页
├── DEPLOYMENT.md                       # 云服务器（Nginx）部署说明
├── assets/                             # 站点样式与静态资源
│   ├── homepage.css                    # 主页布局、主题栏、分类与项目卡片动效样式
│   ├── canvas-world.css                # 四象限画布、资料面板、游戏控制与生命游戏面板样式
│   ├── icons/                          # 个人资料底部社交图标（Bilibili / 网易云 / QQ / GitHub）
│   ├── profile.jpg                     # 个人信息头像
│   ├── favicon.svg                     # 站点图标
│   └── favicon.png
├── js/                                 # 核心 JavaScript 模块
│   ├── theme-config.js                 # 整体主题方案 1：经典四色（浅色 / 深色 / 粉色 / 蓝色）
│   ├── theme-config-2.js               # 整体主题方案 2：暖金幻紫
│   ├── theme-config-3.js               # 整体主题方案 3：森境霓虹
│   ├── theme-config-4.js               # 整体主题方案 4：红黄蓝绿
│   ├── theme-manager.js                # 主题与整体方案管理及持久化逻辑
│   ├── theme-system-controller.js      # 主题系统控制器
│   ├── homepage-theme-adapter.js       # 主页主题适配器
│   ├── canvas-background-controller.js # 四象限 Canvas 背景交互控制
│   ├── canvas-games.js                 # 画布自动贪吃蛇与俄罗斯方块逻辑
│   ├── canvas-life.js                  # 探索模式康威生命游戏引擎（无上限多规则/四色阵营）
│   ├── canvas-snake-worker.js          # 贪吃蛇候选路径后台计算 Worker
│   ├── profile-config.js               # 个人信息静态配置
│   ├── canvas-profile.js               # 画布内个人信息面板渲染与交互
│   ├── projects-data.js                # 子项目元数据配置
│   ├── project-display-controller.js   # 项目卡片、分类筛选和随机跳转
│   ├── homepage-controller.js          # 主页总控制器（初始化入口）
│   └── site-meta.js                    # 站点元信息
├── projects/                           # 站内子项目目录
│   ├── 2d-miner-game/                  # 像素风 2D 挖矿世界
│   │   ├── index.html
│   │   ├── style.css
│   │   └── game.js
│   ├── ABC/                            # 缩写查询工具
│   │   ├── index.html
│   │   └── js/
│   │       ├── script.js
│   │       └── vue.min.js
│   ├── AI-sanke/                       # 20×20 自动贪吃蛇最优满屏推演
│   │   ├── index.html
│   │   ├── app.js
│   │   ├── solver.js
│   │   ├── styles.css
│   │   └── serve.ps1
│   ├── ClickHere/                      # 点击反应游戏
│   │   ├── index.html
│   │   └── audio/
│   ├── colorful-blur-bg/               # 彩色模糊背景动画
│   │   └── index.html
│   ├── counter/                        # 计数器游戏
│   │   ├── index.html
│   │   └── script.js
│   ├── cps/                            # CPS 测试器
│   │   └── index.html
│   ├── error-choice/                   # 错误选择交互游戏
│   │   └── index.html
│   ├── favorites-style/                # 书签样式工具
│   │   ├── index.html                  # 上传界面
│   │   ├── viewer.html                 # 查看器界面
│   │   ├── css/
│   │   └── js/
│   │       ├── favorites-script.js     # 核心脚本
│   │       ├── favorites-storage.js    # 存储管理
│   │       ├── favorites-upload.js     # 文件上传
│   │       └── favorites-viewer.js     # 查看器逻辑
│   ├── fill-ring/                      # 膨胀圆圈挑战
│   │   └── index.html
│   ├── geometric-generator/            # 4×4 黑白几何艺术生成器
│   │   ├── index.html
│   │   ├── app.js
│   │   ├── generator.js
│   │   └── styles.css
│   ├── grid-painting/                  # 无限交互网格画布
│   │   └── index.html
│   ├── kinetic-grid/                   # 物理模拟动力网格
│   │   ├── index.html
│   │   ├── vertical-lines.html
│   │   └── white-squares.html
│   ├── pi-memory/                      # 圆周率记忆游戏
│   │   └── index.html
│   ├── PinkBang/                       # CSS 动画与粒子特效
│   │   └── index.html
│   └── typing/                         # 打字练习工具
│       ├── index.html
│       ├── typing.js
│       ├── presets.js
│       ├── styles.css
│       └── tailwind.css
└── old/                                # 旧版本备份
    ├── index.html                      # 旧版主页
    ├── ABC/
    ├── ClickHere/
    ├── ClickHere2/
    ├── counter/
    │   └── server/                     # Node.js 后端实现（已废弃）
    ├── cps/
    ├── error-choice/
    ├── oss/
    ├── PinkBang/
    └── typing/
```

### 关键文件说明

- **`index.html`**：主页入口，加载外部样式表与核心脚本模块
- **`assets/homepage.css`**：主页布局、主题切换栏、分类筛选与项目卡片 3D/流光交互样式
- **`assets/canvas-world.css`**：四象限画布、导航按钮、探索菜单、资料面板与康威生命游戏控制栏样式
- **`assets/icons/`**：个人资料底部社交图标资源（SVG/PNG）
- **`js/homepage-controller.js`**：主页初始化总控，协调主题、Canvas、项目展示与快捷键模块
- **`js/canvas-background-controller.js`**：四象限网格渲染、视角动画、探索模式生命游戏交互及游戏/资料面板同步
- **`js/canvas-games.js` / `js/canvas-snake-worker.js`**：画布内可交互自动贪吃蛇与自动俄罗斯方块实现
- **`js/canvas-life.js`**：无界康威生命游戏引擎（6 套规则 + 四色阵营多数决开关）
- **`js/profile-config.js` / `js/canvas-profile.js`**：个人资料配置与「关于我」面板渲染
- **`js/projects-data.js`**：维护所有站内及外部子项目的元数据（名称、分类、路径/外链、描述、标签、图标）
- **`js/theme-config.js` / `theme-config-2.js` / `theme-config-3.js` / `theme-config-4.js`**：4 套整体主题方案（经典四色、暖金幻紫、森境霓虹、红黄蓝绿）
- **`projects/*/index.html`**：各站内子项目的独立入口

### 子项目开发约定

每个子项目遵循统一结构，便于维护和扩展：

```
projects/project-name/
├── index.html          # 项目入口页面
├── js/                 # JavaScript 脚本
│   └── script.js       # 主逻辑文件
├── css/                # 样式表（可选，或内嵌在 HTML）
│   └── style.css
└── audio/              # 音效资源（可选）
    └── *.ogg           # 音频文件
```

**添加新项目的步骤：**

1. 在 `projects/` 目录下创建新的项目文件夹
2. 创建 `index.html` 作为入口文件
3. 在 `js/projects-data.js` 中添加项目元数据：
   ```javascript
   {
     name: 'project-name',
     title: '项目名称',
     type: 'Tool',
     folder: 'projects/project-name',
     description: '项目简介',
     tags: ['标签1', '标签2'],
     icon: '🧩'
   }
   ```
4. 外部项目可填写 `url` 作为入口。刷新主页即可看到新项目卡片，新项目会加入分类和随机抽取范围

## 开发指南

### 开发环境要求

- 现代浏览器（Chrome 90+、Firefox 88+、Safari 14+、Edge 90+）
- 文本编辑器或 IDE（推荐 VS Code）
- 可选：Python / Node.js / PHP（用于本地服务器）

### 开发流程

1. **克隆仓库**（或直接编辑文件）
   ```powershell
   git clone <repository-url>
   cd Personal-Portfolio
   ```

2. **启动本地服务器**
   ```powershell
   python -m http.server 8000
   ```

3. **编辑代码**
   - 修改 HTML / CSS / JavaScript 文件
   - 无需编译或构建步骤

4. **刷新浏览器**查看效果

5. **提交更改**
   ```powershell
   git add .
   git commit -m "描述更改内容"
   git push
   ```

### 代码风格指南

- **命名规范**：
  - 文件名：小写字母，连字符分隔（`theme-manager.js`）
  - 类名：大驼峰（`ThemeManager`）
  - 函数/变量：小驼峰（`getCurrentTheme`）
  - 常量：大写下划线（`DEFAULT_THEME`）
- **注释**：使用中文注释，关键逻辑必须添加说明
- **缩进**：2 个空格（JavaScript）或 4 个空格（HTML）
- **代码组织**：单一职责原则，模块间低耦合

### 主题开发

修改或添加主题需编辑 `js/theme-config.js` 中的 `THEME_CONFIG` 与 `THEME_KEYS`，并在 `index.html` 中添加对应的主题按钮样式与入口：

```javascript
const THEME_CONFIG = {
  // ... 现有主题
  newTheme: {
    canvas: {
      bgColor: '#f7f7f7',
      lineColor: '#e0e0e0',
      axisColor: '#bbbbbb',
      highlightColor: '#000000',
      blockColor: '#ffffff',
      highlightOpacity: 0.1
    },
    homepage: {
      bodyBg: 'linear-gradient(135deg, #f8f9fa 0%, #e9ecef 100%)',
      textColor: '#212529',
      cardBg: 'rgba(255, 255, 255, 0.95)',
      cardBorder: 'rgba(0, 0, 0, 0.1)',
      accentColor: '#6c757d',
      shadowColor: 'rgba(0, 0, 0, 0.4)',
      statColor: '#212529',
      linkBg: 'linear-gradient(135deg, #667eea, #764ba2)',
      linkShadow: 'rgba(102, 126, 234, 0.3)'
    }
  }
};

const THEME_KEYS = ['light', 'dark', 'pink', 'blue', 'newTheme'];
```

### 调试技巧

- 使用浏览器开发者工具（F12）
- 检查 Console 输出的错误信息
- 使用 `debugger` 语句设置断点
- 检查 Network 面板查看 API 请求状态

## 部署

### 静态站点托管

项目是纯静态网站，可以部署到任何支持静态内容的平台：

- **GitHub Pages**：推送到 `gh-pages` 分支或配置 `main` 分支
- **Netlify / Vercel**：连接 Git 仓库自动部署
- **传统服务器 / 云服务器**：上传所有文件到 Web 服务器根目录，详细 Ubuntu / Debian + Nginx 配置见 [DEPLOYMENT.md](DEPLOYMENT.md)
- **对象存储**：阿里云 OSS、腾讯云 COS、AWS S3 等

### 部署注意事项

1. 确保 `index.html` 在根目录
2. 所有资源路径使用相对路径
3. 配置 CORS 策略（如果使用外部 API）
4. 建议启用 HTTPS
5. 设置适当的缓存策略（静态资源可长期缓存）

### 示例：GitHub Pages 部署

```powershell
# 推送到 gh-pages 分支
git checkout -b gh-pages
git push origin gh-pages

# 或配置 GitHub 仓库设置使用 main 分支
```

然后在 GitHub 仓库的 Settings → Pages 中启用站点。

## 性能优化建议

- **资源优化**：
  - 压缩 CSS/JS 文件（可选，当前为可读性保持未压缩）
  - 优化图片大小和格式
  - 使用 WebP 格式替代 PNG/JPG
- **加载优化**：
  - 使用 `defer` 或 `async` 加载非关键脚本
  - 实现懒加载（图片、项目卡片）
  - 减少首屏渲染时间
- **缓存策略**：
  - 设置静态资源的 Cache-Control 头
  - 使用浏览器缓存和 Service Worker
- **CDN 加速**：
  - 将静态资源托管到 CDN
  - 使用 CDN 加载第三方库

## 浏览器兼容性

| 浏览器 | 最低版本 | 备注 |
|--------|----------|------|
| Chrome | 90+ | 完全支持 |
| Firefox | 88+ | 完全支持 |
| Safari | 14+ | 完全支持 |
| Edge | 90+ | 完全支持 |
| 移动浏览器 | 现代版本 | 响应式布局 |

**所需特性：**
- CSS Grid / Flexbox
- CSS 自定义属性（CSS Variables）
- ES6+ JavaScript（箭头函数、类、模板字符串等）
- LocalStorage API
- Canvas API
- Fetch API

## 常见问题

### Q: 为什么某些项目链接无法访问？

A: 可能是以下原因：
- 项目文件不存在或路径错误
- 浏览器安全策略限制（使用本地服务器而非 `file://` 协议）
- `projects-data.js` 中的外部 `url` 已失效

### Q: 主题切换后刷新页面主题丢失？

A: 主题偏好保存在 LocalStorage 中，请检查：
- 浏览器是否启用了 LocalStorage
- 是否在隐私模式下浏览（隐私模式下 LocalStorage 可能受限）

### Q: Canvas 背景不显示或卡顿？

A: 可能的原因：
- 浏览器不支持 Canvas API
- 设备性能不足（可以在代码中调整网格密度）
- 浏览器硬件加速未启用

### Q: 如何添加新的主题？

A: 编辑 `js/theme-config.js`，在 `THEME_CONFIG` 对象中添加主题配色并把键名加入 `THEME_KEYS` 数组，然后在 `index.html` 中补充对应的主题切换按钮样式。

### Q: 子项目可以单独运行吗？

A: 可以。每个子项目都是独立的，可以直接打开其 `index.html` 文件运行。

## 贡献指南

欢迎贡献！以下是一些贡献方式：

### 报告问题

- 使用 GitHub Issues 报告 bug
- 提供详细的重现步骤
- 附上截图或错误信息

### 提交改进

1. Fork 本仓库
2. 创建特性分支（`git checkout -b feature/amazing-feature`）
3. 提交更改（`git commit -m '添加某个功能'`）
4. 推送到分支（`git push origin feature/amazing-feature`）
5. 发起 Pull Request

### 改进方向

- ✨ 新的子项目或工具
- 🎨 样式优化和视觉改进
- ♿ 可访问性增强（键盘导航、屏幕阅读器支持）
- 🚀 性能优化
- 📝 文档完善
- 🐛 Bug 修复
- 🧪 添加测试
- 🌐 国际化支持

### 代码审查标准

- 遵循项目现有代码风格
- 添加必要的注释
- 确保在多个浏览器中测试
- 不引入不必要的外部依赖
- 保持向后兼容性

## 许可证

本项目目前未指定许可证。如需使用或分发，请联系作者获取授权。

## 致谢

- **Vue.js**：ABC 项目使用的 MVVM 框架
- **外部 API**：感谢提供缩写查询和计数器游戏服务的 API
- **开源社区**：所有贡献者和使用者的反馈和支持

## 联系方式

- **网站**：[items.jlands.cn](https://items.jlands.cn)
- **作者**：AckerLi
- **年份**：2025–2028

---

**Copyright © 2028 Jlands. All rights reserved.**

如有任何问题或建议，欢迎通过 GitHub Issues 联系。
