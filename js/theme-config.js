/**
 * Theme Configuration Pack 1: 经典四色
 * Defines the 4 classic themes: light, dark, pink, blue
 * Also initializes the shared window.THEME_PACKS registry.
 */

const THEME_CONFIG = {
    light: {
        name: '浅色',
        shortName: '浅',
        swatch: 'linear-gradient(135deg, #f8f9fa, #e9ecef)',
        isDark: false,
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
            linkBg: 'linear-gradient(135deg, #272727, #656565)',
            linkShadow: 'rgba(155, 155, 155, 0.3)'
        }
    },
    dark: {
        name: '深色',
        shortName: '深',
        swatch: 'linear-gradient(135deg, #1a1a1a, #2d2d2d)',
        isDark: true,
        canvas: {
            bgColor: '#0f0f0f',
            lineColor: '#2a2a2a',
            axisColor: '#444444',
            highlightColor: '#ffffff',
            blockColor: '#000000',
            highlightOpacity: 0.15
        },
        homepage: {
            bodyBg: 'linear-gradient(135deg, #1a1a1a 0%, #2d2d2d 100%)',
            textColor: '#f8f9fa',
            cardBg: 'rgba(40, 40, 40, 0.15)',
            cardBorder: 'rgba(255, 255, 255, 0.1)',
            accentColor: '#6c757d',
            shadowColor: 'rgba(0, 0, 0, 0.8)',
            statColor: '#f8f9fa',
            linkBg: 'linear-gradient(135deg, #4a5568, #2d3748)',
            linkShadow: 'rgba(74, 85, 104, 0.3)'
        }
    },
    pink: {
        name: '粉色',
        shortName: '粉',
        swatch: 'linear-gradient(135deg, #fce4ec, #ffaed6)',
        isDark: false,
        canvas: {
            bgColor: '#fff0f5',
            lineColor: '#ffc0cb',
            axisColor: '#ff69b4',
            highlightColor: '#d6336c',
            blockColor: '#d6336c',
            highlightOpacity: 0.15
        },
        homepage: {
            bodyBg: 'linear-gradient(135deg, #fce4ec 0%, #f8bbd9 100%)',
            textColor: '#880e4f',
            cardBg: 'rgba(255, 240, 245, 0.95)',
            cardBorder: 'rgba(216, 27, 96, 0.2)',
            accentColor: '#ad1457',
            shadowColor: 'rgba(255, 255, 255, 0.8)',
            statColor: '#880e4f',
            linkBg: 'linear-gradient(135deg, #e91e63, #ad1457)',
            linkShadow: 'rgba(233, 30, 99, 0.3)'
        }
    },
    blue: {
        name: '蓝色',
        shortName: '蓝',
        swatch: 'linear-gradient(135deg, #0d47a1, #1565c0)',
        isDark: true,
        canvas: {
            bgColor: '#001f3f',
            lineColor: '#0074d9',
            axisColor: '#7fdbff',
            highlightColor: '#39cccc',
            blockColor: '#39cccc',
            highlightOpacity: 0.2
        },
        homepage: {
            bodyBg: 'linear-gradient(135deg, #0d47a1 0%, #1565c0 100%)',
            textColor: '#e3f2fd',
            cardBg: 'rgba(25, 118, 210, 0.15)',
            cardBorder: 'rgba(100, 181, 246, 0.3)',
            accentColor: '#42a5f5',
            shadowColor: 'rgba(0, 0, 0, 0.6)',
            statColor: '#e3f2fd',
            linkBg: 'linear-gradient(135deg, #1976d2, #0d47a1)',
            linkShadow: 'rgba(25, 118, 210, 0.3)'
        }
    }
};

const THEME_KEYS = ['light', 'dark', 'pink', 'blue'];

(function (root) {
    root.THEME_PACKS = root.THEME_PACKS || [];
    root.THEME_PACKS.push({
        id: 'classic',
        name: '经典四色',
        shortName: '经典',
        themes: THEME_CONFIG,
        keys: THEME_KEYS
    });
})(typeof globalThis !== 'undefined' ? globalThis : window);

if (typeof module !== 'undefined' && module.exports) {
    module.exports = { THEME_CONFIG, THEME_KEYS };
}
