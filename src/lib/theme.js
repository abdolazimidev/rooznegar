export const GLASS_DEFAULTS = { uiGlass: 55, uiBlur: 16, uiSat: 150, uiLight: 55, uiShadow: 50, uiBgDim: 6, uiRadius: 100 };
export function applyTheme(s) {
  if (typeof document === 'undefined') return;
  const st = document.documentElement.style, set = (k, v) => st.setProperty(k, v), d = GLASS_DEFAULTS;
  const n = (k) => (typeof s[k] === 'number' ? s[k] : d[k]);
  set('--ga', String(n('uiGlass') / 100));
  set('--blur-px', n('uiBlur') + 'px');
  set('--sat', String(n('uiSat') / 100));
  set('--lt', String(n('uiLight') / 100));
  set('--rk', String(n('uiRadius') / 100));
  set('--sh', String(n('uiShadow') / 100));
  set('--bgp', n('uiBgDim') + '%');
  set('--photo', String((45 + n('uiBgDim')) / 100));
    for (const k of ['--accent', '--rgb', '--on-accent', '--accent-text']) st.removeProperty(k);
}
