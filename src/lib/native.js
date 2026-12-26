let lastKey = '';

export async function applyNative(mode, hasPhoto) {
  const root = document.documentElement;
  const desktop = mode === 'glass' && !hasPhoto;
  const key = mode + ':' + desktop;
  if (key === lastKey) return;
  lastKey = key;
  if (!('__TAURI_INTERNALS__' in window)) { root.dataset.native = 'off'; return; }
  try {
    const { getCurrentWindow } = await import('@tauri-apps/api/window');
    const w = getCurrentWindow();
    await w.setTheme(mode === 'light' ? 'light' : 'dark');
    if (desktop) {
      root.dataset.native = 'on';
      await w.setEffects({ effects: ['blur'] });
    } else {
      root.dataset.native = 'off';
      await w.clearEffects();
    }
  } catch (e) {
    console.warn(e);
  }
}
