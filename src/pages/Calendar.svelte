<script>
  import { settings } from '../lib/store.js';
  import { today, fmt, jMonth, gMonth, jparts, gparts, faDigits, jMonthName, addMonthsJ, addMonthsG, GMONTHS } from '../lib/dates.js';
  import { eventsOn, isFriday } from '../lib/holidays.js';
  import Icon from '../lib/Icon.svelte';

  let ref = today($settings.tz);
  let sel = ref;
  $: fa = $settings.main === 'fa';
  $: tod = today($settings.tz);
  $: M = fa ? jMonth(ref) : gMonth(ref);
  $: opts = { shift: 0, en: !fa, hijri: fa };
  const N = (x) => ($settings.digits === 'fa' && fa ? faDigits(x) : x);

  $: title = fa ? `${jMonthName(M.first)} ${N(M.y)}` : `${GMONTHS[M.m - 1]} ${M.y}`;
  $: cells = M.cells.map((c) => {
    if (!c) return null;
    const ev = eventsOn(c, opts);
    const off = ev.some((e) => e.off) || (fa && isFriday(c));
    return { c, ev, off, num: N(fa ? jparts(c).d : gparts(c).d) };
  });
  $: heads = fa ? ['ش', 'ی', 'د', 'س', 'چ', 'پ', 'ج'] : ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  $: selEv = eventsOn(sel, opts);

  let year = false;
  $: months = year ? Array.from({ length: 12 }, (_, k) => {
    const first = M.first, cur = fa ? jparts(first).m : gparts(first).m;
    const ref2 = fa ? addMonthsJ(first, k + 1 - cur) : addMonthsG(first, k + 1 - cur);
    const MM = fa ? jMonth(ref2) : gMonth(ref2);
    return { name: fa ? jMonthName(MM.first) : GMONTHS[k], cells: MM.cells.map((d) => d && { c: d, num: N(fa ? jparts(d).d : gparts(d).d), off: eventsOn(d, opts).some((e) => e.off) || (fa && isFriday(d)), ev: eventsOn(d, opts).length > 0 }), first: MM.first };
  }) : [];
  const openMonth = (m, d) => { ref = m.first; if (d) sel = d; year = false; };
  const go = (n) => { ref = fa ? addMonthsJ(ref, n) : addMonthsG(ref, n); };
  const goToday = () => { ref = tod; sel = tod; };
  let last = $settings.main;
  $: if ($settings.main !== last) { last = $settings.main; ref = tod; sel = tod; }
</script>

<div class="head" dir={fa ? 'rtl' : 'ltr'}>
  <h2 dir="auto">{title}</h2>
  <div class="row" style="gap:8px">
    <div class="seg sm" role="group" aria-label="نوع تقویم">
      <button class:on={fa} on:click={() => settings.update((s) => ({ ...s, main: 'fa' }))}>شمسی</button>
      <button class:on={!fa} on:click={() => settings.update((s) => ({ ...s, main: 'en' }))}>Gregorian</button>
    </div>
    <button class="btn sm" class:on={year} aria-pressed={year} on:click={() => (year = !year)}><Icon name="layout-grid" size={16} />{fa ? 'سال' : 'Year'}</button>
    <button class="iconbtn" on:click={() => go(-1)} aria-label={fa ? 'ماه قبل' : 'Previous month'}><Icon name={fa ? 'chevron-right' : 'chevron-left'} /></button>
    <button class="btn sm" on:click={goToday}>{fa ? 'امروز' : 'Today'}</button>
    <button class="iconbtn" on:click={() => go(1)} aria-label={fa ? 'ماه بعد' : 'Next month'}><Icon name={fa ? 'chevron-left' : 'chevron-right'} /></button>
  </div>
</div>

{#if year}
<div class="year" dir={fa ? 'rtl' : 'ltr'}>
  {#each months as m}
    <button class="mini" on:click={() => openMonth(m)}>
      <b class="mt">{m.name}</b>
      <div class="mg" class:ltr={!fa}>{#each m.cells as d}{#if d}<span class="md" class:off={d.off} class:ev={d.ev} class:today={d.c === tod} on:click|stopPropagation={() => openMonth(m, d.c)} on:keydown={() => {}} role="presentation">{d.num}</span>{:else}<span />{/if}{/each}</div>
    </button>
  {/each}
</div>
{:else}
<div class="grid" class:ltr={!fa}>
  {#each heads as h, i}<div class="hd" class:fri={fa ? i === 6 : i === 5}>{h}</div>{/each}
  {#each cells as x}
    {#if x}
      <button class="day" class:off={x.off} class:today={x.c === tod} class:sel={x.c === sel} on:click={() => (sel = x.c)}
        aria-label={fmt(x.c, $settings.main, $settings.digits)} title={x.ev.map((e) => e.title).join('\n')}>
        <span class="big">{x.num}</span>
        {#if x.ev.length}<span class="dots">{#each x.ev.slice(0, 3) as e}<b class:o={e.off} />{/each}</span>{/if}
      </button>
    {:else}<div />{/if}
  {/each}
</div>
{/if}

<div class="legend muted" dir={fa ? 'rtl' : 'ltr'}>
  <span><b class="o" /> {fa ? 'تعطیل رسمی' : 'Public holiday'}</span><span><b /> {fa ? 'مناسبت' : 'Observance'}</span>
</div>

<div class="detail" dir={fa ? 'rtl' : 'ltr'}>
  <b dir="auto">{fmt(sel, $settings.main, $settings.digits)}</b>
  {#each selEv as e}<div class="ev"><b class:o={e.off} /><span dir="auto">{e.title}{#if e.sub}<small class="muted sub" dir="ltr">{e.sub}</small>{/if}</span>{#if e.off}<small class="muted">{fa ? 'تعطیل' : 'Holiday'}</small>{/if}</div>
  {:else}<div class="muted">{fa ? 'مناسبتی ثبت نشده.' : 'No events.'}</div>{/each}
</div>

<style>
  .sub { display: block; text-align: start; }
  .year { display: grid; grid-template-columns: repeat(auto-fill, minmax(210px, 1fr)); gap: 12px; margin: 14px 0 8px; }
  .mini { text-align: start; padding: 12px; border-radius: calc(18px * var(--rk, 1)); border: 1px solid var(--border); background: var(--chip); cursor: pointer; color: inherit; font: inherit; }
  .mini:hover { border-color: var(--accent); } .mt { display: block; margin-bottom: 6px; width: auto; height: auto; background: none; border-radius: 0; font-size: 14px; }
  .mg { display: grid; grid-template-columns: repeat(7, 1fr); gap: 2px; font-size: 11.5px; text-align: center; } .mg.ltr { direction: ltr; }
  .md { padding: 2px 0; border-radius: calc(8px * var(--rk, 1)); } .md.off { color: #f87171; } .md.ev { font-weight: 700; text-decoration: underline; text-decoration-color: var(--accent-text); text-underline-offset: 3px; } .md.today { background: var(--accent); color: var(--on-accent); text-decoration: none; }
  .md:hover { background: var(--panel); } .btn.on { background: var(--accent); color: var(--on-accent); }
  .seg.sm button { min-height: 32px; padding: 0 12px; font-size: 13px; } .seg.sm { padding: 3px; }
  .head { display: flex; flex-wrap: wrap; gap: 12px; justify-content: space-between; align-items: center; }
  .grid { display: grid; grid-template-columns: repeat(7, 1fr); gap: 6px; margin: 14px 0 8px; } .grid.ltr { direction: ltr; }
  .hd { text-align: center; font-size: 12.5px; color: var(--muted); } .hd.fri { color: #f87171; }
  .day { position: relative; min-height: 58px; padding: 6px; border-radius: calc(14px * var(--rk, 1)); border: 1px solid var(--border); background: var(--chip); cursor: pointer; display: flex; flex-direction: column; align-items: center; justify-content: center; }
  .day .big { font-size: 18px; font-weight: 700; } .day.off .big { color: #f87171; }
  .day.today { background: var(--accent); border-color: var(--accent); } .day.today .big { color: var(--on-accent); }
  .day.sel { outline: 2px solid var(--accent-text); outline-offset: 1px; }
  .dots { position: absolute; bottom: 5px; display: flex; gap: 3px; }
  b { display: inline-block; width: 7px; height: 7px; border-radius: 50%; background: var(--accent-text); } b.o { background: #f87171; }
  .detail b:first-child { width: auto; height: auto; background: none; border-radius: 0; }
  .legend { display: flex; flex-wrap: wrap; gap: 4px 16px; font-size: 12px; } .legend span { display: inline-flex; align-items: center; gap: 6px; }
  .detail { margin: 16px 0; padding: 14px 18px; border-radius: calc(20px * var(--rk, 1)); background: var(--chip); border: 1px solid var(--border); display: flex; flex-direction: column; gap: 6px; }
  h3 { margin: 0 0 8px; font-size: 16px; } .ev { display: flex; gap: 10px; align-items: center; padding: 6px 0; } .list .ev { border-bottom: 1px solid var(--border); }
  .d { width: 28px; font-weight: 700; text-align: center; }
</style>
