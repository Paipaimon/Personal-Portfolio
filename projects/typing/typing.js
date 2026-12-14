const byId = (id) => document.getElementById(id);
const presetMode = byId('presetMode');
const customMode = byId('customMode');
const presetSelect = byId('presetSelect');
const editCustom = byId('editCustom');
const customDialog = byId('customDialog');
const customText = byId('customText');
const target = byId('fixedText');
const input = byId('inputText');
const timer = byId('timer');
const bestTime = byId('bestTime');
const progress = byId('progress');
const count = byId('count');
const status = byId('status');
const history = byId('historyList');
const emptyHistory = byId('emptyHistory');
const clearData = byId('clearData');
const toggleKeyboard = byId('toggleKeyboard');
const keyboardPanel = byId('keyboardPanel');
const keyboard = byId('keyboard');

const KEYBOARD_ROWS = [
    {
        offset: 0,
        keys: [
            { code: 'Backquote', base: '`', shift: '~' },
            { code: 'Digit1', base: '1', shift: '!' },
            { code: 'Digit2', base: '2', shift: '@' },
            { code: 'Digit3', base: '3', shift: '#' },
            { code: 'Digit4', base: '4', shift: '$' },
            { code: 'Digit5', base: '5', shift: '%' },
            { code: 'Digit6', base: '6', shift: '^' },
            { code: 'Digit7', base: '7', shift: '&' },
            { code: 'Digit8', base: '8', shift: '*' },
            { code: 'Digit9', base: '9', shift: '(' },
            { code: 'Digit0', base: '0', shift: ')' },
            { code: 'Minus', base: '-', shift: '_' },
            { code: 'Equal', base: '=', shift: '+' }
        ]
    },
    {
        offset: 6,
        keys: [
            { code: 'KeyQ', label: 'Q', base: 'q' },
            { code: 'KeyW', label: 'W', base: 'w' },
            { code: 'KeyE', label: 'E', base: 'e' },
            { code: 'KeyR', label: 'R', base: 'r' },
            { code: 'KeyT', label: 'T', base: 't' },
            { code: 'KeyY', label: 'Y', base: 'y' },
            { code: 'KeyU', label: 'U', base: 'u' },
            { code: 'KeyI', label: 'I', base: 'i' },
            { code: 'KeyO', label: 'O', base: 'o' },
            { code: 'KeyP', label: 'P', base: 'p' },
            { code: 'BracketLeft', base: '[', shift: '{' },
            { code: 'BracketRight', base: ']', shift: '}' },
            { code: 'Backslash', base: '\\', shift: '|' }
        ]
    },
    {
        offset: 7,
        keys: [
            { code: 'KeyA', label: 'A', base: 'a' },
            { code: 'KeyS', label: 'S', base: 's' },
            { code: 'KeyD', label: 'D', base: 'd' },
            { code: 'KeyF', label: 'F', base: 'f', home: true },
            { code: 'KeyG', label: 'G', base: 'g' },
            { code: 'KeyH', label: 'H', base: 'h' },
            { code: 'KeyJ', label: 'J', base: 'j', home: true },
            { code: 'KeyK', label: 'K', base: 'k' },
            { code: 'KeyL', label: 'L', base: 'l' },
            { code: 'Semicolon', base: ';', shift: ':' },
            { code: 'Quote', base: "'", shift: '"' }
        ]
    },
    {
        offset: 9,
        keys: [
            { code: 'KeyZ', label: 'Z', base: 'z' },
            { code: 'KeyX', label: 'X', base: 'x' },
            { code: 'KeyC', label: 'C', base: 'c' },
            { code: 'KeyV', label: 'V', base: 'v' },
            { code: 'KeyB', label: 'B', base: 'b' },
            { code: 'KeyN', label: 'N', base: 'n' },
            { code: 'KeyM', label: 'M', base: 'm' },
            { code: 'Comma', base: ',', shift: '<' },
            { code: 'Period', base: '.', shift: '>' },
            { code: 'Slash', base: '/', shift: '?' }
        ]
    },
    {
        offset: 15,
        keys: [
            { code: 'Space', label: '空格', base: ' ', span: 25, space: true }
        ]
    }
];

const keyElements = new Map();
const charToKey = new Map();
const pressedKeys = new Map();
const releaseTimers = new Map();
const ERROR_FLASH_MS = 140;

const normalizeText = (text) => text.replace(/\r\n?/g, '\n').replace(/[\t\u00a0]/g, ' ').trim();
const presets = typingPresets.map(({ label, text }) => ({ label, text: normalizeText(text) }))
    .filter(({ text }) => text);
if (!presets.length) presets.push({ label: '数字 · 顺序', text: '123456789' });
presetSelect.replaceChildren(...presets.map(({ label }) => new Option(label)));

const segmenter = typeof Intl.Segmenter === 'function' ? new Intl.Segmenter('zh-CN') : null;
const charactersOf = (text) => segmenter
    ? Array.from(segmenter.segment(text), ({ segment }) => segment)
    : Array.from(text);
const comparable = (character) => character.normalize().toLowerCase();
const formatTime = (milliseconds) => (milliseconds / 1000).toFixed(2);
const bestTimes = new Map();

let mode = 'preset';
let custom = '';
let exercise;
let expected;
let slots;
let startedAt = null;
let interval;
let composing = false;
let historyId = 0;
let targetChar = null;
let targetKeyElement = null;

function buildKeyboard() {
    const fragment = document.createDocumentFragment();
    KEYBOARD_ROWS.forEach((row, rowIndex) => {
        let column = row.offset + 1;
        row.keys.forEach((key) => {
            const span = key.span ?? 4;
            const element = document.createElement('kbd');
            element.className = 'typing-key';
            element.style.gridRow = String(rowIndex + 1);
            element.style.gridColumn = `${column} / span ${span}`;
            if (key.home) element.dataset.home = 'true';
            if (key.space) element.dataset.space = 'true';

            if (key.shift) {
                const shiftLegend = document.createElement('span');
                shiftLegend.className = 'typing-key-shift';
                shiftLegend.textContent = key.shift;
                element.append(shiftLegend);
            }
            const baseLegend = document.createElement('span');
            baseLegend.className = 'typing-key-base';
            baseLegend.textContent = key.label ?? key.base;
            element.append(baseLegend);

            keyElements.set(key.code, element);
            charToKey.set(key.base, { element, part: 'base' });
            if (key.shift) charToKey.set(key.shift, { element, part: 'shift' });

            fragment.append(element);
            column += span;
        });
    });
    keyboard.replaceChildren(fragment);
}

function updateKeyboardTarget(character) {
    targetChar = character;
    if (targetKeyElement) {
        delete targetKeyElement.dataset.target;
        targetKeyElement = null;
    }
    const match = character ? charToKey.get(character) : null;
    if (match) {
        targetKeyElement = match.element;
        targetKeyElement.dataset.target = match.part;
    }
}

function cancelReleaseTimer(element) {
    const timerId = releaseTimers.get(element);
    if (timerId !== undefined) {
        clearTimeout(timerId);
        releaseTimers.delete(element);
    }
}

function isElementHeld(element) {
    for (const entry of pressedKeys.values()) {
        if (entry.element === element) return true;
    }
    return false;
}

function releaseKeyElement(element, pressedAt) {
    if (isElementHeld(element)) return;
    cancelReleaseTimer(element);
    if (element.dataset.pressed === 'error') {
        const remaining = ERROR_FLASH_MS - (performance.now() - pressedAt);
        if (remaining > 0) {
            releaseTimers.set(element, setTimeout(() => {
                releaseTimers.delete(element);
                if (!isElementHeld(element)) delete element.dataset.pressed;
            }, remaining));
            return;
        }
    }
    delete element.dataset.pressed;
}

function clearPressedKeys() {
    delete keyboard.dataset.shift;
    releaseTimers.forEach((timerId) => clearTimeout(timerId));
    releaseTimers.clear();
    pressedKeys.clear();
    keyElements.forEach((element) => {
        delete element.dataset.pressed;
    });
}

function resolveKeyElement(event) {
    const byCode = keyElements.get(event.code);
    if (byCode) return byCode;
    if (event.key && event.key.length === 1) {
        return charToKey.get(comparable(event.key))?.element ?? null;
    }
    return null;
}

buildKeyboard();

function resetTimer() {
    clearInterval(interval);
    startedAt = null;
    timer.textContent = '0.00';
}

function resetRound() {
    resetTimer();
    composing = false;
    input.value = '';
    input.scrollTop = 0;
    target.scrollTop = 0;
    status.textContent = '';
    updateProgress([]);
}

function updateBestTime() {
    const best = bestTimes.get(exercise.key);
    bestTime.textContent = best === undefined ? '—' : `${formatTime(best)} s`;
}

function loadExercise(nextMode) {
    mode = nextMode;
    const isCustom = mode === 'custom';
    const index = presetSelect.selectedIndex;
    const { label, text } = isCustom ? { label: '自定义', text: custom } : presets[index];
    exercise = {
        key: isCustom ? `custom:${text}` : `preset:${index}`,
        label
    };

    presetMode.setAttribute('aria-pressed', String(!isCustom));
    customMode.setAttribute('aria-pressed', String(isCustom));
    presetSelect.hidden = isCustom;
    editCustom.hidden = !isCustom;

    const characters = charactersOf(text);
    expected = characters.map(comparable);
    slots = characters.map((character) => {
        const span = document.createElement('span');
        span.textContent = character;
        return span;
    });
    target.replaceChildren(...slots);
    progress.max = expected.length;

    updateBestTime();
    resetRound();
}

function updateProgress(typed) {
    slots.forEach((slot, index) => {
        let style = '';
        if (index < typed.length) {
            if (comparable(typed[index]) === expected[index]) {
                style = 'text-blue-700';
            } else {
                style = 'rounded-sm bg-rose-100 text-rose-700 underline decoration-wavy underline-offset-4';
            }
        } else if (index === typed.length) {
            style = 'rounded-sm bg-blue-200 text-blue-950';
            if (expected[index] === '\n') style += " before:content-['↵']";
        }
        if (slot.className !== style) slot.className = style;
    });

    const active = slots[Math.min(typed.length, slots.length - 1)];
    const top = active.offsetTop;
    const bottom = top + active.offsetHeight;
    if (bottom > target.scrollTop + target.clientHeight) {
        target.scrollTop = bottom - target.clientHeight + 16;
    } else if (top < target.scrollTop) {
        target.scrollTop = Math.max(0, top - 16);
    }

    progress.value = typed.length;
    count.textContent = `${typed.length} / ${expected.length}`;
    updateKeyboardTarget(typed.length < expected.length ? expected[typed.length] : null);
}

function addFailurePreview(row, button, value) {
    const preview = document.createElement('p');
    preview.id = `attempt-${++historyId}`;
    preview.className = 'mx-1 mb-2 max-h-32 overflow-auto rounded-lg bg-blue-50 p-2 font-mono text-xs wrap-anywhere whitespace-pre-wrap text-slate-800';
    preview.textContent = value;
    button.type = 'button';
    button.setAttribute('aria-controls', preview.id);

    let pinned = false;
    function showPreview(show) {
        preview.hidden = !show;
        button.setAttribute('aria-expanded', String(show));
    }
    showPreview(false);
    row.append(preview);
    row.addEventListener('pointerenter', (event) => {
        if (event.pointerType !== 'touch') showPreview(true);
    });
    row.addEventListener('pointerleave', (event) => {
        if (event.pointerType !== 'touch') showPreview(pinned);
    });
    button.addEventListener('click', () => {
        pinned = !pinned;
        showPreview(pinned);
    });
    button.addEventListener('keydown', (event) => {
        if (event.key === 'Escape') {
            pinned = false;
            showPreview(false);
        }
    });
}

function addHistory(succeeded, elapsed, value) {
    const row = document.createElement('li');
    const summary = document.createElement(succeeded ? 'div' : 'button');
    summary.className = 'flex w-full items-baseline justify-between gap-2 rounded-lg px-1 py-2.5 text-left text-sm';
    if (!succeeded) summary.className += ' cursor-pointer hover:bg-blue-50 focus-visible:bg-blue-50';
    const label = document.createElement('span');
    label.className = 'min-w-0 wrap-anywhere text-slate-600';
    label.textContent = exercise.label;
    const result = document.createElement('span');
    result.className = succeeded
        ? 'shrink-0 font-mono font-medium tabular-nums'
        : 'shrink-0 font-medium text-rose-700 underline decoration-dotted underline-offset-4';
    result.textContent = succeeded ? `${formatTime(elapsed)} s` : '错误';
    summary.append(label, result);
    row.append(summary);
    if (!succeeded) addFailurePreview(row, summary, value);
    history.prepend(row);
    if (history.children.length > 10) history.lastElementChild.remove();
    emptyHistory.hidden = true;
    clearData.disabled = false;
}

function finishRound(typed, value) {
    const elapsed = performance.now() - startedAt;
    const succeeded = typed.length === expected.length
        && typed.every((character, index) => comparable(character) === expected[index]);
    const best = bestTimes.get(exercise.key);
    if (succeeded && (best === undefined || elapsed < best)) {
        bestTimes.set(exercise.key, elapsed);
        updateBestTime();
    }
    addHistory(succeeded, elapsed, value);
    resetRound();
    status.dataset.result = succeeded ? 'success' : 'error';
    status.textContent = succeeded ? `完成 · ${formatTime(elapsed)} s` : '错误';
}

function checkInput(event) {
    const value = input.value;
    if (!value) {
        if (startedAt !== null) {
            resetTimer();
            updateProgress([]);
        }
        return;
    }
    if (startedAt === null) {
        status.textContent = '';
        startedAt = performance.now();
        interval = setInterval(() => {
            timer.textContent = formatTime(performance.now() - startedAt);
        }, 40);
    }
    if (composing || event.isComposing) return;
    const typed = charactersOf(value);
    if (typed.length >= expected.length) finishRound(typed, value);
    else updateProgress(typed);
}

input.addEventListener('input', checkInput);
input.addEventListener('compositionstart', () => { composing = true; });
input.addEventListener('compositionend', (event) => {
    composing = false;
    // Give browsers that send a final input event time to commit the composition.
    setTimeout(() => checkInput(event), 0);
});
input.addEventListener('paste', (event) => event.preventDefault());
input.addEventListener('drop', (event) => event.preventDefault());

byId('restart').addEventListener('click', () => {
    resetRound();
    input.focus();
});
clearData.addEventListener('click', () => {
    history.replaceChildren();
    bestTimes.clear();
    updateBestTime();
    resetRound();
    emptyHistory.hidden = false;
    clearData.disabled = true;
    input.focus();
    status.dataset.result = 'success';
    status.textContent = '已清空';
});
presetMode.addEventListener('click', () => {
    if (mode !== 'preset') loadExercise('preset');
});
presetSelect.addEventListener('change', () => loadExercise('preset'));

function openEditor() {
    clearPressedKeys();
    customText.value = custom;
    customText.setCustomValidity('');
    customDialog.showModal();
}

customMode.addEventListener('click', () => {
    if (!custom) openEditor();
    else if (mode !== 'custom') loadExercise('custom');
});
editCustom.addEventListener('click', openEditor);
byId('cancelCustom').addEventListener('click', () => customDialog.close());
customText.addEventListener('input', () => customText.setCustomValidity(''));
byId('customForm').addEventListener('submit', (event) => {
    event.preventDefault();
    const text = normalizeText(customText.value);
    if (!text) {
        customText.setCustomValidity('请输入练习文本');
        customText.reportValidity();
        return;
    }
    custom = text;
    customDialog.close();
    loadExercise('custom');
    input.focus();
});

toggleKeyboard.addEventListener('click', () => {
    const show = keyboardPanel.hidden;
    keyboardPanel.hidden = !show;
    toggleKeyboard.setAttribute('aria-pressed', String(show));
    if (!show) clearPressedKeys();
});

window.addEventListener('keydown', (event) => {
    if (customDialog.open) return;
    if (event.key === 'Shift' || event.shiftKey) keyboard.dataset.shift = 'true';
    else delete keyboard.dataset.shift;
    if (event.key === 'Shift' || event.ctrlKey || event.metaKey || event.altKey || keyboardPanel.hidden) return;

    const element = resolveKeyElement(event);
    if (!element) return;

    cancelReleaseTimer(element);
    let state = 'active';
    if (document.activeElement === input && !composing && !event.isComposing
        && event.key && event.key.length === 1 && targetChar !== null) {
        state = comparable(event.key) === targetChar ? 'correct' : 'error';
    }
    element.dataset.pressed = state;
    pressedKeys.set(event.code || event.key, { element, pressedAt: performance.now() });
});

window.addEventListener('keyup', (event) => {
    if (event.key === 'Shift' || !event.shiftKey) delete keyboard.dataset.shift;
    const token = event.code || event.key;
    const entry = pressedKeys.get(token);
    if (!entry) return;
    pressedKeys.delete(token);
    releaseKeyElement(entry.element, entry.pressedAt);
});

window.addEventListener('blur', clearPressedKeys);
document.addEventListener('visibilitychange', () => {
    if (document.hidden) clearPressedKeys();
});

loadExercise('preset');
