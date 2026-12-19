/**
 * Theme Configuration Pack 3: 森境霓虹
 * Forest green, twilight violet, warm sunset orange, and cyber neon.
 */
(function (root) {
    'use strict';

    const themes = {
        light: {
            name: '森林绿',
            shortName: '森绿',
            swatch: 'linear-gradient(135deg, #52b788, #2d6a4f)',
            isDark: false,
            canvas: {
                bgColor: '#f1f7f2',
                lineColor: '#d5e8da',
                axisColor: '#7cbf94',
                highlightColor: '#2f7d54',
                blockColor: '#2f7d54',
                highlightOpacity: 0.12
            },
            homepage: {
                bodyBg: 'linear-gradient(135deg, #e9f6ed 0%, #cfe9d8 100%)',
                textColor: '#1b4332',
                cardBg: 'rgba(255, 255, 255, 0.95)',
                cardBorder: 'rgba(47, 125, 84, 0.18)',
                accentColor: '#2d8a5e',
                shadowColor: 'rgba(27, 67, 50, 0.25)',
                statColor: '#1b4332',
                linkBg: 'linear-gradient(135deg, #52b788, #2d6a4f)',
                linkShadow: 'rgba(82, 183, 136, 0.35)'
            }
        },
        dark: {
            name: '暮夜紫',
            shortName: '暮紫',
            swatch: 'linear-gradient(135deg, #2b1b4d, #c77dff)',
            isDark: true,
            canvas: {
                bgColor: '#150f24',
                lineColor: '#2c2242',
                axisColor: '#6b5b95',
                highlightColor: '#c77dff',
                blockColor: '#c77dff',
                highlightOpacity: 0.18
            },
            homepage: {
                bodyBg: 'linear-gradient(135deg, #1a1030 0%, #2b1b4d 100%)',
                textColor: '#ede7f6',
                cardBg: 'rgba(45, 30, 75, 0.35)',
                cardBorder: 'rgba(185, 140, 255, 0.22)',
                accentColor: '#b388ff',
                shadowColor: 'rgba(0, 0, 0, 0.7)',
                statColor: '#ede7f6',
                linkBg: 'linear-gradient(135deg, #7c4dff, #4a2a8a)',
                linkShadow: 'rgba(124, 77, 255, 0.3)'
            }
        },
        pink: {
            name: '暖阳橙',
            shortName: '暖橙',
            swatch: 'linear-gradient(135deg, #ffb870, #e8590c)',
            isDark: false,
            canvas: {
                bgColor: '#fff7ef',
                lineColor: '#ffe0c2',
                axisColor: '#ff9e57',
                highlightColor: '#d35400',
                blockColor: '#ff7a2f',
                highlightOpacity: 0.12
            },
            homepage: {
                bodyBg: 'linear-gradient(135deg, #fff1e0 0%, #ffd9b3 100%)',
                textColor: '#6b3410',
                cardBg: 'rgba(255, 252, 247, 0.95)',
                cardBorder: 'rgba(211, 84, 0, 0.18)',
                accentColor: '#e8590c',
                shadowColor: 'rgba(107, 52, 16, 0.25)',
                statColor: '#6b3410',
                linkBg: 'linear-gradient(135deg, #ff922b, #d9480f)',
                linkShadow: 'rgba(255, 146, 43, 0.35)'
            }
        },
        blue: {
            name: '赛博霓虹',
            shortName: '霓虹',
            swatch: 'linear-gradient(135deg, #0d2230, #00e5ff)',
            isDark: true,
            canvas: {
                bgColor: '#070d12',
                lineColor: '#13232e',
                axisColor: '#1f5c6b',
                highlightColor: '#00e5ff',
                blockColor: '#00e5ff',
                highlightOpacity: 0.22
            },
            homepage: {
                bodyBg: 'linear-gradient(135deg, #05090f 0%, #0d2230 100%)',
                textColor: '#d6faff',
                cardBg: 'rgba(0, 229, 255, 0.1)',
                cardBorder: 'rgba(0, 229, 255, 0.3)',
                accentColor: '#00e5ff',
                shadowColor: 'rgba(0, 0, 0, 0.75)',
                statColor: '#d6faff',
                linkBg: 'linear-gradient(135deg, #00e5ff, #7b2cbf)',
                linkShadow: 'rgba(0, 229, 255, 0.35)'
            }
        }
    };

    const keys = ['light', 'dark', 'pink', 'blue'];
    const pack = { id: 'forest', name: '森境霓虹', shortName: '森境', themes, keys };

    root.THEME_PACKS = root.THEME_PACKS || [];
    root.THEME_PACKS.push(pack);

    if (typeof module !== 'undefined' && module.exports) {
        module.exports = { THEME_CONFIG: themes, THEME_KEYS: keys, pack };
    }
})(typeof globalThis !== 'undefined' ? globalThis : window);
