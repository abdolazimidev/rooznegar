const TAGS = new Set(['DIV', 'P', 'BR', 'B', 'STRONG', 'I', 'EM', 'U', 'S', 'STRIKE', 'SPAN', 'UL', 'OL', 'LI', 'H2', 'H3', 'BLOCKQUOTE', 'MARK', 'HR']);
const CSS = /^(color|background-color|text-align|font-weight|font-style|text-decoration|text-decoration-line)$/;
export const FONTS = ['Vazirmatn', 'Tahoma', 'Segoe UI', 'Arial', 'Times New Roman', 'Georgia', 'Calibri', 'Cambria', 'Sakkal Majalla', 'Traditional Arabic', 'Consolas', 'Courier New'];
const SAFE_VAL = /^[#a-zA-Z0-9(),.\s%-]+$/;

export function sanitize(html) {
  if (typeof html !== 'string' || !html) return '';
  const doc = new DOMParser().parseFromString('<body>' + html + '</body>', 'text/html');
  const walk = (node) => {
    for (const el of [...node.childNodes]) {
      if (el.nodeType === 3) continue;
      if (el.nodeType !== 1) { el.remove(); continue; }
      if (!TAGS.has(el.tagName)) {
        walk(el); el.replaceWith(...el.childNodes); continue;
      }
      const style = (el.getAttribute('style') || '').split(';').map((x) => { const i = x.indexOf(':'); return i < 0 ? [] : [x.slice(0, i).trim().toLowerCase(), x.slice(i + 1).trim()]; })
        .map(([k, v]) => {
          if (!k) return '';
          if (k === 'font-family') { const f = v.split(',')[0].replace(/["']/g, '').trim(); return FONTS.includes(f) ? 'font-family:' + f : ''; }
          return CSS.test(k) && SAFE_VAL.test(v) ? k + ':' + v : '';
        }).filter(Boolean).join(';');
      const ck = el.tagName === 'DIV' ? el.getAttribute('data-ck') : null;
      const dir = el.getAttribute('dir');
      const man = el.getAttribute('data-man');
      for (const a of [...el.attributes]) el.removeAttribute(a.name);
      if (ck === '0' || ck === '1') el.setAttribute('data-ck', ck);
      if (dir === 'rtl' || dir === 'ltr') el.setAttribute('dir', dir);
      if (man === '1') el.setAttribute('data-man', '1');
      if (style) el.setAttribute('style', style);
      walk(el);
    }
  };
  walk(doc.body);
  return doc.body.innerHTML;
}
