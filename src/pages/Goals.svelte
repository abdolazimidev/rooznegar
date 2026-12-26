<script>
  import { cats, goals, settings, uid } from '../lib/store.js';
  import { today, jparts, gparts, faDigits } from '../lib/dates.js';
  import { PALETTE, ICON_CHOICES } from '../lib/tasks.js';
  import Icon from '../lib/Icon.svelte';
  import Select from '../lib/Select.svelte';

  const FA = ['فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور', 'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند'];
  const EN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  $: fa = $settings.main === 'fa';
  $: names = fa ? FA : EN;
  $: monthOpts = names.map((l, v) => ({ v, l }));
  const num = (n) => ($settings.digits === 'fa' && fa ? faDigits(n) : n);

  $: tod = today($settings.tz);
  $: jy = jparts(tod).y; $: gy = gparts(tod).y;
  function nowruz(y) { for (let d = 19; d <= 22; d++) { const iso = `${y}-03-${d}`; if (jparts(iso).m === 1 && jparts(iso).d === 1) return iso; } return `${y}-03-21`; }
  $: yStart = fa ? nowruz(jy + 621) : `${gy}-01-01`;
  $: yEnd = fa ? nowruz(jy + 622) : `${gy + 1}-01-01`;
  const ms = (iso) => new Date(iso + 'T12:00:00Z').getTime();
  $: elapsed = Math.max(0, Math.min(1, (ms(tod) - ms(yStart)) / (ms(yEnd) - ms(yStart))));
  $: left = Math.max(0, Math.round((ms(yEnd) - ms(tod)) / 864e5));
  $: curMonth = fa ? jparts(tod).m - 1 : gparts(tod).m - 1;

  $: total = $goals.length; $: done = $goals.filter((g) => g.done).length;
  $: pctAll = total ? Math.round((done / total) * 100) : 0;
  $: stats = $cats.map((c) => { const g = $goals.filter((x) => x.cat === c.id).sort((a, b) => (b.pin ? 1 : 0) - (a.pin ? 1 : 0) || a.mo - b.mo); const d = g.filter((x) => x.done).length; return { ...c, list: g, n: g.length, d, p: g.length ? Math.round((d / g.length) * 100) : 0 }; })
    .sort((a, b) => (b.pin ? 1 : 0) - (a.pin ? 1 : 0));
  $: pinned = $goals.filter((g) => g.pin).map((g) => ({ ...g, cname: $cats.find((c) => c.id === g.cat)?.name || '', col: $cats.find((c) => c.id === g.cat)?.col || '#888' }));
  $: byMonth = names.map((_, i) => $goals.filter((g) => g.mo === i));

  let nc = { name: '', col: PALETTE[7] }, showCat = false;
  let draft = {};
  let dueMo = {};
  let palOpen = null;
  let openId = null;
  let armDel = null, cheer = null, cheerT;
  $: og = openId ? $goals.find((g) => g.id === openId) : null;
  $: ocat = og ? $cats.find((c) => c.id === og.cat) : null;
  const late = (g) => !g.done && g.mo < curMonth;

  const addCat = () => { if (!nc.name.trim()) return; cats.update((l) => [...l, { id: uid(), name: nc.name.trim(), col: nc.col, icon: 'target' }]); nc = { name: '', col: PALETTE[(($cats.length + 1) * 5) % PALETTE.length] }; showCat = false; };
  function addGoal(c) {
    const t = (draft[c.id] || '').trim(); if (!t) return;
    goals.update((l) => [...l, { id: uid(), cat: c.id, title: t, desc: '', done: false, pin: false, mo: dueMo[c.id] ?? curMonth }]);
    draft = { ...draft, [c.id]: '' };
  }
  const patchCat = (id, p) => cats.update((l) => l.map((c) => (c.id === id ? { ...c, ...p } : c)));
  const patchGoal = (id, p) => goals.update((l) => l.map((g) => (g.id === id ? { ...g, ...p } : g)));
  const delGoal = (id) => { goals.update((l) => l.filter((g) => g.id !== id)); openId = null; };
  function delCat(id) {
    if (armDel !== id) { armDel = id; setTimeout(() => { if (armDel === id) armDel = null; }, 3000); return; }
    cats.update((l) => l.filter((c) => c.id !== id)); goals.update((l) => l.filter((g) => g.cat !== id)); armDel = null;
  }
  function tog(g, e) {
    const now = !g.done; patchGoal(g.id, { done: now });
    if (!now) return;
    const rest = $goals.filter((x) => x.cat === g.cat && x.id !== g.id);
    const all = rest.every((x) => x.done);
    burst(e.currentTarget, all);
    const cn = $cats.find((c) => c.id === g.cat)?.name || '';
    cheer = all ? { big: true, t: `آفرین! هدف «${cn}» کامل شد` } : { big: false, t: CHEERS[Math.floor(Math.random() * CHEERS.length)] };
    clearTimeout(cheerT); cheerT = setTimeout(() => (cheer = null), 2400);
  }
  const CHEERS = ['آفرین! یک گام جلوتر رفتی', 'عالی بود، ادامه بده!', 'همین‌طوری پیش برو', 'یک کار تمام شد، دستت درد نکند'];
  function burst(el, big) {
    if (!el || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches)) return;
    const r = el.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    const cols = ['#F5B301', '#FFD54A', '#FFE082', '#FFFFFF', '#FB923C'];
    const n = big ? 80 : 28;
    for (let i = 0; i < n; i++) {
      const p = document.createElement('i'), a = Math.random() * Math.PI * 2, d = (big ? 140 : 70) + Math.random() * (big ? 280 : 90), w = 5 + Math.random() * 6;
      p.style.cssText = `position:fixed;left:${cx}px;top:${cy}px;width:${w}px;height:${w * (Math.random() > .5 ? 1 : 1.8)}px;background:${cols[i % cols.length]};border-radius:${Math.random() > .5 ? '50%' : '2px'};z-index:9999;pointer-events:none`;
      document.body.appendChild(p);
      p.animate([{ transform: 'translate(0,0) rotate(0)', opacity: 1 }, { transform: `translate(${Math.cos(a) * d}px,${Math.sin(a) * d + 70}px) rotate(${Math.random() * 720}deg)`, opacity: 0 }],
        { duration: 750 + Math.random() * 550, easing: 'cubic-bezier(.15,.7,.3,1)' }).onfinish = () => p.remove();
    }
  }
  const R = 26, CIRC = 2 * Math.PI * R;
</script>

<svelte:window on:keydown={(e) => { if (e.key === 'Escape') openId = null; }} />

<div class="top">
  <h1>هدف‌گذاری‌ها</h1>
  <button class="btn primary" on:click={() => (showCat = !showCat)}><Icon name="plus" size={20} />هدف جدید</button>
</div>

{#if showCat}
  <form class="panel addcat" on:submit|preventDefault={addCat}>
    <input class="field" placeholder="نام هدف (مثلاً سلامتی، مالی، یادگیری)" bind:value={nc.name} maxlength="30" aria-label="نام هدف" />
    <div class="pal" role="group" aria-label="رنگ">{#each PALETTE as p}<button type="button" class="sw" class:on={nc.col === p} style="background:{p}" on:click={() => (nc.col = p)} aria-label={p} aria-pressed={nc.col === p} />{/each}</div>
    <div class="row"><button class="btn primary" type="submit"><Icon name="check" size={19} />ساخت هدف</button><button class="btn" type="button" on:click={() => (showCat = false)}>بستن</button></div>
  </form>
{/if}

<section class="panel hero">
  <div class="ring big" style="--p:{pctAll}">
    <svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r={R} class="tr" /><circle cx="32" cy="32" r={R} class="fg" style="stroke-dasharray:{(pctAll / 100) * CIRC} {CIRC}" /></svg>
    <b>{num(pctAll)}٪</b>
  </div>
  <div class="hs">
    <h2>{fa ? `سال ${num(jy)}` : gy}</h2>
    <div class="muted">{num(done)} از {num(total)} گام انجام شد · {num(left)} روز تا پایان سال</div>
  </div>
  <div class="year" role="img" aria-label="نوار سال">
    <div class="ym">
      {#each names as m, i}
        <div class="mo" class:cur={i === curMonth}>
          <span>{m}</span>
          <small>{#if byMonth[i].length}{num(byMonth[i].filter((g) => g.done).length)}/{num(byMonth[i].length)}{:else}·{/if}</small>
        </div>
      {/each}
    </div>
    <div class="trk"><i style="width:{elapsed * 100}%" /></div>
  </div>
</section>

{#if pinned.length}
  <section class="panel pins" aria-label="پین‌شده‌ها">
    <b><Icon name="pin" size={19} />پین‌شده‌ها</b>
    {#each pinned as g (g.id)}
      <button class="pin-chip" class:done={g.done} class:late={late(g)} style="--c:{g.col}" on:click={() => (openId = g.id)}><i class="cd" />{g.title}<small>{g.cname}</small></button>
    {/each}
  </section>
{/if}

<div class="cards">
  {#each stats as c (c.id)}
    <section class="panel card" class:gold={c.n > 0 && c.p === 100} style="--c:{c.col}">
      <div class="ch">
        <div class="ring" style="--c:{c.col}">
          <svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r={R} class="tr" /><circle cx="32" cy="32" r={R} class="fg" style="stroke-dasharray:{(c.p / 100) * CIRC} {CIRC}; stroke:{c.p === 100 && c.n ? '#F5B301' : c.col}" /></svg>
          <b>{num(c.p)}٪</b>
        </div>
        <div class="grow">
          <input class="name" value={c.name} on:change={(e) => patchCat(c.id, { name: e.target.value.trim() || c.name })} aria-label="نام هدف" />
          <div class="muted small">{num(c.d)} از {num(c.n)} گام</div>
        </div>
        <button class="iconbtn" class:on={c.pin} on:click={() => patchCat(c.id, { pin: !c.pin })} aria-label="پین هدف" aria-pressed={!!c.pin} title={c.pin ? 'برداشتن پین' : 'پین کردن هدف'}><Icon name="pin" size={20} /></button>
        <button class="iconbtn" on:click={() => (palOpen = palOpen === c.id ? null : c.id)} aria-label="رنگ و آیکون" title="رنگ و آیکون" style="color:{c.col}"><Icon name={c.icon || 'target'} size={22} /></button>
        <button class="iconbtn del" class:arm={armDel === c.id} on:click={() => delCat(c.id)} aria-label="حذف هدف" title="حذف هدف و گام‌هایش (دو بار کلیک)">{#if armDel === c.id}مطمئنی؟{:else}<Icon name="trash" size={19} />{/if}</button>
      </div>
      {#if palOpen === c.id}
        <div class="edit">
          <div class="pal" role="group" aria-label="رنگ هدف">{#each PALETTE as p}<button type="button" class="sw sm" class:on={c.col === p} style="background:{p}" on:click={() => patchCat(c.id, { col: p })} aria-label={p} aria-pressed={c.col === p} />{/each}</div>
          <div class="icg" role="group" aria-label="آیکون هدف">{#each ICON_CHOICES as ic}<button type="button" class="ib" class:on={(c.icon || 'target') === ic} on:click={() => patchCat(c.id, { icon: ic })} aria-label={ic} aria-pressed={(c.icon || 'target') === ic}><Icon name={ic} size={21} /></button>{/each}</div>
        </div>
      {/if}

      <div class="goals">
        {#each c.list as g (g.id)}
          <div class="g" class:done={g.done} class:late={late(g)} role="button" tabindex="0" on:click={() => (openId = g.id)} on:keydown={(e) => e.key === 'Enter' && (openId = g.id)}>
            <button class="chk" class:on={g.done} role="checkbox" aria-checked={g.done} aria-label="انجام شد: {g.title}" on:click|stopPropagation={(e) => tog(g, e)}>{#if g.done}<Icon name="check" size={17} />{/if}</button>
            <span class="gt">{g.title}</span>
            {#if g.pin}<Icon name="pin" size={16} />{/if}
            <span class="due">{names[g.mo]}</span>
          </div>
        {/each}
      </div>
      <form class="qa" on:submit|preventDefault={() => addGoal(c)}>
        <input class="field" placeholder="گام تازه… (Enter)" bind:value={draft[c.id]} aria-label="گام تازه" />
        <Select value={dueMo[c.id] ?? curMonth} options={monthOpts} label="ماه گام" width="118px" on:change={(e) => (dueMo = { ...dueMo, [c.id]: e.detail })} />
        <button class="btn primary" type="submit" aria-label="افزودن گام"><Icon name="plus" size={20} /></button>
      </form>
    </section>
  {/each}
</div>

{#if og && ocat}
  <div class="back" on:click|self={() => (openId = null)}>
    <div class="dlg panel" role="dialog" aria-modal="true" aria-label="جزئیات گام" style="--c:{ocat.col}" class:done={og.done} class:late={late(og)}>
      <div class="dh">
        <span class="chip" style="background:{ocat.col}"><Icon name={ocat.icon || 'target'} size={18} />{ocat.name}</span>
        <span class="due">{names[og.mo]}{late(og) ? ' · گذشته' : ''}</span>
        <button class="iconbtn" on:click={() => (openId = null)} aria-label="بستن"><Icon name="x" size={20} /></button>
      </div>
      <input class="field tt" value={og.title} on:change={(e) => patchGoal(og.id, { title: e.target.value.trim() || og.title })} aria-label="عنوان" />
      <textarea class="field" rows="5" placeholder="توضیح این گام…" value={og.desc || ''} on:change={(e) => patchGoal(og.id, { desc: e.target.value })} aria-label="توضیح" />
      <div class="drow">
        <Select value={og.mo} options={monthOpts} label="ماه" width="130px" on:change={(e) => patchGoal(og.id, { mo: e.detail })} />
        <button class="btn" class:primary={!og.done} on:click={(e) => tog(og, e)}><Icon name="check" size={19} />{og.done ? 'برگرداندن' : 'انجام شد'}</button>
        <button class="btn" class:pinon={og.pin} on:click={() => patchGoal(og.id, { pin: !og.pin })}><Icon name="pin" size={19} />{og.pin ? 'برداشتن پین' : 'پین'}</button>
        <button class="btn danger" on:click={() => delGoal(og.id)}><Icon name="trash" size={19} />حذف</button>
      </div>
    </div>
  </div>
{/if}

{#if cheer}<div class="cheer" class:big={cheer.big} role="status"><Icon name="trophy" size={cheer.big ? 26 : 20} />{cheer.t}</div>{/if}

<style>
  .top { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 12px; padding: 12px 6px; }
  .addcat { display: flex; flex-direction: column; gap: 12px; margin-bottom: 16px; max-width: 640px; }
  .pal { display: flex; flex-wrap: wrap; gap: 8px; } .sw { width: 30px; height: 30px; border-radius: 50%; border: 2px solid transparent; cursor: pointer; } .sw.sm { width: 24px; height: 24px; }
  .sw.on { border-color: var(--text); box-shadow: 0 0 0 2px var(--solid); }
  .hero { display: grid; grid-template-columns: auto 1fr; gap: 18px 22px; align-items: center; margin-bottom: 16px; }
  .hs h2 { margin-bottom: 2px; } .year { grid-column: 1 / -1; }
  .ym { display: grid; grid-template-columns: repeat(12, minmax(0, 1fr)); gap: 4px; }
  .mo { display: flex; flex-direction: column; align-items: center; padding: 6px 2px; border-radius: calc(12px * var(--rk, 1)); background: var(--chip); font-size: 12px; text-align: center; min-width: 0; }
  .mo span { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 100%; } .mo small { color: var(--muted); font-size: 11px; }
  .mo.cur { background: rgba(var(--rgb), .22); outline: 2px solid var(--accent); }
  .trk { height: 8px; border-radius: 99px; background: var(--track); overflow: hidden; margin-top: 10px; } .trk i { display: block; height: 100%; background: var(--accent); border-radius: 99px; }
  .ring { position: relative; width: 56px; height: 56px; flex: none; } .ring.big { width: 92px; height: 92px; }
  .ring svg { width: 100%; height: 100%; transform: rotate(-90deg); } .ring circle { fill: none; stroke-width: 6; } .ring .tr { stroke: var(--track); } .ring .fg { stroke: var(--accent); stroke-linecap: round; transition: stroke-dasharray .4s; }
  .ring b { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; font-size: 12.5px; } .ring.big b { font-size: 19px; }
  .pins { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin-bottom: 16px; padding: 14px 18px; } .pins b { display: inline-flex; align-items: center; gap: 6px; margin-inline-end: 6px; }
  .pin-chip { display: inline-flex; align-items: center; gap: 8px; min-height: 38px; padding: 0 14px; border-radius: 99px; border: 1px solid var(--c); background: var(--chip); color: var(--text); font: inherit; font-size: 13.5px; cursor: pointer; }
  .pin-chip small { opacity: .65; } .pin-chip .cd { width: 10px; height: 10px; border-radius: 50%; background: var(--c); }
  .pin-chip.done { background: rgba(245, 179, 1, .22); border-color: #F5B301; } .pin-chip.late { background: #000; color: #eee; border-color: #444; }
  .cards { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 340px), 1fr)); gap: 16px; }
  .card { display: flex; flex-direction: column; gap: 12px; border-top: 4px solid var(--c); } .card.gold { border-top-color: #F5B301; box-shadow: 0 0 0 1px rgba(245, 179, 1, .5), var(--shadow); }
  .ch { display: flex; align-items: center; gap: 8px; } .grow { flex: 1; min-width: 0; } .small { font-size: 12.5px; }
  .name { width: 100%; background: transparent; border: 0; border-bottom: 1px dashed transparent; font-size: 18px; font-weight: 700; padding: 2px 0; } .name:hover, .name:focus { border-bottom-color: var(--border); outline: none; }
  .iconbtn { min-width: 38px; height: 38px; padding: 0 6px; border-radius: calc(12px * var(--rk, 1)); border: 0; background: transparent; color: var(--muted); cursor: pointer; display: flex; align-items: center; justify-content: center; font: inherit; font-size: 12px; }
  .iconbtn:hover { background: var(--chip); color: var(--text); } .iconbtn.on { color: #F5B301; } .iconbtn.del:hover, .iconbtn.arm { color: #f87171; }
  .edit { display: flex; flex-direction: column; gap: 10px; padding: 10px; border-radius: calc(16px * var(--rk, 1)); background: var(--chip); }
  .icg { display: grid; grid-template-columns: repeat(auto-fill, minmax(40px, 1fr)); gap: 6px; max-height: 170px; overflow-y: auto; }
  .ib { min-height: 40px; border-radius: calc(12px * var(--rk, 1)); border: 1px solid var(--border); background: var(--field); color: var(--text); cursor: pointer; display: flex; align-items: center; justify-content: center; } .ib.on { background: var(--accent); color: var(--on-accent); border-color: var(--accent); }
  .goals { display: flex; flex-direction: column; gap: 6px; }
  .g { display: flex; align-items: center; gap: 10px; padding: 8px 10px; border-radius: calc(14px * var(--rk, 1)); background: var(--chip); border: 1px solid transparent; cursor: pointer; transition: transform .12s; } .g:hover { transform: translateY(-1px); border-color: var(--border); }
  .g.done { background: linear-gradient(90deg, rgba(245, 179, 1, .28), rgba(245, 179, 1, .1)); border-color: rgba(245, 179, 1, .6); }
  .g.late { background: #000; color: #ececec; border-color: #3a3a3a; }
  .gt { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-weight: 600; }
  .chk { width: 28px; height: 28px; border-radius: calc(9px * var(--rk, 1)); border: 2px solid var(--c); background: transparent; display: flex; align-items: center; justify-content: center; cursor: pointer; flex: none; color: #3b2a00; }
  .chk.on { background: #F5B301; border-color: #F5B301; } .g.late .chk { border-color: #888; }
  .g > :global(.ico) { color: #F5B301; }
  .due { font-size: 11.5px; padding: 1px 10px; border-radius: 99px; background: var(--panel); border: 1px solid var(--border); white-space: nowrap; } .g.late .due { background: #111; border-color: #444; color: #ddd; }
  .qa { display: flex; gap: 8px; align-items: center; } .qa .field { flex: 1; min-width: 0; }
  .back { position: fixed; inset: 0; z-index: 60; display: flex; align-items: center; justify-content: center; padding: 16px; background: rgba(0, 0, 0, .5); animation: fade .15s; }
  .back .dlg.panel { width: min(540px, 100%); display: flex; flex-direction: column; gap: 14px; background: var(--pop); border-top: 5px solid var(--c); animation: pop .18s; }
  .back .dlg.panel.done { border-top-color: #F5B301; } .back .dlg.panel.late { border-top-color: #000; }
  .dh { display: flex; align-items: center; gap: 10px; } .dh .iconbtn { margin-inline-start: auto; }
  .chip { display: inline-flex; align-items: center; gap: 6px; padding: 4px 12px; border-radius: 99px; color: #fff; font-weight: 700; font-size: 13px; }
  .tt { font-size: 18px; font-weight: 700; } textarea.field { resize: vertical; min-height: 110px; line-height: 1.9; }
  .drow { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; } .btn.pinon { color: #F5B301; border-color: #F5B301; }
  .cheer { position: fixed; bottom: 28px; left: 50%; transform: translateX(-50%); z-index: 9998; display: flex; align-items: center; gap: 10px; padding: 12px 22px; border-radius: 99px; background: #F5B301; color: #3b2a00; font-weight: 700; box-shadow: 0 10px 30px rgba(0, 0, 0, .35); animation: rise .3s; }
  .cheer.big { font-size: 17px; padding: 16px 30px; }
  @keyframes fade { from { opacity: 0; } } @keyframes pop { from { transform: scale(.94); opacity: 0; } } @keyframes rise { from { transform: translate(-50%, 20px); opacity: 0; } }
  @media (max-width: 720px) { .hero { grid-template-columns: 1fr; justify-items: center; text-align: center; } .ym { grid-template-columns: repeat(6, minmax(0, 1fr)); } }
  @media (prefers-reduced-motion: reduce) { .back, .dlg, .cheer { animation: none; } }
</style>
