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

loadExercise('preset');
