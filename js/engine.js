// Estado da aplicação, persistência em localStorage e regras de sorteio.

import {
  MODES,
  MODE_ORDER,
  STORAGE_KEY,
  HISTORY_LIMIT,
  MAX_ITEMS,
  MAX_ITEM_LENGTH,
} from './data.js';

const clone = (value) => JSON.parse(JSON.stringify(value));

function defaults() {
  const lists = {};
  for (const mode of MODE_ORDER) lists[mode] = MODES[mode].defaults.slice();
  return {
    version: 1,
    mode: 'nomes',
    lists,
    settings: { som: true, semRepetir: true, caos: false },
    drawn: { nomes: [], funcoes: [], desafios: [] },
    history: [],
  };
}

export const state = defaults();

const isString = (value) => typeof value === 'string';

function cleanList(raw, fallback) {
  if (!Array.isArray(raw)) return fallback.slice();
  const seen = new Set();
  const list = [];
  for (const item of raw) {
    if (!isString(item)) continue;
    const text = item.replace(/\s+/g, ' ').trim().slice(0, MAX_ITEM_LENGTH);
    const key = text.toLocaleLowerCase('pt-BR');
    if (!text || seen.has(key)) continue;
    seen.add(key);
    list.push(text);
    if (list.length >= MAX_ITEMS) break;
  }
  return list;
}

export function load() {
  const base = defaults();
  let saved = null;
  try {
    saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
  } catch {
    saved = null;
  }
  if (!saved || typeof saved !== 'object') return base;

  const lists = {};
  for (const mode of MODE_ORDER) {
    lists[mode] = cleanList(saved.lists?.[mode], base.lists[mode]);
  }

  const settings = {
    som: saved.settings?.som !== false,
    semRepetir: saved.settings?.semRepetir !== false,
    caos: saved.settings?.caos === true,
  };

  // Só mantém nomes que ainda existem na lista atual.
  const drawn = { nomes: [], funcoes: [], desafios: [] };
  for (const mode of MODE_ORDER) {
    const valid = new Set(lists[mode].map((item) => item.toLocaleLowerCase('pt-BR')));
    const raw = Array.isArray(saved.drawn?.[mode]) ? saved.drawn[mode] : [];
    drawn[mode] = raw.filter(
      (item) => isString(item) && valid.has(item.toLocaleLowerCase('pt-BR')),
    );
  }

  const history = Array.isArray(saved.history)
    ? saved.history
        .filter((entry) => entry && isString(entry.id) && entry.ts)
        .slice(0, HISTORY_LIMIT)
    : [];

  const mode = MODE_ORDER.includes(saved.mode) ? saved.mode : 'nomes';

  Object.assign(state, { mode, lists, settings, drawn, history });
  return state;
}

export function save() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Navegação privada ou armazenamento cheio: o app continua funcionando na sessão.
  }
}

/** Inteiro uniforme entre 0 e max-1 usando crypto, com rejeição de módulo. */
export function randomIndex(max) {
  if (max <= 0) return 0;
  const limit = Math.floor(0xffffffff / max) * max;
  const buffer = new Uint32Array(1);
  let value = 0;
  do {
    crypto.getRandomValues(buffer);
    value = buffer[0];
  } while (value >= limit);
  return value % max;
}

const keyOf = (text) => text.toLocaleLowerCase('pt-BR');

export function isDrawn(mode, item) {
  return state.drawn[mode].some((entry) => keyOf(entry) === keyOf(item));
}

/** Itens que podem aparecer agora: sem repetição apenas para participantes. */
export function availableItems(mode = state.mode) {
  const list = state.lists[mode];
  if (mode !== 'nomes' || !state.settings.semRepetir) return list.slice();
  return list.filter((item) => !isDrawn(mode, item));
}

export function markDrawn(mode, item) {
  if (isDrawn(mode, item)) return;
  state.drawn[mode].push(item);
}

export function resetRound() {
  for (const mode of MODE_ORDER) state.drawn[mode] = [];
}

export function setList(mode, rawText) {
  const lines = rawText
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
  const parsed = lines.length === 1 && lines[0].includes(',')
    ? lines[0].split(',').map((line) => line.trim()).filter(Boolean)
    : lines;
  const previous = state.lists[mode];
  const list = cleanList(parsed, previous);
  state.lists[mode] = list;
  const valid = new Set(list.map(keyOf));
  state.drawn[mode] = state.drawn[mode].filter((item) => valid.has(keyOf(item)));
  return {
    list,
    removed: Math.max(0, parsed.length - list.length),
    empty: list.length === 0,
  };
}

export function addHistory(entry) {
  const record = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    ts: Date.now(),
    ...entry,
  };
  state.history.unshift(record);
  state.history = state.history.slice(0, HISTORY_LIMIT);
  return record;
}

export function clearHistory() {
  state.history = [];
}

export function timeLabel(ts) {
  return new Date(ts).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
}

export function roundStats() {
  const total = state.lists.nomes.length;
  const drawn = state.drawn.nomes.length;
  const available = availableItems('nomes').length;
  return {
    total,
    drawn,
    available,
    progress: total ? Math.round((drawn / total) * 100) : 0,
    enabled: state.settings.semRepetir,
  };
}

export function isDefaultList(mode) {
  const list = state.lists[mode];
  const base = MODES[mode].defaults;
  return list.length === base.length && list.every((item, index) => item === base[index]);
}

export function resetDefaults() {
  return clone(defaults());
}
