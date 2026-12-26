<script>
  import { onMount, onDestroy } from 'svelte';
  import Calendar from './Calendar.svelte';
  import Icon from '../lib/Icon.svelte';
  import { week, wdone, brushes, settings } from '../lib/store.js';
  import { blocksOn, toggleDone, brush } from '../lib/tasks.js';
  import { today, fmt, faDigits } from '../lib/dates.js';

  let now = new Date();
  let t;
  function tick() { now = new Date(); t = setTimeout(tick, 60000 - (now.getTime() % 60000) + 30); }
  onMount(tick);
  onDestroy(() => clearTimeout(t));

  const clock = (d, tz) => new Intl.DateTimeFormat('en-GB', { timeZone: tz, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(d);
  const color = (id) => brush(id)?.col || '#64748B';

  $: tod = today($settings.tz);
  $: hourNow = Number(clock(now, $settings.tz).slice(0, 2));
  $: todays = ($wdone, $brushes, blocksOn($week, tod));
  $: doneN = todays.filter((x) => x.isDone).length;
  $: totalH = todays.reduce((a, x) => a + x.dur, 0);
  $: doneH = todays.filter((x) => x.isDone).reduce((a, x) => a + x.dur, 0);
  $: pct = totalH ? Math.round((doneH / totalH) * 100) : 0;
  $: next = todays.find((x) => !x.isDone && x.start + x.dur > hourNow);
  $: greet = hourNow < 5 ? 'شب‌بخیر' : hourNow < 12 ? 'صبح‌بخیر' : hourNow < 17 ? 'ظهر‌بخیر' : hourNow < 21 ? 'عصر‌بخیر' : 'شب‌بخیر';
</script>

<div class="page-head"><h1>{greet}</h1></div>

<section class="panel banner">
  <div class="clock" dir="ltr">{clock(now, $settings.tz)}</div>
  <div class="dates">
    <div><span class="muted">شمسی</span><b>{fmt(tod, 'fa', $settings.digits)}</b></div>
    <div><span class="muted">میلادی</span><b dir="ltr">{fmt(tod, 'en')}</b></div>
    <div><span class="muted">قمری</span><b>{fmt(tod, 'hijri', $settings.digits, { day: 'numeric', month: 'long', year: 'numeric' })}</b></div>
  </div>
</section>

<div class="cols">
  <section class="panel"><Calendar /></section>

  <section class="panel">
    <div class="row between"><h2>کارهای امروز</h2><span class="badge">{faDigits(doneN)} از {faDigits(todays.length)}</span></div>
    <div class="bar" role="progressbar" aria-valuenow={pct} aria-valuemin="0" aria-valuemax="100"><i style="width:{pct}%" /></div>
    <p class="muted small">{faDigits(pct)}٪ انجام شده ({faDigits(doneH)} از {faDigits(totalH)} ساعت)</p>

    {#if next}
      <div class="next"><Icon name="clock" size={18} /><div><span class="muted small">کار بعدی</span><b>{next.title}</b><span class="muted small">ساعت {faDigits(next.start)}:۰۰</span></div></div>
    {/if}

    {#each todays as x (x.key)}
      <label class="item">
        <input type="checkbox" checked={x.isDone} on:change={() => toggleDone(x.key)} />
        <i class="dot" style="background:{color(x.id)}" />
        <span class:done={x.isDone}>{x.title}</span>
        <Icon name={brush(x.id)?.icon || 'circle'} size={14} />
        <small class="muted" dir="ltr">{x.start}:00–{x.start + x.dur}:00</small>
      </label>
    {:else}
      <div class="empty"><Icon name="calendar-plus" size={28} /><span>برای امروز کاری ثبت نشده.<br />در «برنامه هفتگی» ساعت‌ها را رنگ کن.</span></div>
    {/each}
  </section>
</div>

<style>
  .between { justify-content: space-between; } .small { font-size: 12.5px; }
  .banner { display: flex; flex-wrap: wrap; gap: 24px; align-items: center; background: linear-gradient(135deg, rgba(var(--rgb), .34), rgba(var(--rgb), .06)), var(--panel); }
  .clock { font-size: 64px; font-weight: 700; font-variant-numeric: tabular-nums; line-height: 1.1; }
  .dates { display: flex; flex-wrap: wrap; gap: 12px 32px; } .dates div { display: flex; flex-direction: column; }
  .cols { display: grid; grid-template-columns: minmax(0, 1.6fr) minmax(0, 1fr); gap: 20px; margin-top: 20px; align-items: start; }
  .bar { height: 10px; border-radius: 99px; background: var(--track); overflow: hidden; margin-top: 12px; }
  .bar i { display: block; height: 100%; background: var(--accent); transition: width .3s; }
  p { margin: 6px 0 12px; }
  .next { display: flex; gap: 12px; align-items: center; padding: 12px 14px; margin-bottom: 8px; border-radius: calc(18px * var(--rk, 1)); background: rgba(var(--rgb), .16); }
  .next div { display: flex; flex-direction: column; line-height: 1.5; }
  .item { display: flex; align-items: center; gap: 10px; padding: 11px 0; border-bottom: 1px solid var(--border); cursor: pointer; }
  .item span { flex: 1; } .done { text-decoration: line-through; opacity: .6; } .dot { width: 10px; height: 10px; border-radius: 50%; flex: none; }
  input[type='checkbox'] { accent-color: var(--accent); width: 18px; height: 18px; }
  @media (max-width: 1100px) { .cols { grid-template-columns: minmax(0, 1fr); } .clock { font-size: 48px; } }
</style>
