/**
 * 项目数据配置
 * 包含所有项目的基本信息和元数据
 */

const PROJECTS_DATA = [
    {
        name: 'ABC',
        title: 'ABC 交互应用',
        type: 'Tool',
        description: '这是一个专门用于查询英文缩写和网络用语含义的Web应用工具，采用现代化的界面设计和交互体验。',
        tags: ['Vue.js', 'JavaScript', 'CSS3','API'],
        icon: 'A',
        folder: 'projects/ABC'
    },
    {
        name: 'ClickHere',
        title: 'ClickHere 游戏',
        type: 'Game',
        description: '一个有趣的点击游戏，包含音效和动画效果，测试你的反应速度和准确性。',
        tags: ['HTML5', 'CSS3', 'Audio'],
        icon: '🎮',
        folder: 'projects/ClickHere'
    },
    {
        name: 'PinkBang',
        title: 'PinkBang 特效',
        type: 'Animation',
        description: '炫酷的视觉特效展示，使用纯CSS3实现的动画效果和粒子系统。',
        tags: ['CSS3', 'Animation', 'Effects'],
        icon: '💥',
        folder: 'projects/PinkBang'
    },
    {
        name: 'Counter',
        title: '计数器应用',
        type: 'Game',
        description: '是一个基于 Web 的数字小球判断游戏，玩家需要快速准确地判断屏幕上显示的小球数量。',
        tags: ['Node.js', 'Express', 'JavaScript','MongoDB'],
        icon: '📊',
        folder: 'projects/counter'
    },
    {
        name: 'CPS',
        title: 'CPS 测试器',
        type: 'Tool',
        description: '点击速度测试工具，精确测量每秒点击次数，提供详细的统计数据。',
        tags: ['JavaScript', 'Performance', 'Testing'],
        icon: '⚡',
        folder: 'projects/cps'
    },
    {
        name: 'Typing',
        title: '打字练习',
        type: 'Tool',
        description: '在线打字练习工具，帮助提高打字速度和准确性，支持多种练习模式。',
        tags: ['JavaScript', 'Education', 'Tailwind CSS'],
        icon: '⌨️',
        folder: 'projects/typing'
    },
    {
        name: 'Error Choice',
        title: '错误选择',
        type: 'Game',
        description: '交互式选择游戏，通过有趣的方式展示不同选择的后果。',
        tags: ['AI','HTML5', 'JavaScript', 'Interactive'],
        icon: '❓',
        folder: 'projects/error-choice'
    },
    {
        name: 'Favorites Style',
        title: '收藏夹样式',
        type: 'Tool',
        description: '美化浏览器收藏夹的样式工具，提供现代化的书签管理界面。',
        tags: ['AI','CSS3', 'Bookmarks', 'Styling'],
        icon: '⭐',
        folder: 'projects/favorites-style'
    },
    {
        name: 'Pi Memory',
        title: '圆周率记忆游戏',
        type: 'Game',
        description: '一款挑战记忆力的游戏，玩家需要记住圆周率，通过不断练习记忆更多数字。',
        tags: ['AI','Memory', 'Game', 'JavaScript'],
        icon: 'π',
        folder: 'projects/pi-memory'
    },
    {
        name: 'Expanding Circle Challenge',
        title: '膨胀圆圈挑战',
        type: 'Game',
        description: '一款极高难度的反应力挑战游戏。玩家需要根据中心颜色的切换快速反应按住对应的键来填充圆圈。',
        tags: ['AI','Canvas', 'Game Loop', 'Reaction'],
        icon: '⭕',
        folder: 'projects/fill-ring'
    },
    {
        name: '2D Miner Game',
        title: '2D 挖矿世界',
        type: 'Game',
        description: '像素风 2D 挖矿游戏，挖掘方块、合成镐子、探索地下世界。',
        tags: ['AI', 'Canvas', 'Game', 'Pixel'],
        icon: '⛏️',
        folder: 'projects/2d-miner-game'
    },
    {
        name: 'AI Snake',
        title: '自动贪吃蛇',
        type: 'Animation',
        description: 'AI 自动寻路贪吃蛇，20×20 网格自动运行。',
        tags: ['AI', 'Canvas', 'JavaScript', 'Algorithm'],
        icon: '🐍',
        folder: 'projects/AI-sanke'
    },
    {
        name: 'Infinite Grid',
        title: '无限交互网格',
        type: 'Tool',
        description: '可无限平移缩放的交互网格画布，点击高亮线条与斜对角。',
        tags: ['AI','Canvas', 'Interactive', 'Infinite Grid'],
        icon: '🔲',
        folder: 'projects/grid-painting'
    },
    {
        name: 'Colorful Blur BG',
        title: '彩色模糊背景',
        type: 'Animation',
        description: '基于 Canvas 的彩色模糊背景动画。',
        tags: ['AI','Canvas', 'Animation', 'Blur'],
        icon: '🌈',
        folder: 'projects/colorful-blur-bg'
    },
    {
        name: 'kinetic grid',
        title: '动力网格',
        type: 'Animation',
        description: '一个基于物理模拟的交互式网格展示。',
        tags: ['AI','Canvas', 'Physics', 'Interactive'],
        icon: '⚙️',
        folder: 'projects/kinetic-grid'
    },
    {
        name: '4x4 Geometric Art Generator',
        title: '几何艺术生成器',
        type: 'Tool',
        description: '一个基于 4x4 网格的几何艺术生成器，用户可以随机生成或自定义几何图案。',
        tags: ['AI','Canvas', 'Art', 'Generator'],
        icon: '🎨',
        folder: 'projects/geometric-generator'
    },
    {
        name: 'Color Blind Runner',
        title: 'Color Blind Runner',
        type: 'Game',
        description: '一个基于颜色可见性规则的多人在线生存游戏。玩家只能看到特定颜色的障碍物，需要通过协作和沟通来躲避障碍、争取更长的生存时间。',
        tags: ['AI', 'TypeScript', 'WebSocket', 'Canvas', 'Multiplayer'],
        icon: '🎯',
        folder: 'blind-line-game',
        url: 'https://game.jlands.cn'
    },
    {
        name: 'ColorSiege',
        title: '双色争夺战',
        type: 'Game',
        description: '基于 Node.js 的在线双人对战网页游戏。蓝粉双方都可点击任意小球翻转颜色,当 8 个球全部变为同一颜色时该方获胜。',
        tags: ['AI', 'Node.js', 'Express', 'Socket.IO', 'JavaScript', 'Multiplayer'],
        icon: '🔵',
        folder: 'color-siege-game',
        url: 'https://game2.jlands.cn'
    },
    {
        name: 'TankFight',
        title: '装甲前线',
        type: 'Game',
        description: '基于 Node.js 的在线多人坦克大战，支持四款战车、随机关卡、道具补给与精英 Boss，最多四人合作闯关并适配移动端。',
        tags: ['AI', 'Node.js', 'HTML Canvas', 'JavaScript', 'Multiplayer', 'Mobile'],
        icon: '🪖',
        folder: 'tank-fight',
        url: 'https://fun.jlands.cn'
    },
    {
        name: 'Multiplayer FPS Game',
        title: '多人第一人称射击游戏',
        type: 'Game',
        description: '基于 Web 的多人第一人称射击游戏，支持实时对战和团队合作。',
        tags: ['AI', 'Three.js', 'WebSocket', 'JavaScript', 'Multiplayer'],
        icon: '🔫',
        folder: 'multiplayer-fps-game',
        url: 'http://sh.jlands.cn:5174/'
    }
];

// 导出项目数据供其他模块使用
if (typeof module !== 'undefined' && module.exports) {
    module.exports = PROJECTS_DATA;
}