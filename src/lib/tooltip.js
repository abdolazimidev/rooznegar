export function installTooltips() {
  const tip = document.createElement('div');
  tip.className = 'tipbox'; tip.setAttribute('role', 'tooltip');
  document.body.appendChild(tip);
  let cur = null, timer;
  const hide = () => { clearTimeout(timer); tip.classList.remove('on'); cur = null; };
  const show = (el) => {
    const text = el.getAttribute('data-tip');
    if (!text) return;
    tip.textContent = text; tip.classList.add('on');
    const r = el.getBoundingClientRect(), w = tip.offsetWidth, h = tip.offsetHeight;
    let x = r.left + r.width / 2 - w / 2, y = r.top - h - 8;
    if (y < 6) y = r.bottom + 8;
    x = Math.max(6, Math.min(innerWidth - w - 6, x));
    tip.style.transform = `translate(${x}px, ${y}px)`;
  };
  document.addEventListener('mouseover', (e) => {
    const el = e.target.closest && e.target.closest('[title],[data-tip]');
    if (!el || el === cur) return;
    if (el.hasAttribute('title')) { el.setAttribute('data-tip', el.getAttribute('title')); el.removeAttribute('title'); }
    cur = el; clearTimeout(timer); timer = setTimeout(() => show(el), 350);
  });
  document.addEventListener('mouseout', (e) => { if (cur && !cur.contains(e.relatedTarget)) hide(); });
  document.addEventListener('mousedown', hide, true);
  document.addEventListener('scroll', hide, true);
}
