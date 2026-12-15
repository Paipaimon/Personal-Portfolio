/**
 * 项目展示控制器
 * 管理项目列表的显示、统计和卡片创建
 */

class ProjectDisplayController {
    constructor(projectsData) {
        this.projects = projectsData || PROJECTS_DATA;
        this.activeType = null;
        this.cardInteractionCleanup = null;
        this.revealObserver = null;
    }

    /**
     * 更新统计数据
     */
    updateStats() {
        const projectCount = this.projects.length;
        const allTags = this.projects.flatMap(p => p.tags);
        const uniqueTags = [...new Set(allTags)];
        const categories = [...new Set(this.projects.map(p => p.type))];

        const projectCountElement = document.getElementById('projectCount');
        const techCountElement = document.getElementById('techCount');
        const categoryCountElement = document.getElementById('categoryCount');

        if (projectCountElement) projectCountElement.textContent = projectCount;
        if (techCountElement) techCountElement.textContent = uniqueTags.length;
        if (categoryCountElement) categoryCountElement.textContent = categories.length;
    }

    /**
     * 解析项目入口链接
     * 优先使用 url（外部站点），否则使用本地 folder
     */
    getProjectLink(project) {
        if (project.url) {
            return {
                href: project.url,
                label: '访问网站',
                external: true
            };
        }

        return {
            href: `./${project.folder}`,
            label: '查看项目',
            external: false
        };
    }

    /**
     * 创建项目卡片
     */
    createProjectCard(project) {
        const projectDiv = document.createElement('article');
        projectDiv.className = 'project-item';
        const link = this.getProjectLink(project);
        const extraAttrs = link.external
            ? ' target="_blank" rel="noopener noreferrer"'
            : '';
        const arrow = link.external ? '↗' : '→';
        const externalBadge = link.external
            ? '<span class="project-external-badge">外部站点 ↗</span>'
            : '';

        projectDiv.innerHTML = `
            <span class="project-card-accent" aria-hidden="true"></span>
            <div class="project-header">
                <div class="project-icon" aria-hidden="true">${project.icon}</div>
                <div class="project-heading-meta">
                    <div class="project-title">${project.title}</div>
                    <div class="project-type-row">
                        <span class="project-type">${project.type}</span>
                        ${externalBadge}
                    </div>
                </div>
            </div>
            <div class="project-description">${project.description}</div>
            <div class="project-tags">
                ${project.tags.map(tag => `<span class="tag">${tag}</span>`).join('')}
            </div>
            <div class="project-card-footer">
                <a href="${link.href}" class="project-link" data-external="${link.external}"${extraAttrs}>
                    <span>${link.label}</span>
                    <span class="project-link-arrow" aria-hidden="true">${arrow}</span>
                </a>
            </div>
        `;

        return projectDiv;
    }

    /**
     * 渲染项目列表
     */
    renderProjectList() {
        const projectList = document.getElementById('projectList');
        
        if (!projectList) {
            console.error('项目列表容器未找到');
            return;
        }

        // 确保项目列表可见和可交互
        projectList.style.opacity = '1';
        projectList.style.pointerEvents = 'auto';
        
        // 清空现有内容
        projectList.innerHTML = '';

        const counts = new Map();
        this.projects.forEach(({ type }) => counts.set(type, (counts.get(type) || 0) + 1));
        if (!counts.has(this.activeType)) this.activeType = null;

        // 添加项目卡片
        this.projects.forEach(project => {
            const projectCard = this.createProjectCard(project);
            projectCard.dataset.projectType = project.type;
            projectCard.hidden = this.activeType !== null && project.type !== this.activeType;
            projectList.appendChild(projectCard);
        });

        this.setupCardInteractions(projectList);
        this.setupCardReveal(projectList);

        this.renderProjectFilters(projectList, counts);
        const randomButton = document.getElementById('randomProject');
        if (randomButton) {
            randomButton.disabled = !this.projects.length;
            randomButton.onclick = () => this.openRandomProject();
        }
        console.log(`已渲染 ${this.projects.length} 个项目`);
    }

    /**
     * 为项目卡片绑定 3D 倾斜、邻近边框流光、磁吸按钮与点击涟漪效果
     */
    setupCardInteractions(projectList) {
        this.cardInteractionCleanup?.();
        const prefersReduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
        const listeners = [];
        const listen = (target, type, handler, options) => {
            target.addEventListener(type, handler, options);
            listeners.push(() => target.removeEventListener(type, handler, options));
        };

        let activeCard = null;
        let activeButton = null;
        let pressedCard = null;
        let rafId = 0;
        let lastPointer = null;

        const resetCardTilt = card => {
            if (!card) return;
            card.classList.remove('is-tilting', 'is-pressed');
            card.style.setProperty('--rx', '0deg');
            card.style.setProperty('--ry', '0deg');
        };

        const resetButtonMagnet = button => {
            if (!button) return;
            button.style.setProperty('--btn-tx', '0px');
            button.style.setProperty('--btn-ty', '0px');
        };

        const updatePointerEffects = () => {
            rafId = 0;
            if (!lastPointer || prefersReduced()) return;
            const { clientX, clientY, target } = lastPointer;
            const hoveredCard = target?.closest?.('.project-item') || null;
            const hoveredButton = target?.closest?.('.project-link') || null;

            if (activeCard && activeCard !== hoveredCard) {
                resetCardTilt(activeCard);
            }
            activeCard = hoveredCard;

            if (activeButton && activeButton !== hoveredButton) {
                resetButtonMagnet(activeButton);
            }
            activeButton = hoveredButton;

            const cards = projectList.querySelectorAll('.project-item:not([hidden])');
            for (const card of cards) {
                const rect = card.getBoundingClientRect();
                const localX = clientX - rect.left;
                const localY = clientY - rect.top;
                const dx = Math.max(0, rect.left - clientX, clientX - rect.right);
                const dy = Math.max(0, rect.top - clientY, clientY - rect.bottom);
                const dist = Math.hypot(dx, dy);

                if (card === hoveredCard) {
                    const nx = Math.max(-1, Math.min(1, (localX / Math.max(1, rect.width) - 0.5) * 2));
                    const ny = Math.max(-1, Math.min(1, (localY / Math.max(1, rect.height) - 0.5) * 2));
                    card.classList.add('is-tilting');
                    card.style.setProperty('--mx', `${localX.toFixed(1)}px`);
                    card.style.setProperty('--my', `${localY.toFixed(1)}px`);
                    card.style.setProperty('--rx', `${(-ny * 5.8).toFixed(2)}deg`);
                    card.style.setProperty('--ry', `${(nx * 6.4).toFixed(2)}deg`);
                    card.style.setProperty('--border-glow-opacity', '1');
                } else if (dist < 240) {
                    const strength = Math.max(0, 1 - dist / 240) * 0.78;
                    card.style.setProperty('--mx', `${localX.toFixed(1)}px`);
                    card.style.setProperty('--my', `${localY.toFixed(1)}px`);
                    card.style.setProperty('--border-glow-opacity', strength.toFixed(2));
                } else if (card.style.getPropertyValue('--border-glow-opacity') !== '0') {
                    card.style.setProperty('--border-glow-opacity', '0');
                }
            }

            if (hoveredButton) {
                const bRect = hoveredButton.getBoundingClientRect();
                const bx = (clientX - (bRect.left + bRect.width / 2)) / Math.max(1, bRect.width / 2);
                const by = (clientY - (bRect.top + bRect.height / 2)) / Math.max(1, bRect.height / 2);
                hoveredButton.style.setProperty('--btn-tx', `${(Math.max(-1, Math.min(1, bx)) * 5).toFixed(1)}px`);
                hoveredButton.style.setProperty('--btn-ty', `${(Math.max(-1, Math.min(1, by)) * 3.5).toFixed(1)}px`);
            }
        };

        listen(projectList, 'pointermove', event => {
            if (event.pointerType !== 'mouse' || prefersReduced()) return;
            lastPointer = { clientX: event.clientX, clientY: event.clientY, target: event.target };
            if (!rafId) rafId = requestAnimationFrame(updatePointerEffects);
        }, { passive: true });

        listen(projectList, 'pointerleave', () => {
            lastPointer = null;
            if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
            resetCardTilt(activeCard);
            resetButtonMagnet(activeButton);
            activeCard = null;
            activeButton = null;
            projectList.querySelectorAll('.project-item').forEach(card => {
                card.style.setProperty('--border-glow-opacity', '0');
            });
        });

        listen(projectList, 'pointerdown', event => {
            const card = event.target?.closest?.('.project-item');
            if (!card) return;
            pressedCard = card;
            if (prefersReduced()) return;
            card.classList.add('is-pressed');
            const rect = card.getBoundingClientRect();
            const ripple = document.createElement('span');
            ripple.className = 'project-ripple';
            ripple.style.left = `${(event.clientX - rect.left).toFixed(1)}px`;
            ripple.style.top = `${(event.clientY - rect.top).toFixed(1)}px`;
            card.appendChild(ripple);
            ripple.addEventListener('animationend', () => ripple.remove(), { once: true });
        });

        const clearPressed = () => {
            if (pressedCard) {
                pressedCard.classList.remove('is-pressed');
                pressedCard = null;
            }
        };
        listen(window, 'pointerup', clearPressed, { passive: true });
        listen(window, 'pointercancel', clearPressed, { passive: true });

        this.cardInteractionCleanup = () => {
            if (rafId) cancelAnimationFrame(rafId);
            listeners.forEach(remove => remove());
        };
    }

    /**
     * 首次滚动进入视口时的交错入场动效
     */
    setupCardReveal(projectList) {
        this.revealObserver?.disconnect();
        this.revealObserver = null;
        if (matchMedia('(prefers-reduced-motion: reduce)').matches || typeof IntersectionObserver === 'undefined') {
            return;
        }
        const cards = [...projectList.querySelectorAll('.project-item:not([hidden])')];
        cards.forEach(card => card.classList.add('is-reveal-pending'));

        let batchIndex = 0;
        let resetTimer = 0;
        this.revealObserver = new IntersectionObserver(entries => {
            for (const entry of entries) {
                if (!entry.isIntersecting) continue;
                const card = entry.target;
                this.revealObserver.unobserve(card);
                card.style.setProperty('--reveal-delay', `${Math.min(batchIndex, 5) * 55}ms`);
                batchIndex++;
                card.classList.remove('is-reveal-pending');
                card.classList.add('is-revealed');
                card.addEventListener('animationend', () => {
                    card.classList.remove('is-revealed');
                    card.style.removeProperty('--reveal-delay');
                }, { once: true });
                clearTimeout(resetTimer);
                resetTimer = setTimeout(() => { batchIndex = 0; }, 160);
            }
        }, { threshold: 0.08, rootMargin: '0px 0px -24px 0px' });

        cards.forEach(card => this.revealObserver.observe(card));
    }

    openRandomProject() {
        if (!this.projects.length) return;

        const project = this.projects[Math.floor(Math.random() * this.projects.length)];
        const { href, external } = this.getProjectLink(project);
        if (external) window.open(href, '_blank', 'noopener,noreferrer');
        else window.location.assign(href);
    }

    renderProjectFilters(projectList, counts) {
        const filters = document.getElementById('projectFilters');
        const resultCount = document.getElementById('projectResultCount');
        if (!filters || !resultCount) return;

        const labels = new Map([[null, '全部'], ['Game', '游戏'], ['Tool', '工具'], ['Animation', '动画']]);
        const buttons = [[null, this.projects.length], ...counts].map(([type, count]) => {
            const button = document.createElement('button');
            button.type = 'button';
            button.className = 'project-catalog-button project-category';
            button.setAttribute('aria-pressed', String(this.activeType === type));
            button.setAttribute('aria-controls', projectList.id);

            const badge = document.createElement('span');
            badge.className = 'project-category-count';
            badge.textContent = count;
            button.append(labels.get(type) ?? type, badge);

            button.addEventListener('click', () => {
                if (this.activeType === type) return;
                filters.querySelector('[aria-pressed="true"]').setAttribute('aria-pressed', 'false');
                button.setAttribute('aria-pressed', 'true');
                this.filterProjects(projectList, type);
                resultCount.textContent = `${count} 个项目`;
            });
            return button;
        });
        filters.replaceChildren(...buttons);
        resultCount.textContent = `${counts.get(this.activeType) ?? this.projects.length} 个项目`;
    }

    filterProjects(projectList, type) {
        this.activeType = type;
        const cards = [...projectList.children];
        const matchesType = card => type === null || card.dataset.projectType === type;
        const visibleCards = cards.filter(matchesType);
        const animate = !matchMedia('(prefers-reduced-motion: reduce)').matches;
        // Read the current positions before canceling any in-flight motion or changing the grid.
        const previousPositions = new Map();
        if (animate) {
            for (const card of visibleCards) {
                if (!card.hidden) previousPositions.set(card, card.getBoundingClientRect());
            }
        }
        for (const animation of projectList.getAnimations({ subtree: true })) {
            if (animation.id === 'project-filter') animation.cancel();
        }
        for (const card of cards) {
            this.revealObserver?.unobserve(card);
            card.classList.remove('is-reveal-pending', 'is-revealed', 'is-tilting', 'is-pressed');
            card.style.removeProperty('--reveal-delay');
            card.style.setProperty('--rx', '0deg');
            card.style.setProperty('--ry', '0deg');
            card.style.setProperty('--border-glow-opacity', '0');
            card.hidden = !matchesType(card);
        }
        if (!animate) return;

        const positions = visibleCards.map(card => card.getBoundingClientRect());
        visibleCards.forEach((card, index) => {
            const previous = previousPositions.get(card);
            const current = positions[index];
            const timing = { id: 'project-filter', duration: 420, easing: 'cubic-bezier(.2, .75, .25, 1)' };
            if (previous) {
                const dx = previous.left - current.left;
                const dy = previous.top - current.top;
                if (dx || dy) card.animate([{ translate: `${dx}px ${dy}px` }, { translate: '0px 0px' }], timing);
            } else {
                card.animate([
                    { opacity: 0, translate: '0px 22px', scale: '0.97' },
                    { opacity: 1, translate: '0px 0px', scale: '1' }
                ], { ...timing, delay: Math.min(index, 7) * 36, fill: 'backwards' });
            }
        });
    }

    /**
     * 添加数字动画效果
     */
    animateStats() {
        const statNumbers = document.querySelectorAll('.stat-number');
        statNumbers.forEach(stat => {
            const target = parseInt(stat.textContent);
            let current = 0;
            const increment = target / 30;
            const timer = setInterval(() => {
                current += increment;
                if (current >= target) {
                    current = target;
                    clearInterval(timer);
                }
                stat.textContent = Math.floor(current);
            }, 50);
        });
    }

    /**
     * 初始化项目展示
     */
    initialize() {
        // 更新统计数据
        this.updateStats();
        
        // 渲染项目列表
        this.renderProjectList();
        
        // 添加数字动画效果
        this.animateStats();
        
        console.log('项目展示控制器已初始化');
    }

    /**
     * 获取项目数据
     */
    getProjects() {
        return this.projects;
    }

    /**
     * 根据类型筛选项目
     */
    getProjectsByType(type) {
        return this.projects.filter(project => project.type === type);
    }

    /**
     * 根据标签筛选项目
     */
    getProjectsByTag(tag) {
        return this.projects.filter(project => project.tags.includes(tag));
    }

    /**
     * 搜索项目
     */
    searchProjects(query) {
        const lowercaseQuery = query.toLowerCase();
        return this.projects.filter(project => 
            project.title.toLowerCase().includes(lowercaseQuery) ||
            project.description.toLowerCase().includes(lowercaseQuery) ||
            project.tags.some(tag => tag.toLowerCase().includes(lowercaseQuery))
        );
    }
}
