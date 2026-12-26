import { writable } from 'svelte/store';

function read(key, init) {
  try { const s = localStorage.getItem(key); if (s !== null) return JSON.parse(s); } catch {}
  return init;
}
function persist(key, st) {
  st.subscribe((x) => { try { localStorage.setItem(key, JSON.stringify(x)); } catch {} });
  return st;
}
const persisted = (key, init) => persist(key, writable(read(key, init)));

export const uid = () => Math.random().toString(36).slice(2, 10);

const DEFAULTS = { mode: 'dark', season: 'auto', main: 'fa', digits: 'fa', wakeStart: 6, wakeEnd: 23, noteSize: 16, noteFont: 'Vazirmatn', tz: 'Asia/Tehran',
  uiGlass: 55, uiBlur: 16, uiSat: 150, uiLight: 55, uiRadius: 100, uiShadow: 50, uiBgDim: 6 };
const _s0 = { ...DEFAULTS, ...read('rz_settings', {}) };
delete _s0.glassFx;
export const settings = persist('rz_settings', writable(_s0));

export const week = persist('rz_week3', writable(read('rz_week3', null) || {}));
export const locked = persisted('rz_locked', {});
export const weekOf = persisted('rz_weekof', null);
export const prevWeek = persisted('rz_prevweek', null);
export const templates = persisted('rz_templates', []);
export const wdone = persisted('rz_wdone', {});
export const brushes = persisted('rz_brushes', []);

function loadDiary() {
  const d = read('rz_diary', null);
  if (d && typeof d === 'object' && !Array.isArray(d)) return d;
  const out = {};
  const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  for (const n of read('rz_notes', [])) {
    if (!n || !n.body) continue;
    const day = new Date(n.at || Date.now()).toISOString().slice(0, 10);
    out[day] = (out[day] || '') + '<div>' + esc((n.title ? n.title + ': ' : '') + n.body).replace(/\n/g, '</div><div>') + '</div>';
  }
  return out;
}
export const diary = persist('rz_diary', writable(loadDiary()));

function loadCats() {
  const c = read('rz_cats', []);
  const old = ['کار', 'یادگیری', 'سلامتی', 'شخصی'];
  if (Array.isArray(c) && c.length === 4 && c.every((x, i) => x.name === old[i] && x.id === 'c' + (i + 1))) return [];
  return c;
}
export const cats = persist('rz_cats', writable(loadCats()));
export const goals = persisted('rz_goals', []);
export const lastBackup = persisted('rz_last_backup', null);

export const bgPhoto = writable(read('rz_bgphoto', ''));
export function setBgPhoto(data) {
  try {
    if (data) localStorage.setItem('rz_bgphoto', JSON.stringify(data));
    else localStorage.removeItem('rz_bgphoto');
  } catch { return false; }
  bgPhoto.set(data);
  return true;
}
