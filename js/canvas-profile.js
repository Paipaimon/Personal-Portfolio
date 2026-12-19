/** Render public profile configuration using ./assets/icons SVG assets and fallback inline SVG icons. */
(function (root) {
    'use strict';

    const ASSET_ICONS = {
        bilibili: 'assets/icons/bilibili-fill.svg',
        netease: 'assets/icons/wangyi_yunyinyue_music_1193417_easyicon.net.svg',
        qq: 'assets/icons/QQ.svg',
        github: 'assets/icons/github-fill.svg'
    };

    // Exact paths from ./assets/icons/*.svg as offline / file:// fallback so icons render identically everywhere.
    const FILLED_ICONS = {
        bilibili: 'M777.514667 131.669333a53.333333 53.333333 0 0 1 0 75.434667L728.746667 255.829333h49.92A160 160 0 0 1 938.666667 415.872v320a160 160 0 0 1-160 160H245.333333A160 160 0 0 1 85.333333 735.872v-320a160 160 0 0 1 160-160h49.749334L246.4 207.146667a53.333333 53.333333 0 0 1 75.392-75.434667l113.152 113.152c3.370667 3.370667 6.186667 7.04 8.448 10.965333h137.088c2.261333-3.925333 5.12-7.68 8.490667-11.008l113.109333-113.152a53.333333 53.333333 0 0 1 75.434667 0z m1.152 231.253334H245.333333a53.333333 53.333333 0 0 0-53.205333 49.365333l-0.128 4.010667v320c0 28.117333 21.76 51.114667 49.365333 53.162666l3.968 0.170667h533.333334a53.333333 53.333333 0 0 0 53.205333-49.365333l0.128-3.968v-320c0-29.44-23.893333-53.333333-53.333333-53.333334z m-426.666667 106.666666c29.44 0 53.333333 23.893333 53.333333 53.333334v53.333333a53.333333 53.333333 0 1 1-106.666666 0v-53.333333c0-29.44 23.893333-53.333333 53.333333-53.333334z m320 0c29.44 0 53.333333 23.893333 53.333333 53.333334v53.333333a53.333333 53.333333 0 1 1-106.666666 0v-53.333333c0-29.44 23.893333-53.333333 53.333333-53.333334z',
        netease: 'M604.71296 63.911253c-53.548373 19.667627-95.06816 77.038933-95.06816 132.222293 0 16.390827 3.822933 43.165013 8.741547 59.55584 4.911787 16.390827 7.645867 30.59712 6.557013 31.143253-0.546133 1.092267-18.03264 9.28768-38.792533 18.57536-72.669867 33.3312-124.576427 101.07904-134.956373 176.479573-18.029227 126.76096 60.101973 230.57408 173.202773 230.57408 72.666453 0 134.95296-43.165013 160.631467-110.36672 16.940373-45.89568 11.47904-104.905387-20.21376-204.89216-8.192-25.678507 54.64064 9.28768 95.617707 54.091093 50.26816 54.637227 68.297387 135.502507 46.987947 214.17984-19.124907 69.389653-77.03552 136.598187-146.428587 168.28416-184.674987 84.691627-385.737387-11.472213-440.920747-210.899627-20.763307-74.8544-13.66016-145.33632 22.401707-222.921387 27.86304-60.101973 86.326613-120.203947 146.97472-150.254933 48.626347-24.040107 58.463573-32.23552 62.83264-52.452693 3.826347-18.57536-8.741547-45.89568-25.678507-55.18336-36.061867-19.67104-118.019413 21.30944-192.8704 96.160427-68.84352 68.84352-101.625173 128.39936-119.657813 216.91392-38.792533 187.948373 57.91744 387.92192 227.84 470.429013 61.740373 30.59712 112.551253 42.06592 182.490453 42.06592 154.077867 0 289.57696-78.67392 355.689813-206.527147 32.781653-62.83264 40.977067-100.532907 37.700267-175.93344-2.73408-72.123733-10.92608-102.720853-40.98048-152.439467-49.718613-82.50368-134.406827-142.05952-216.364373-152.9856l-27.316907-3.280213-9.84064-32.781653c-13.653333-45.349547-12.56448-60.101973 4.37248-73.212587 18.029227-14.206293 37.700267-14.752427 62.286507-1.092267 46.441813 26.22464 54.64064 28.409173 73.216 22.398293 19.124907-6.007467 36.05504-30.047573 36.05504-51.357013 0-19.67104-26.76736-48.080213-63.924907-66.112853C696.507733 55.169707 639.68256 50.797227 604.71296 63.911253zM574.65856 460.032c19.12832 71.031467 20.76672 91.245227 9.291093 113.646933-18.57536 34.966187-72.666453 46.987947-99.44064 21.85216-22.401707-20.759893-29.50144-39.8848-29.50144-78.677333 0-40.434347 10.92608-67.20512 36.604587-90.699093 18.578773-17.483093 57.91744-38.2464 62.28992-33.327787C555.54048 395.014827 564.82816 425.065813 574.65856 460.032z',
        qq: 'M824.8 613.2c-16-51.4-34.4-94.6-62.7-165.3C766.5 262.2 689.3 112 511.5 112 331.7 112 256.2 265.2 261 447.9c-28.4 70.8-46.7 113.7-62.7 165.3-34 109.5-23 154.8-14.6 155.8 18 2.2 70.1-82.4 70.1-82.4 0 49 25.2 112.9 79.8 159-26.4 8.1-85.7 29.9-71.6 53.8 11.4 19.3 196.2 12.3 249.5 6.3 53.3 6 238.1 13 249.5-6.3 14.1-23.8-45.3-45.7-71.6-53.8 54.6-46.2 79.8-110.1 79.8-159 0 0 52.1 84.6 70.1 82.4 8.5-1.1 19.5-46.4-14.5-155.8z',
        github: 'M511.6 76.3C264.3 76.2 64 276.4 64 523.5 64 718.9 189.3 885 363.8 946c23.5 5.9 19.9-10.8 19.9-22.2v-77.5c-135.7 15.9-141.2-73.9-150.3-88.9C215 726 171.5 718 184.5 703c30.9-15.9 62.4 4 98.9 57.9 26.4 39.1 77.9 32.5 104 26 5.7-23.5 17.9-44.5 34.7-60.8-140.6-25.2-199.2-111-199.2-213 0-49.5 16.3-95 48.3-131.7-20.4-60.5 1.9-112.3 4.9-120 58.1-5.2 118.5 41.6 123.2 45.3 33-8.9 70.7-13.6 112.9-13.6 42.4 0 80.2 4.9 113.5 13.9 11.3-8.6 67.3-48.8 121.3-43.9 2.9 7.7 24.7 58.3 5.5 118 32.4 36.8 48.9 82.7 48.9 132.3 0 102.2-59 188.1-200 212.9 23.5 23.2 38.1 55.4 38.1 91v112.5c0.8 9 0 17.9 15 17.9 177.1-59.7 304.6-227 304.6-424.1 0-247.2-200.4-447.3-447.5-447.3z'
    };

    const ICONS = {
        mail: [
            ['rect', { x: '2', y: '4', width: '20', height: '16', rx: '2' }],
            ['path', { d: 'm3 6 9 7 9-7' }]
        ],
        link: [
            ['path', { d: 'M10 13a5 5 0 0 0 7 .1l3-3a5 5 0 0 0-7-7l-2 2m3 6a5 5 0 0 0-7-.1l-3 3a5 5 0 0 0 7 7l2-2' }]
        ],
        phone: [
            ['path', { d: 'M21 16v3a2 2 0 0 1-2.2 2 18 18 0 0 1-16-16A2 2 0 0 1 5 3h3l2 5-3 2a14 14 0 0 0 7 7l2-3 5 2Z' }]
        ],
        wechat: [
            ['path', { d: 'M14 12c0-4-3-7-7-7S0 8 0 12c0 2 1 4 3 5v3l3-2h2m15-3c0-3-3-5-6-5s-6 2-6 5 3 5 6 5h2l3 2v-3c1-1 1-2 1-4Z' }],
            ['path', { d: 'M5 10h.01M9 10h.01M15 15h.01M19 15h.01', 'stroke-width': '2.5' }]
        ],
        video: [
            ['rect', { x: '2', y: '5', width: '15', height: '14', rx: '2' }],
            ['path', { d: 'm17 10 5-3v10l-5-3' }]
        ],
        location: [
            ['path', { d: 'M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0Z' }],
            ['circle', { cx: '12', cy: '10', r: '2.5' }]
        ]
    };

    function safeHref(value, base, image = false) {
        if (typeof value !== 'string' || !value.trim() || /[\u0000-\u001f\u007f]/.test(value)) return null;
        const raw = value.trim();
        try {
            const url = new URL(raw, base || 'https://portfolio.invalid/');
            if (url.protocol === 'http:' || url.protocol === 'https:') return url.href;
            if (!image && (url.protocol === 'mailto:' || url.protocol === 'tel:') && url.pathname) return url.href;
        } catch (_) { /* An invalid configured URL is simply omitted. */ }
        return null;
    }

    function icon(document, name) {
        const rawName = typeof name === 'string' ? name.trim() : '';
        const assetPath = Object.hasOwn(ASSET_ICONS, rawName)
            ? ASSET_ICONS[rawName]
            : (/\.(svg|png)$/i.test(rawName) ? rawName : null);

        // Over HTTP(S), render ./assets/icons/*.svg via CSS mask so it inherits theme currentColor cleanly.
        const protocol = document.defaultView?.location?.protocol;
        if (assetPath && (protocol === 'http:' || protocol === 'https:')) {
            const resolved = safeHref(assetPath, document.baseURI, true);
            if (resolved) {
                const mask = document.createElement('span');
                mask.className = 'canvas-profile-icon-mask';
                mask.setAttribute('aria-hidden', 'true');
                mask.style.setProperty('--icon-url', `url("${resolved}")`);
                return mask;
            }
        }

        if (Object.hasOwn(FILLED_ICONS, rawName)) {
            const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
            const attributes = { viewBox: '0 0 1024 1024', fill: 'currentColor', 'aria-hidden': 'true', focusable: 'false' };
            Object.entries(attributes).forEach(([key, value]) => svg.setAttribute(key, value));
            const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
            path.setAttribute('d', FILLED_ICONS[rawName]);
            svg.appendChild(path);
            return svg;
        }

        const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        const attributes = { viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': '1.75', 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true', focusable: 'false' };
        Object.entries(attributes).forEach(([key, value]) => svg.setAttribute(key, value));
        for (const [tag, shapeAttrs] of ICONS[rawName] || ICONS.link) {
            const shape = document.createElementNS('http://www.w3.org/2000/svg', tag);
            Object.entries(shapeAttrs).forEach(([key, value]) => shape.setAttribute(key, value));
            svg.appendChild(shape);
        }
        return svg;
    }

    const ageDateFormatter = new Intl.DateTimeFormat('en-US', {
        timeZone: 'Asia/Shanghai', year: 'numeric', month: 'numeric', day: 'numeric'
    });

    function getAge(birthDate, now = new Date()) {
        if (typeof birthDate !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(birthDate)) return null;
        const birthday = new Date(`${birthDate}T00:00:00Z`);
        const instant = new Date(now);
        if (!Number.isFinite(birthday.getTime()) || !Number.isFinite(instant.getTime())
            || birthday.toISOString().slice(0, 10) !== birthDate) return null;
        const parts = {};
        ageDateFormatter.formatToParts(instant).forEach(part => { if (part.type !== 'literal') parts[part.type] = Number(part.value); });
        const [year, month, day] = birthDate.split('-').map(Number);
        const beforeBirthday = parts.month < month || (parts.month === month && parts.day < day);
        const age = parts.year - year - Number(beforeBirthday);
        return age >= 0 ? age : null;
    }

    function updateAge(element, birthDate, now = new Date()) {
        const node = element.querySelector('.canvas-profile-age');
        const age = getAge(birthDate, now);
        if (node) {
            node.hidden = age === null;
            node.textContent = age === null ? '' : `年龄 ${age} 岁`;
        }
        return age;
    }

    function interactiveAvatar(document, visual, name) {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'canvas-profile-avatar-button';
        button.title = '移动看看，点击打个招呼';
        button.setAttribute('aria-label', `与 ${name} 的头像互动`);
        button.appendChild(visual);
        const reducedMotion = () => document.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
        const resetTilt = () => {
            button.style.setProperty('--avatar-rx', '0deg');
            button.style.setProperty('--avatar-ry', '0deg');
        };
        button.addEventListener('pointermove', event => {
            if (reducedMotion() || event.pointerType === 'touch') return;
            const rect = button.getBoundingClientRect();
            if (!rect.width || !rect.height) return;
            const x = Math.max(-1, Math.min(1, (event.clientX - rect.left) / rect.width * 2 - 1));
            const y = Math.max(-1, Math.min(1, (event.clientY - rect.top) / rect.height * 2 - 1));
            button.style.setProperty('--avatar-rx', `${-y * 12}deg`);
            button.style.setProperty('--avatar-ry', `${x * 12}deg`);
        });
        button.addEventListener('pointerleave', resetTilt);
        button.addEventListener('blur', resetTilt);
        // Native button clicks also cover touch taps, Enter and Space.
        button.addEventListener('click', () => {
            if (!reducedMotion()) button.classList.add('is-waving');
        });
        button.addEventListener('animationend', () => button.classList.remove('is-waving'));
        return button;
    }

    function render(element, config = {}) {
        const document = element.ownerDocument;
        const content = element.querySelector('[data-profile-content]') || element;
        content.replaceChildren();
        const text = (tag, className, value) => {
            const node = document.createElement(tag);
            node.className = className;
            node.textContent = typeof value === 'string' ? value : '';
            return node;
        };
        const name = typeof config.name === 'string' && config.name.trim() ? config.name : '关于我';
        content.appendChild(text('p', 'canvas-profile-eyebrow', '01 / 关于我'));
        const heading = document.createElement('div');
        heading.className = 'canvas-profile-heading';
        const initials = Array.from(name.trim()).slice(0, 2).join('').toUpperCase();
        const avatarUrl = safeHref(config.avatar, document.baseURI, true);
        let avatar = text('span', 'canvas-profile-avatar', initials);
        avatar.setAttribute('aria-hidden', 'true');
        if (avatarUrl) {
            const photo = document.createElement('img');
            photo.className = 'canvas-profile-avatar';
            photo.src = avatarUrl;
            photo.alt = '';
            photo.referrerPolicy = 'no-referrer';
            photo.addEventListener('error', () => photo.replaceWith(avatar), { once: true });
            heading.appendChild(interactiveAvatar(document, photo, name));
        } else heading.appendChild(interactiveAvatar(document, avatar, name));
        const identity = document.createElement('div');
        const title = text('h2', '', name);
        title.id = 'canvas-profile-title';
        identity.appendChild(title);
        if (config.title) identity.appendChild(text('p', 'canvas-profile-role', config.title));
        heading.appendChild(identity);
        content.appendChild(heading);
        if (config.birthDate) content.appendChild(text('p', 'canvas-profile-age', ''));
        if (config.bio) content.appendChild(text('p', 'canvas-profile-bio', config.bio));
        if (config.location) {
            const location = text('p', 'canvas-profile-location', '');
            location.appendChild(icon(document, 'location'));
            location.appendChild(text('span', '', config.location));
            content.appendChild(location);
        }
        const links = document.createElement('div');
        links.className = 'canvas-profile-links';
        for (const item of Array.isArray(config.links) ? config.links : []) {
            if (!item || typeof item !== 'object') continue;
            const href = safeHref(item.url, document.baseURI);
            if (!href) continue;
            const anchor = document.createElement('a');
            const iconKey = (Object.hasOwn(ASSET_ICONS, item.icon) || Object.hasOwn(ICONS, item.icon)) ? item.icon : 'link';
            anchor.className = `canvas-profile-link ${iconKey}`;
            anchor.href = href;
            const label = typeof item.label === 'string' && item.label.trim() ? item.label : '联系链接';
            anchor.title = label;
            anchor.setAttribute('aria-label', label);
            anchor.target = '_blank';
            anchor.rel = 'noopener noreferrer';
            anchor.appendChild(icon(document, item.icon));
            links.appendChild(anchor);
        }
        if (links.childNodes.length) content.appendChild(links);
        updateAge(element, config.birthDate);
    }

    root.CanvasProfile = { render, safeHref, getAge, updateAge, ASSET_ICONS };
    if (typeof module !== 'undefined' && module.exports) module.exports = root.CanvasProfile;
})(typeof globalThis !== 'undefined' ? globalThis : window);
