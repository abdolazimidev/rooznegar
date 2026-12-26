import { get } from 'svelte/store';
import { sanitize } from './sanitize.js';
import { settings, week, wdone, locked, brushes, diary, cats, goals, lastBackup, templates, bgPhoto, setBgPhoto } from './store.js';

export function buildBackup() {
  return {
    app: 'rooznegar', format: 2, at: new Date().toISOString(),
    data: { settings: get(settings), week: get(week), wdone: get(wdone), locked: get(locked), brushes: get(brushes), diary: get(diary), cats: get(cats), goals: get(goals), templates: get(templates), bgPhoto: get(bgPhoto) }
  };
}

export function downloadBackup() {
  const b = buildBackup();
  const blob = new Blob([JSON.stringify(b, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = `rooznegar-backup-${b.at.slice(0, 10)}.json`;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 3000);
  lastBackup.set(b.at);
}

export async function copyBackup() {
  const b = buildBackup();
  await navigator.clipboard.writeText(JSON.stringify(b));
  lastBackup.set(b.at);
}

export function parseBackup(text) {
  let b;
  try { b = JSON.parse(text); } catch { throw new Error('این فایل خوانده نشد؛ JSON معتبر نیست.'); }
  if (!b || b.app !== 'rooznegar' || !b.data) throw new Error('این فایل، بکاپ روز‌نگار نیست.');
  const d = b.data;
  if (!Array.isArray(d.cats) || !Array.isArray(d.goals) || typeof d.settings !== 'object')
    throw new Error('ساختار فایل بکاپ ناقص است.');
  return b;
}

export function applyBackup(b) {
  const d = b.data;
  settings.set({ ...get(settings), ...d.settings });
  if (d.week && typeof d.week === 'object') { week.set(d.week); wdone.set(d.wdone || {}); }
  if (Array.isArray(d.brushes)) brushes.set(d.brushes);
  locked.set(d.locked || {});
  if (d.diary && typeof d.diary === 'object') diary.set(Object.fromEntries(Object.entries(d.diary).map(([k, v]) => [k, sanitize(v)])));
  if (Array.isArray(d.templates)) templates.set(d.templates);
  cats.set(d.cats); goals.set(d.goals);
  if (typeof d.bgPhoto === 'string' && (d.bgPhoto === '' || d.bgPhoto.startsWith('data:image/jpeg;base64,'))) setBgPhoto(d.bgPhoto);
}
