/**
 * Theme Configuration Pack 4: 红黄蓝绿
 * Vibrant primary four-color palette: Red, Yellow, Blue, Green.
 */
(function (root) {
    'use strict';

    const themes = {
        light: {
            name: '绯红',
            shortName: '红',
            swatch: 'linear-gradient(135deg, #f87171, #dc2626)',
            isDark: false,
            canvas: {
                bgColor: '#fff5f5',
                lineColor: '#fed7d7',
                axisColor: '#f87171',
                highlightColor: '#dc2626',
                blockColor: '#ef4444',
                highlightOpacity: 0.14
            },
            homepage: {
                bodyBg: 'linear-gradient(135deg, #fff5f5 0%, #fee2e2 100%)',
                textColor: '#7f1d1d',
                cardBg: 'rgba(255, 250, 250, 0.94)',
                cardBorder: 'rgba(220, 38, 38, 0.2)',
                accentColor: '#dc2626',
                shadowColor: 'rgba(127, 29, 29, 0.22)',
                statColor: '#7f1d1d',
                linkBg: 'linear-gradient(135deg, #ef4444, #b91c1c)',
                linkShadow: 'rgba(239, 68, 68, 0.35)'
            }
        },
        dark: {
            name: '琥珀黄',
            shortName: '黄',
            swatch: 'linear-gradient(135deg, #fcd34d, #d97706)',
            isDark: false,
            canvas: {
                bgColor: '#fffbeb',
                lineColor: '#fde68a',
                axisColor: '#f59e0b',
                highlightColor: '#b45309',
                blockColor: '#f59e0b',
                highlightOpacity: 0.15
            },
            homepage: {
                bodyBg: 'linear-gradient(135deg, #fffbeb 0%, #fef3c7 100%)',
                textColor: '#78350f',
                cardBg: 'rgba(255, 253, 245, 0.94)',
                cardBorder: 'rgba(217, 119, 6, 0.24)',
                accentColor: '#d97706',
                shadowColor: 'rgba(120, 53, 15, 0.22)',
                statColor: '#78350f',
                linkBg: 'linear-gradient(135deg, #f59e0b, #b45309)',
                linkShadow: 'rgba(245, 158, 11, 0.35)'
            }
        },
        pink: {
            name: '蔚海蓝',
            shortName: '蓝',
            swatch: 'linear-gradient(135deg, #38bdf8, #0284c7)',
            isDark: false,
            canvas: {
                bgColor: '#f0f9ff',
                lineColor: '#bae6fd',
                axisColor: '#38bdf8',
                highlightColor: '#0284c7',
                blockColor: '#0ea5e9',
                highlightOpacity: 0.14
            },
            homepage: {
                bodyBg: 'linear-gradient(135deg, #f0f9ff 0%, #e0f2fe 100%)',
                textColor: '#0c4a6e',
                cardBg: 'rgba(248, 252, 255, 0.94)',
                cardBorder: 'rgba(14, 165, 233, 0.22)',
                accentColor: '#0284c7',
                shadowColor: 'rgba(12, 74, 110, 0.22)',
                statColor: '#0c4a6e',
                linkBg: 'linear-gradient(135deg, #0ea5e9, #0369a1)',
                linkShadow: 'rgba(14, 165, 233, 0.35)'
            }
        },
        blue: {
            name: '翡翠绿',
            shortName: '绿',
            swatch: 'linear-gradient(135deg, #34d399, #059669)',
            isDark: false,
            canvas: {
                bgColor: '#ecfdf5',
                lineColor: '#a7f3d0',
                axisColor: '#34d399',
                highlightColor: '#059669',
                blockColor: '#10b981',
                highlightOpacity: 0.14
            },
            homepage: {
                bodyBg: 'linear-gradient(135deg, #ecfdf5 0%, #d1fae5 100%)',
                textColor: '#064e3b',
                cardBg: 'rgba(248, 255, 251, 0.94)',
                cardBorder: 'rgba(16, 185, 129, 0.22)',
                accentColor: '#059669',
                shadowColor: 'rgba(6, 78, 59, 0.22)',
                statColor: '#064e3b',
                linkBg: 'linear-gradient(135deg, #10b981, #047857)',
                linkShadow: 'rgba(16, 185, 129, 0.35)'
            }
        }
    };

    const keys = ['light', 'dark', 'pink', 'blue'];
    const pack = { id: 'rybg', name: '红黄蓝绿', shortName: '红黄蓝绿', themes, keys };

    root.THEME_PACKS = root.THEME_PACKS || [];
    root.THEME_PACKS.push(pack);

    if (typeof module !== 'undefined' && module.exports) {
        module.exports = { THEME_CONFIG: themes, THEME_KEYS: keys, pack };
    }
})(typeof globalThis !== 'undefined' ? globalThis : window);
