<script>
  import Select from '../lib/Select.svelte';
  import { onMount, onDestroy } from 'svelte';
  import mapUrl from '../assets/worldmap.svg';
  import { settings } from '../lib/store.js';
  import { ZONES } from '../lib/zones.js';
  import { zoneOffset, clockIn, faDigits } from '../lib/dates.js';
  import { sunPos, nightPath, sunElevation } from '../lib/sun.js';

  let now = new Date(), t;
  onMount(() => (t = setInterval(() => { if (!document.hidden) now = new Date(); }, 1000)));
  onDestroy(() => clearInterval(t));

  const N = (x) => ($settings.digits === 'fa' ? faDigits(x) : x);
  const lab = (o) => { const a = Math.abs(o), h = Math.floor(a), m = Math.round((a - h) * 60); return 'UTC' + (o < 0 ? '−' : '+') + N(h) + (m ? ':' + N(String(m).padStart(2, '0')) : ''); };
  const dur = (o) => { const a = Math.abs(o), h = Math.floor(a), m = Math.round((a - h) * 60); return (h ? N(h) + ' ساعت' : '') + (h && m ? ' و ' : '') + (m ? N(m) + ' دقیقه' : ''); };
  const px = (lon) => ((lon + 180) / 360) * 100 + '%';
  const py = (lat) => ((84 - lat) / 142) * 100 + '%';

  $: z = ZONES.find((x) => x[0] === $settings.tz) || ZONES.find((x) => x[0] === 'Asia/Tehran');
  $: off = zoneOffset(z[0], now);
  $: sun = sunPos(now);
  $: night = nightPath(sun);
  $: isDay = sunElevation(z[2], z[3], sun) > 0;
  $: options = ZONES.map((c) => ({ id: c[0], name: c[1], o: zoneOffset(c[0], now) })).sort((a, b) => a.o - b.o || a.name.localeCompare(b.name, 'fa'));
  $: tehran = zoneOffset('Asia/Tehran', now);
  $: diff = off === tehran ? 'هم‌ساعت با تهران' : dur(off - tehran) + (off > tehran ? ' جلوتر از تهران' : ' عقب‌تر از تهران');
  const ruler = Array.from({ length: 27 }, (_, i) => i - 12);
  const pick = (id) => settings.update((s) => ({ ...s, tz: id }));
</script>

<div class="pick"><span>شهر / منطقه</span>
  <Select value={$settings.tz} options={options.map((c) => ({ v: c.id, l: c.name + ' · ' + lab(c.o) }))} label="شهر یا منطقه" width="min(100%, 340px)" on:change={(e) => pick(e.detail)} />
</div>

<div class="map" role="img" aria-label="نقشه‌ی جهان؛ {z[1]}">
  <div class="stripes" />
  <div class="band" style="left:{((off * 15 - 7.5 + 180) / 360) * 100}%" />
  <img src={mapUrl} alt="" />
  <svg viewBox="0 0 720 284" preserveAspectRatio="none" aria-hidden="true"><path d={night} class="night" /></svg>
  <div class="greenwich" /><span class="gw">گرینویچ</span>
  <span class="tag" style="left:{((off * 15 + 180) / 360) * 100}%">{lab(off)}</span>
  <i class="halo" style="left:{px(z[3])};top:{py(z[2])}" />
  <i class="pin" style="left:{px(z[3])};top:{py(z[2])}" />
  <span class="city" style="left:{px(z[3])};top:{py(z[2])}">{z[1]}</span>
</div>
<div class="ruler"><div class="rw">{#each ruler as h}<div class:act={Math.abs(h - off) <= 0.5}>{h === 0 ? N(0) : (h < 0 ? '−' : '+') + N(Math.abs(h))}</div>{/each}</div></div>

<div class="stats">
  <div class="s a"><span class="muted">ساعت در {z[1]}</span><b dir="ltr">{N(clockIn(z[0], now, true))}</b><em>{isDay ? 'الان روز است' : 'الان شب است'}</em></div>
  <div class="s"><span class="muted">گرینویچ (UTC)</span><b dir="ltr">{N(clockIn('UTC', now, true))}</b><em class="muted">{lab(off)}</em></div>
  <div class="s"><span class="muted">اختلاف با تهران</span><b class="sm">{diff}</b></div>
</div>

<style>
  .pick { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; } .pick select { min-width: 260px; }
  .map { position: relative; direction: ltr; width: 100%; aspect-ratio: 720 / 284; border-radius: 26px 26px 0 0; overflow: hidden; background: var(--field); border: 1px solid var(--border); margin-top: 14px; }
  .map > * { position: absolute; pointer-events: none; }
  .stripes { top: 0; bottom: 0; left: -2.0833%; width: 104.1667%; background: repeating-linear-gradient(to right, rgba(128,128,128,.07) 0, rgba(128,128,128,.07) 4%, transparent 4%, transparent 8%); }
  .band { top: 0; bottom: 0; width: 4.1667%; background: rgba(var(--rgb), .24); border-inline: 1px solid var(--accent); }
  img { inset: 0; width: 100%; height: 100%; opacity: .42; } :global([data-mode='light']) img { filter: invert(1); opacity: .34; }
  svg { inset: 0; width: 100%; height: 100%; } .night { fill: rgba(4, 8, 22, .5); } :global([data-mode='light']) .night { fill: rgba(30, 40, 100, .2); }
  .greenwich { top: 0; bottom: 0; left: 50%; border-left: 2px dashed var(--muted); }
  .gw { bottom: 8px; left: 50%; margin-left: 8px; padding: 0 10px; border-radius: 99px; background: var(--solid); border: 1px solid var(--border); font-size: 12px; direction: rtl; white-space: nowrap; }
  .tag { top: 8px; transform: translateX(-50%); padding: 0 12px; border-radius: 99px; background: var(--accent); color: var(--on-accent); font-size: 12px; font-weight: 700; white-space: nowrap; direction: rtl; }
  .halo { width: 40px; height: 40px; margin: -20px 0 0 -20px; border-radius: 50%; background: rgba(var(--rgb), .25); border: 1px solid var(--accent); }
  .pin { width: 14px; height: 14px; margin: -7px 0 0 -7px; border-radius: 50%; background: var(--accent); border: 2px solid var(--text); }
  .city { transform: translate(-50%, 16px); padding: 0 10px; border-radius: calc(10px * var(--rk, 1)); background: var(--solid); border: 1px solid var(--border); font-size: 12.5px; font-weight: 700; white-space: nowrap; direction: rtl; }
  .ruler { direction: ltr; height: 30px; overflow: hidden; position: relative; border-radius: 0 0 26px 26px; background: var(--chip); border: 1px solid var(--border); border-top: 0; }
  .rw { position: absolute; top: 0; bottom: 0; left: -2.0833%; width: 104.1667%; display: flex; }
  .rw div { flex: 1; display: flex; align-items: center; justify-content: center; font-size: 11px; color: var(--muted); } .rw .act { background: var(--accent); color: var(--on-accent); font-weight: 700; }
  .stats { display: flex; flex-wrap: wrap; gap: 12px; margin-top: 16px; }
  .s { flex: 1 1 200px; display: flex; flex-direction: column; padding: 14px 18px; border-radius: calc(20px * var(--rk, 1)); background: var(--chip); border: 1px solid var(--border); }
  .s.a { background: linear-gradient(135deg, rgba(var(--rgb), .32), rgba(var(--rgb), .06)); }
  .s b { font-size: 30px; font-variant-numeric: tabular-nums; text-align: right; } .s b.sm { font-size: 18px; padding: 8px 0; } .s em { font-style: normal; font-size: 13px; }
</style>
