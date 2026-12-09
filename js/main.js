// Interface da Roleta do Caos: eventos, modais, histórico e integração das partes.

import {
  MODES,
  MODE_ORDER,
  SEGMENT_COLORS,
  CONFETTI_COLORS,
  SPIN_DURATION,
} from './data.js';
import * as engine from './engine.js';
import { Wheel } from './wheel.js';
import { Confetti } from './fx.js';
import * as audio from './audio.js';

const state = engine.state;
const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => Array.from(document.querySelectorAll(selector));

const el = {
  wheel: $('#wheel'),
  wheelWrap: $('#wheelWrap'),
  hub: $('#hub'),
  modes: $('#modes'),
  hint: $('#modeHint'),
  combo: $('#combo'),
  comboStrip: $('#comboStrip'),
  statAvail: $('#statAvail'),
  statTotal: $('#statTotal'),
  progressBar: $('#progressBar'),
  drawnNote: $('#drawnNote'),
  roundPill: $('#roundPill'),
  exampleNote: $('#exampleNote'),
  btnReset: $('#btnReset'),
  history: $('#historyList'),
  btnClearHist: $('#btnClearHist'),
  btnEdit: $('#btnEdit'),
  btnSound: $('#btnSound'),
  btnFull: $('#btnFull'),
  editor: $('#editor'),
  editTabs: $('#editTabs'),
  editArea: $('#editArea'),
  editHint: $('#editHint'),
  editCount: $('#editCount'),
  editSave: $('#editSave'),
  editCancel: $('#editCancel'),
  editDefaults: $('#editDefaults'),
  editClose: $('#editClose'),
  result: $('#result'),
  resultEyebrow: $('#resultEyebrow'),
  resultName: $('#resultName'),
  resultRole: $('#resultRole'),
  resultChallenge: $('#resultChallenge'),
  resultAgain: $('#resultAgain'),
  resultClose: $('#resultClose'),
  toasts: $('#toasts'),
};

const wheel = new Wheel(el.wheel, { colors: SEGMENT_COLORS, onTick: audio.tick });
const resultConfetti = new Confetti($('#fxResult'));

let busy = false;
let visualMode = state.mode;
let lastFocus = null;
let editMode = state.mode;
let draft = {};
let resetArmed = false;
let resetTimer = 0;

const escapeHtml = (text) =>
  String(text).replace(/[&<>"']/g, (char) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  }[char]));

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const isTyping = (target) =>
  target instanceof Element && Boolean(target.closest('input, textarea, select, [contenteditable="true"]'));

/* ---------- Mensagens ---------- */

function toast(message) {
  const item = document.createElement('div');
  item.className = 'toast';
  item.textContent = message;
  el.toasts.append(item);
  while (el.toasts.children.length > 3) el.toasts.firstElementChild.remove();
  setTimeout(() => {
    item.classList.add('out');
    setTimeout(() => item.remove(), 260);
  }, 3200);
}

/* ---------- Renderização ---------- */

function renderModes() {
  $$('.mode').forEach((button) => {
    const active = button.dataset.mode === visualMode && !state.settings.caos;
    button.classList.toggle('active', active);
    button.setAttribute('aria-selected', String(active));
    button.tabIndex = active ? 0 : -1;
  });
}

function renderHint() {
  if (state.settings.caos) {
    el.hint.textContent = 'Modo caos: um giro sorteia quem, a função e o desafio.';
  } else {
    el.hint.textContent = MODES[state.mode].hint;
  }
}

function renderWheel() {
  const mode = state.settings.caos ? 'nomes' : state.mode;
  visualMode = mode;
  const items = engine.availableItems(mode);
  wheel.setItems(items);
  el.wheel.setAttribute('aria-label', MODES[mode].wheelLabel);
  el.hub.disabled = busy;
  renderModes();
  renderHint();
}

function renderRound() {
  const stats = engine.roundStats();
  el.statAvail.textContent = stats.available;
  el.statTotal.textContent = `de ${stats.total} na lista`;
  el.progressBar.style.width = `${stats.progress}%`;
  el.roundPill.textContent = stats.enabled ? 'Sem repetir' : 'Livre';
  el.roundPill.classList.toggle('off', !stats.enabled);

  if (!stats.total) {
    el.drawnNote.textContent = 'Adicione os nomes da turma para começar.';
  } else if (!stats.enabled) {
    el.drawnNote.textContent = `${stats.drawn} já sorteados · repetição liberada`;
  } else if (!stats.available) {
    el.drawnNote.textContent = 'Todos os nomes já foram sorteados.';
  } else {
    el.drawnNote.textContent = `${stats.drawn} de ${stats.total} já sorteados nesta rodada.`;
  }

  el.btnReset.disabled = stats.drawn === 0;
  el.exampleNote.hidden = !engine.isDefaultList('nomes');
}

function renderHistory() {
  if (!state.history.length) {
    el.history.innerHTML = '<li class="empty">Nada por aqui ainda. Gire a roleta!</li>';
    el.btnClearHist.disabled = true;
    return;
  }
  el.btnClearHist.disabled = false;
  el.history.innerHTML = state.history
    .slice(0, 8)
    .map((entry) => {
      if (entry.mode === 'caos') {
        return `<li class="hist caos">
          <span class="dot" aria-hidden="true"></span>
          <div><strong>${escapeHtml(entry.label)}</strong>
          <small>${escapeHtml(entry.role)} · ${escapeHtml(entry.challenge)}</small></div>
          <time>${engine.timeLabel(entry.ts)}</time></li>`;
      }
      return `<li class="hist ${entry.mode}">
        <span class="dot" aria-hidden="true"></span>
        <div><strong>${escapeHtml(entry.label)}</strong>
        <small>${MODES[entry.mode].label.replace(/s$/, '')}</small></div>
        <time>${engine.timeLabel(entry.ts)}</time></li>`;
    })
    .join('');
}

function renderSound() {
  const on = state.settings.som;
  el.btnSound.classList.toggle('is-off', !on);
  el.btnSound.setAttribute('aria-pressed', String(on));
  el.btnSound.setAttribute('aria-label', on ? 'Desligar som' : 'Ligar som');
  el.btnSound.title = on ? 'Som ligado (M)' : 'Som desligado (M)';
}

function renderComboStrip() {
  el.comboStrip.hidden = !state.settings.caos;
  el.comboStrip.querySelectorAll('.slot').forEach((slot) => {
    const mode = slot.dataset.slot;
    const value = slot.querySelector('strong');
    const picked = slot.dataset.value || '';
    value.textContent = picked || '—';
    value.classList.toggle('filled', Boolean(picked));
    slot.classList.toggle('done', Boolean(picked));
    slot.setAttribute('aria-label', `${MODES[mode].label}: ${picked || 'aguardando'}`);
  });
}

function renderCombo() {
  el.combo.checked = state.settings.caos;
  document.body.classList.toggle('caos-on', state.settings.caos);
}

function renderAll() {
  renderWheel();
  renderRound();
  renderHistory();
  renderSound();
  renderCombo();
  renderComboStrip();
}

/* ---------- Sorteio ---------- */

function setBusy(value) {
  busy = value;
  document.body.classList.toggle('is-spinning', value);
  el.hub.classList.toggle('is-spinning', value);
  el.hub.disabled = value;
  el.hub.setAttribute('aria-busy', String(value));
  $$('.mode').forEach((button) => {
    button.disabled = value;
  });
}

function celebrate(level = 0) {
  const width = window.innerWidth;
  const height = window.innerHeight;
  const amount = 70 + level * 35;
  resultConfetti.burst(width * 0.1, height * 0.96, {
    count: amount,
    colors: CONFETTI_COLORS,
    power: 26 + level * 3,
    spread: Math.PI * 0.3,
    angle: -Math.PI / 2.6,
  });
  resultConfetti.burst(width * 0.9, height * 0.96, {
    count: amount,
    colors: CONFETTI_COLORS,
    power: 26 + level * 3,
    spread: Math.PI * 0.3,
    angle: -Math.PI / 1.6,
  });
}

function emptyMessage(mode) {
  const list = state.lists[mode];
  if (mode === 'nomes' && list.length && !engine.availableItems('nomes').length) {
    toast('Todos os nomes já foram sorteados. Recomece a rodada ou desligue o “sem repetir”.');
    return;
  }
  const name = MODES[mode].label.toLowerCase();
  toast(`Adicione ${name} em “Editar listas” para girar.`);
  openEditor(mode);
}

function setComboSlot(mode, value) {
  const slot = el.comboStrip.querySelector(`[data-slot="${mode}"]`);
  if (!slot) return;
  slot.dataset.value = value;
  renderComboStrip();
}

function clearComboSlots() {
  el.comboStrip.querySelectorAll('.slot').forEach((slot) => {
    delete slot.dataset.value;
  });
  renderComboStrip();
}

function finishSingle(mode, picked) {
  if (mode === 'nomes') engine.markDrawn('nomes', picked);
  engine.addHistory({ mode, label: picked });
  engine.save();
  renderAll();
  showResult({ mode, name: picked });
  celebrate(mode === 'nomes' ? 1 : 0);
  audio.fanfare(mode === 'nomes' ? 1 : 0);
}

async function spinOnce() {
  if (busy) return;
  const mode = state.mode;
  const items = engine.availableItems(mode);
  if (!items.length) {
    emptyMessage(mode);
    return;
  }

  closeResult(true);
  setBusy(true);
  clearComboSlots();
  visualMode = mode;
  wheel.setItems(items);
  renderModes();
  renderHint();
  audio.unlock();
  audio.whoosh();

  const index = engine.randomIndex(items.length);
  await wheel.spinTo(index, SPIN_DURATION[mode]);
  const picked = items[index];

  setBusy(false);
  finishSingle(mode, picked);
}

async function spinCombo() {
  if (busy) return;
  const stages = MODE_ORDER;
  for (const mode of stages) {
    if (!engine.availableItems(mode).length) {
      emptyMessage(mode);
      return;
    }
  }

  closeResult(true);
  setBusy(true);
  clearComboSlots();
  audio.unlock();
  const picked = {};

  for (const mode of stages) {
    visualMode = mode;
    renderModes();
    renderHint();
    const items = engine.availableItems(mode);
    wheel.setItems(items);
    await delay(220);

    if (mode === 'nomes') audio.whoosh();
    else audio.stage();

    const index = engine.randomIndex(items.length);
    await wheel.spinTo(index, SPIN_DURATION[mode] * 0.82);
    picked[mode] = items[index];
    setComboSlot(mode, picked[mode]);

    if (mode === 'nomes') {
      engine.markDrawn('nomes', picked.nomes);
      engine.save();
      renderRound();
    }

    if (mode !== 'desafios') {
      audio.stage();
      await delay(620);
    }
  }

  engine.addHistory({
    mode: 'caos',
    label: picked.nomes,
    role: picked.funcoes,
    challenge: picked.desafios,
  });
  engine.save();

  visualMode = state.mode;
  renderAll();
  setBusy(false);
  showResult({
    mode: 'caos',
    name: picked.nomes,
    role: picked.funcoes,
    challenge: picked.desafios,
  });
  celebrate(2);
  audio.fanfare(2);
}

function spin() {
  if (busy) return;
  if (state.settings.caos) spinCombo();
  else spinOnce();
}

/* ---------- Resultado ---------- */

function showResult({ mode, name, role, challenge }) {
  el.result.dataset.mode = mode;
  el.resultEyebrow.textContent = mode === 'caos' ? 'Combo do caos' : MODES[mode].eyebrow;
  el.resultName.textContent = name;
  el.resultName.classList.toggle('long', name.length > 16);

  const setLine = (node, value) => {
    node.hidden = !value;
    if (value) node.querySelector('strong').textContent = value;
  };
  setLine(el.resultRole, role);
  setLine(el.resultChallenge, challenge);

  el.result.hidden = false;
  requestAnimationFrame(() => el.result.classList.add('open'));
  document.body.classList.add('locked');
  lastFocus = document.activeElement;
  el.resultAgain.focus({ preventScroll: true });
}

function closeResult(immediate = false) {
  if (el.result.hidden) return;
  el.result.classList.remove('open');
  document.body.classList.remove('locked');
  const hide = () => {
    el.result.hidden = true;
    el.result.classList.remove('open');
  };
  if (immediate) hide();
  else setTimeout(hide, 220);
  if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
}

/* ---------- Editor de listas ---------- */

function countItems(text) {
  const lines = text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
  const parsed = lines.length === 1 && lines[0].includes(',')
    ? lines[0].split(',')
    : lines;
  return parsed.map((line) => line.trim()).filter(Boolean).length;
}

function updateEditCount() {
  const count = countItems(el.editArea.value);
  el.editCount.textContent = `${count} ${count === 1 ? 'item' : 'itens'}`;
  el.editSave.disabled = count === 0;
}

function loadEditTab(mode) {
  editMode = mode;
  el.editArea.value = draft[mode];
  el.editHint.textContent = MODES[mode].help;
  $$('.edit-tab').forEach((button) => {
    const active = button.dataset.edit === mode;
    button.classList.toggle('active', active);
    button.setAttribute('aria-selected', String(active));
  });
  updateEditCount();
}

function openEditor(mode = state.mode) {
  if (busy) return;
  draft = {};
  MODE_ORDER.forEach((key) => {
    draft[key] = state.lists[key].join('\n');
  });
  loadEditTab(mode);
  el.editor.hidden = false;
  document.body.classList.add('locked');
  lastFocus = document.activeElement;
  requestAnimationFrame(() => {
    el.editor.classList.add('open');
    el.editArea.focus({ preventScroll: true });
  });
}

function closeEditor() {
  el.editor.classList.remove('open');
  document.body.classList.remove('locked');
  setTimeout(() => {
    el.editor.hidden = true;
  }, 200);
  if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
}

function saveEditor() {
  draft[editMode] = el.editArea.value;
  let removed = 0;
  let empty = false;
  for (const mode of MODE_ORDER) {
    const result = engine.setList(mode, draft[mode]);
    removed += result.removed;
    if (result.empty) empty = true;
  }
  engine.save();
  closeEditor();
  renderAll();
  audio.click();
  if (empty) toast('Uma das listas ficou vazia. Você pode preenchê-la depois.');
  else if (removed) toast(`Listas salvas. ${removed} ${removed === 1 ? 'item repetido foi removido' : 'itens repetidos foram removidos'}.`);
  else toast('Listas salvas.');
}

/* ---------- Ações ---------- */

function toggleSound() {
  state.settings.som = !state.settings.som;
  audio.setEnabled(state.settings.som);
  engine.save();
  renderSound();
  if (state.settings.som) audio.click();
  toast(state.settings.som ? 'Som ligado' : 'Som desligado');
}

async function toggleFullscreen() {
  try {
    if (!document.fullscreenElement) {
      await document.documentElement.requestFullscreen();
    } else {
      await document.exitFullscreen();
    }
  } catch {
    toast('Este navegador não liberou a tela cheia.');
  }
}

function renderFullscreen() {
  const active = Boolean(document.fullscreenElement);
  el.btnFull.classList.toggle('is-on', active);
  el.btnFull.setAttribute('aria-label', active ? 'Sair da tela cheia' : 'Entrar em tela cheia');
  el.btnFull.title = active ? 'Sair da tela cheia (F)' : 'Tela cheia (F)';
}

function armReset() {
  if (resetArmed) return;
  resetArmed = true;
  el.btnReset.dataset.armed = 'true';
  el.btnReset.textContent = 'Confirmar recomeço?';
  resetTimer = setTimeout(disarmReset, 3200);
}

function disarmReset() {
  resetArmed = false;
  clearTimeout(resetTimer);
  delete el.btnReset.dataset.armed;
  el.btnReset.textContent = 'Recomeçar rodada';
}

function resetRound() {
  if (!resetArmed) {
    armReset();
    return;
  }
  disarmReset();
  engine.resetRound();
  engine.save();
  renderAll();
  audio.click();
  toast('Rodada reiniciada. Todos os nomes voltaram.');
}

function toggleCaos(force) {
  state.settings.caos = typeof force === 'boolean' ? force : !state.settings.caos;
  engine.save();
  visualMode = state.mode;
  renderAll();
  audio.click();
  if (state.settings.caos) toast('Modo caos: quem, função e desafio no mesmo giro.');
}

/* ---------- Eventos ---------- */

el.hub.addEventListener('click', spin);
el.btnEdit.addEventListener('click', () => openEditor(state.mode));
el.btnSound.addEventListener('click', toggleSound);
el.btnFull.addEventListener('click', toggleFullscreen);
el.btnReset.addEventListener('click', resetRound);
el.btnClearHist.addEventListener('click', () => {
  engine.clearHistory();
  engine.save();
  renderHistory();
  toast('Histórico limpo.');
});
el.exampleNote.addEventListener('click', (event) => {
  event.preventDefault();
  openEditor('nomes');
});

el.combo.addEventListener('change', () => toggleCaos(el.combo.checked));

el.modes.addEventListener('click', (event) => {
  const button = event.target.closest('.mode');
  if (!button || busy) return;
  state.mode = button.dataset.mode;
  if (state.settings.caos) state.settings.caos = false;
  engine.save();
  visualMode = state.mode;
  renderAll();
  audio.click();
});

el.modes.addEventListener('keydown', (event) => {
  if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
  event.preventDefault();
  const buttons = $$('.mode');
  const index = buttons.findIndex((button) => button.dataset.mode === state.mode);
  const next = (index + (event.key === 'ArrowRight' ? 1 : -1) + buttons.length) % buttons.length;
  buttons[next].focus();
  buttons[next].click();
});

el.resultClose.addEventListener('click', () => closeResult());
el.resultAgain.addEventListener('click', () => {
  closeResult(true);
  setTimeout(spin, 180);
});
el.result.addEventListener('click', (event) => {
  if (event.target === el.result) closeResult();
});

el.editTabs.addEventListener('click', (event) => {
  const button = event.target.closest('.edit-tab');
  if (!button) return;
  draft[editMode] = el.editArea.value;
  loadEditTab(button.dataset.edit);
});
el.editArea.addEventListener('input', updateEditCount);
el.editSave.addEventListener('click', saveEditor);
el.editCancel.addEventListener('click', closeEditor);
el.editClose.addEventListener('click', closeEditor);
el.editDefaults.addEventListener('click', () => {
  el.editArea.value = MODES[editMode].defaults.join('\n');
  updateEditCount();
  toast('Lista padrão carregada. Clique em “Salvar listas” para aplicar.');
});
el.editor.addEventListener('click', (event) => {
  if (event.target === el.editor) closeEditor();
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Tab') {
    const dialog = el.result.hidden ? (el.editor.hidden ? null : el.editor) : el.result;
    if (!dialog) return;
    const focusables = Array.from(
      dialog.querySelectorAll('button:not([disabled]), textarea, input, [tabindex="0"]'),
    ).filter((node) => node.offsetParent !== null);
    if (!focusables.length) return;
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
    return;
  }

  if (event.key === 'Escape') {
    if (!el.result.hidden) {
      closeResult();
      return;
    }
    if (!el.editor.hidden) closeEditor();
    return;
  }

  if (!el.result.hidden || !el.editor.hidden || isTyping(event.target)) return;

  if (event.code === 'Space' || event.key === 'Enter') {
    if (event.target instanceof HTMLButtonElement) return;
    event.preventDefault();
    spin();
  } else if (event.key === 'f' || event.key === 'F') {
    event.preventDefault();
    toggleFullscreen();
  } else if (event.key === 'm' || event.key === 'M') {
    event.preventDefault();
    toggleSound();
  }
});

document.addEventListener('fullscreenchange', renderFullscreen);

// Retoma o contexto de áudio no primeiro toque/tecla.
document.addEventListener('pointerdown', audio.unlock, { once: true });
document.addEventListener('keydown', audio.unlock, { once: true });

/* ---------- Início ---------- */

engine.load();
audio.setEnabled(state.settings.som);
visualMode = state.mode;
renderAll();
renderFullscreen();

if (!engine.isDefaultList('nomes')) {
  el.exampleNote.hidden = true;
}
