<script>
  import { onMount } from 'svelte';
  import { week, locked, brushes, prevWeek, settings, uid } from '../lib/store.js';
  import { PALETTE, ICON_CHOICES, paint, clearBrush, toggleLock, lockBrush, rollWeek, WEEKDAYS, weekdayIndex } from '../lib/tasks.js';
  import { today, faDigits, weekStart, addDays, fmt } from '../lib/dates.js';
  import Select from '../lib/Select.svelte';
  import Icon from '../lib/Icon.svelte';

  let tool = -1;
  let hl = 0;
  let drag = false;
  let last = null;
  let editing = null;

  onMount(() => rollWeek(today($settings.tz)));
  $: todayIdx = weekdayIndex(today($settings.tz));
  $: h0 = $settings.wakeStart;
  $: h1 = $settings.wakeEnd;
  $: hours = Array.from({ length: Math.max(1, h1 - h0) }, (_, i) => h0 + i);
  $: sleepH = 24 - (h1 - h0);
  $: nowH = Number(new Intl.DateTimeFormat('en-GB', { timeZone: $settings.tz, hour: '2-digit', hourCycle: 'h23' }).format(new Date()));
  const fa = (x) => faDigits(x);
  const startOpts = Array.from({ length: 13 }, (_, i) => ({ v: i, l: faDigits(String(i).padStart(2, '0')) + ':۰۰' }));
  const endOpts = Array.from({ length: 12 }, (_, i) => ({ v: i + 13, l: faDigits(String((i + 13) % 24).padStart(2, '0')) + ':۰۰' }));
  const byId = (list, id) => list.find((b) => b.id === id);

  const at = (w, d, h) => w[d + '-' + h] || 0;
  $: ws = weekStart(today($settings.tz));
  $: rows = WEEKDAYS.map((name, d) => {
    const cells = hours.map((h) => {
      const id = at($week, d, h);
      const ok = id && byId($brushes, id);
      return { h, id: ok ? id : 0, lock: !!$locked[d + '-' + h] && !!ok, prev: !!ok && h > h0 && at($week, d, h - 1) === id, next: !!ok && h < h1 - 1 && at($week, d, h + 1) === id, run: 0, lrun: 0 };
    });
    cells.forEach((c, i) => {
      if (c.id && !c.prev) { let n = 1; while (cells[i + n] && cells[i + n].id === c.id && cells[i + n].prev) n++; c.run = n; }
      if (c.lock && !(i > 0 && cells[i - 1].lock && cells[i - 1].id === c.id)) { let n = 1; while (cells[i + n] && cells[i + n].lock && cells[i + n].id === c.id) n++; c.lrun = n; }
    });
    return { name, d, today: d === todayIdx, date: fmt(addDays(ws, d), $settings.main, $settings.digits, { day: 'numeric', month: 'short' }), cells };
  });

  $: inRange = (k) => { const h = +k.split('-')[1]; return h >= h0 && h < h1; };
  $: count = Object.fromEntries($brushes.map((b) => [b.id, Object.entries($week).filter(([k, v]) => v === b.id && inRange(k)).length]));
  $: lockedCount = (id) => Object.entries($week).filter(([k, v]) => v === id && $locked[k]).length;
  $: daysOf = (id) => new Set(Object.entries($week).filter(([, v]) => v === id).map(([k]) => k.split('-')[0])).size;
  $: hb = byId($brushes, hl);

  function hit(d, h, shift) {
    const keys = [d + '-' + h];
    if (shift && last && last.d === d) for (let i = Math.min(last.h, h); i <= Math.max(last.h, h); i++) keys.push(d + '-' + i);
    if (tool === -1) { const id = at($week, d, h); hl = id === hl ? 0 : id; return; }
    paint(keys, tool);
    last = { d, h };
  }
  let past = [], future = [];
  const snapNow = () => ({ w: { ...$week }, l: { ...$locked } });
  const pushHist = () => { past = [...past.slice(-49), snapNow()]; future = []; };
  function undo() { if (!past.length) return; future = [...future, snapNow()]; const s = past[past.length - 1]; past = past.slice(0, -1); week.set(s.w); locked.set(s.l); }
  function redo() { if (!future.length) return; past = [...past, snapNow()]; const s = future[future.length - 1]; future = future.slice(0, -1); week.set(s.w); locked.set(s.l); }
  const dayKeys = (d) => Array.from({ length: 24 }, (_, h) => d + '-' + h);
  function dayClick(d) { if (tool === 0) { pushHist(); paint(dayKeys(d), 0); } }
  const down = (e, d, h) => { if (e.button !== 0) return; if (tool !== -1) pushHist(); e.preventDefault(); drag = true; hit(d, h, e.shiftKey); };
  function lockBlock(e, d, h) {
    e.preventDefault(); drag = false;
    const cells = rows[d].cells, i = cells.findIndex((c) => c.h === h), id = cells[i]?.id;
    if (!id) return;
    let a = i, b = i;
    while (a > 0 && cells[a - 1].id === id) a--;
    while (b < cells.length - 1 && cells[b + 1].id === id) b++;
    pushHist(); toggleLock(cells.slice(a, b + 1).map((c) => d + '-' + c.h));
  }
  const enter = (d, h) => { if (drag && tool !== -1) hit(d, h, false); };
  const pickBrush = (id) => { tool = id; hl = id; };
  function keys(e) {
    if (e.target.closest && e.target.closest('input, select, textarea')) return;
    if ((e.ctrlKey || e.metaKey) && e.code === 'KeyZ') { e.preventDefault(); e.shiftKey ? redo() : undo(); return; }
    if ((e.ctrlKey || e.metaKey) && e.code === 'KeyY') { e.preventDefault(); redo(); return; }
    const m = /^Digit([1-9])$/.exec(e.code);
    if (m && $brushes[+m[1] - 1]) pickBrush($brushes[+m[1] - 1].id);
    else if (e.code === 'KeyE') { tool = 0; hl = 0; }
    else if (e.key === 'Escape') { tool = -1; editing = null; }
  }

  const edit = (b) => (editing = { ...b });
  const addBrush = () => { editing = { id: uid(), name: '', col: PALETTE[($brushes.length * 3) % PALETTE.length], icon: ICON_CHOICES[$brushes.length % ICON_CHOICES.length], isNew: true }; };
  function saveBrush() {
    const b = { id: editing.id, name: editing.name.trim() || 'بدون نام', col: editing.col, icon: editing.icon };
    brushes.update((l) => (editing.isNew ? [...l, b] : l.map((x) => (x.id === b.id ? b : x))));
    if (editing.isNew) pickBrush(b.id);
    editing = null;
  }
  function delBrush() {
    pushHist(); clearBrush(editing.id);
    brushes.update((l) => l.filter((x) => x.id !== editing.id));
    if (tool === editing.id) tool = -1;
    if (hl === editing.id) hl = 0;
    editing = null;
  }
</script>

<svelte:window on:mouseup={() => (drag = false)} on:keydown={keys} />

<div class="page-head">
  <h1>برنامه هفتگی</h1>
  <div class="wk"><Icon name="sunrise" size={16} /> بیداری از
    <Select value={h0} options={startOpts} label="شروع بیداری" on:change={(e) => ($settings.wakeStart = e.detail)} />
    تا
    <Select value={h1} options={endOpts} label="پایان بیداری" on:change={(e) => ($settings.wakeEnd = e.detail)} />
  </div>
</div>

<section class="panel tools">
  <div class="brushes">
    {#each $brushes as b, i (b.id)}
      <span class="bwrap" style="--c:{b.col}">
        <button class="brush" class:on={tool === b.id} aria-pressed={tool === b.id} on:click={() => pickBrush(b.id)}>
          <Icon name={b.icon} size={18} />{b.name}{#if i < 9}<kbd>{fa(i + 1)}</kbd>{/if}<small>{fa(count[b.id] || 0)} ساعت</small>
        </button>
        <button class="gear" on:click={() => edit(b)} aria-label="ویرایش {b.name}" title="ویرایش نام، رنگ و آیکون"><Icon name="pencil" size={13} /></button>
      </span>
    {/each}
    <button class="brush plain" on:click={addBrush}><Icon name="plus" size={18} />قلم‌موی جدید</button>
    <i class="sep" />
    <button class="brush plain" class:on={tool === 0} aria-pressed={tool === 0} on:click={() => { tool = 0; hl = 0; }}><Icon name="eraser" size={18} />پاک‌کن<kbd>E</kbd></button>
    <button class="brush plain" class:on={tool === -1} aria-pressed={tool === -1} on:click={() => (tool = -1)}><Icon name="mouse-pointer-2" size={18} />انتخاب<kbd>Esc</kbd></button>
    <i class="sep" />
    <button class="brush plain" on:click={undo} disabled={!past.length} aria-label="برگرداندن" title="برگرداندن (Ctrl+Z)"><Icon name="undo-2" size={19} /></button>
    <button class="brush plain" on:click={redo} disabled={!future.length} aria-label="جلو" title="جلو (Ctrl+Y)"><Icon name="redo-2" size={19} /></button>
  </div>

  {#if editing}
    <div class="editor panel">
      <div class="row">
        <input class="field grow" bind:value={editing.name} placeholder="نام (مثلاً: کار، خواب، باشگاه)" maxlength="24" aria-label="نام قلم‌مو" />
        <button class="btn primary sm" on:click={saveBrush}><Icon name="check" size={16} />ذخیره</button>
        {#if !editing.isNew}<button class="btn danger sm" on:click={delBrush}><Icon name="trash" size={16} />حذف</button>{/if}
        <button class="btn sm" on:click={() => (editing = null)}>بستن</button>
      </div>
      <div class="lbl muted">رنگ</div>
      <div class="swatches" role="group" aria-label="رنگ">
        {#each PALETTE as c}<button class="sw" class:on={editing.col === c} style="background:{c}" aria-label={c} aria-pressed={editing.col === c} on:click={() => (editing.col = c)} />{/each}
      </div>
      <div class="lbl muted">آیکون</div>
      <div class="icons" role="group" aria-label="آیکون">
        {#each ICON_CHOICES as ic}<button class="ib" class:on={editing.icon === ic} aria-pressed={editing.icon === ic} aria-label={ic} on:click={() => (editing.icon = ic)}><Icon name={ic} size={19} /></button>{/each}
      </div>
    </div>
  {/if}

</section>

<section class="panel scroll week" tabindex="0" aria-label="جدول برنامه هفتگی">
  <div class="wrap">
    <div class="tbl" style="--n:{hours.length}">
      <div class="corner muted">روز / ساعت</div>
      {#each hours as h}<div class="hd" class:now={h === nowH}>{fa(String(h).padStart(2, '0'))}</div>{/each}
      {#each rows as r}
        <div class="dn" class:today={r.today} class:tool={tool === 0} on:click={() => dayClick(r.d)}><b>{r.name}</b><small>{r.date}</small></div>
        {#each r.cells as c}
          {@const b = byId($brushes, c.id)}
          <div class="cell" class:filled={!!b} class:lit={b && hl === c.id} class:dim={b && hl && hl !== c.id} class:jp={c.prev} class:jn={c.next} class:today={r.today}
            style={b ? `--c:${b.col}` : ''} title="{r.name} ساعت {fa(c.h)}{b ? ' · ' + b.name : ''}{c.lock ? ' · قفل' : ''}"
            on:mousedown={(e) => down(e, r.d, c.h)} on:contextmenu={(e) => lockBlock(e, r.d, c.h)} on:mouseenter={() => enter(r.d, c.h)}>
            {#if c.run}<span class="ico" style="width:calc({c.run} * 100% + {(c.run - 1) * 2}px)"><Icon name={b.icon} size={19} /></span>{/if}
            {#if c.lrun}<span class="lk" style="width:calc({c.lrun} * 100% + {(c.lrun - 1) * 2}px)"><Icon name="lock" size={11} stroke={2.6} /></span>{/if}
          </div>
        {/each}
      {/each}
    </div>
    <div class="sleep"><Icon name="moon" size={22} /><b>شب</b><span class="muted">{fa(h1 % 24)}:۰۰ تا {fa(h0)}:۰۰</span><span class="acc">{fa(sleepH)} ساعت</span></div>
  </div>
</section>

{#if hb}
  <section class="panel info" style="border-color:{hb.col}">
    <span class="badge-i" style="background:{hb.col}"><Icon name={hb.icon} size={20} /></span>
    <div class="grow"><b>{hb.name}</b><div class="muted">{fa(count[hb.id] || 0)} ساعت در هفته · در {fa(daysOf(hb.id))} روز · {fa(lockedCount(hb.id))} ساعت قفل‌شده</div></div>
    <button class="btn sm" on:click={() => lockBrush(hb.id, lockedCount(hb.id) < (count[hb.id] || 0))}><Icon name="lock" size={15} />{lockedCount(hb.id) < (count[hb.id] || 0) ? 'قفل‌کردن همه‌ی این رنگ' : 'باز کردن قفل'}</button>
    <button class="btn danger sm" on:click={() => { clearBrush(hb.id); hl = 0; }}><Icon name="trash" size={15} />پاک‌کردن این رنگ</button>
  </section>
{/if}

<style>
  .wk { display: inline-flex; flex-wrap: wrap; align-items: center; gap: 8px; font-size: 13.5px; }
  .tools { display: flex; flex-direction: column; gap: 12px; margin-bottom: 16px; padding: 16px 18px; }
  .brushes { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
  .bwrap { position: relative; display: inline-flex; }
  .brush { min-height: 44px; padding: 0 14px; border-radius: calc(14px * var(--rk, 1)); border: 1px solid color-mix(in srgb, var(--c) 55%, transparent); background: var(--chip); color: var(--text); font: inherit; font-size: 13.5px; font-weight: 700; display: inline-flex; align-items: center; gap: 8px; cursor: pointer; }
  .bwrap .brush { padding-inline-end: 34px; }
  .gear { position: absolute; inset-inline-end: 6px; top: 50%; transform: translateY(-50%); width: 26px; height: 26px; border-radius: calc(8px * var(--rk, 1)); border: 0; background: transparent; color: inherit; opacity: .65; cursor: pointer; display: flex; align-items: center; justify-content: center; }
  .gear:hover { opacity: 1; background: rgba(128, 128, 128, .25); }
  .brush.plain { --c: var(--border); }
  .brush.on { background: var(--c); border-color: var(--c); color: #fff; box-shadow: 0 0 0 2px color-mix(in srgb, var(--c) 40%, transparent); }
  .brush.plain.on { background: var(--accent); color: var(--on-accent); border-color: var(--accent); }
  kbd { font: inherit; font-size: 10.5px; min-width: 18px; height: 18px; padding: 0 4px; border-radius: calc(6px * var(--rk, 1)); background: rgba(128, 128, 128, .28); display: inline-flex; align-items: center; justify-content: center; direction: ltr; } .brush small { font-size: 11.5px; font-weight: 600; opacity: .85; }
  .sep { width: 1px; height: 28px; background: var(--border); }
  .editor { display: flex; flex-direction: column; gap: 10px; padding: 14px 16px; background: var(--chip); }
  .grow { flex: 1 1 200px; } .lbl { font-size: 12.5px; }
  .swatches { display: grid; grid-template-columns: repeat(12, minmax(0, 1fr)); gap: 8px; max-width: 560px; }
  .sw { aspect-ratio: 1; min-height: 28px; border-radius: 50%; border: 2px solid transparent; cursor: pointer; } .sw.on { border-color: var(--text); box-shadow: 0 0 0 2px var(--solid); }
  .icons { display: grid; grid-template-columns: repeat(auto-fill, minmax(42px, 1fr)); gap: 6px; max-width: 640px; max-height: 232px; overflow-y: auto; padding: 2px; }
  .ib { min-height: 42px; border-radius: calc(12px * var(--rk, 1)); border: 1px solid var(--border); background: var(--field); color: var(--text); cursor: pointer; display: flex; align-items: center; justify-content: center; } .ib.on { background: var(--accent); color: var(--on-accent); border-color: var(--accent); }
    .scroll { padding: 18px; overflow-x: auto; outline: none; user-select: none; }
  .week { container-type: inline-size; }
  .wrap { display: flex; gap: 8px; min-width: 520px; align-items: stretch; } .tbl { flex: 1; min-width: 0; display: grid; grid-template-columns: var(--day, 96px) repeat(var(--n), minmax(0, 1fr)); grid-auto-rows: var(--row, 52px); }
  .corner { font-size: 12.5px; display: flex; align-items: center; justify-content: center; }
  .hd { display: flex; align-items: center; justify-content: center; font-size: 13px; font-weight: 600; color: var(--muted); border-radius: calc(10px * var(--rk, 1)); } .hd.now { background: var(--accent); color: var(--on-accent); }
  .dn { display: flex; flex-direction: column; line-height: 1.35; align-items: center; justify-content: center; margin-inline-end: 6px; margin-block: 2px; border-radius: calc(16px * var(--rk, 1)); background: var(--chip); border: 1px solid var(--border); font-weight: 700; } .dn small { font-size: 11.5px; font-weight: 500; opacity: .75; } .dn.today { background: var(--accent); color: var(--on-accent); border-color: var(--accent); }
  .cell { min-width: 0; position: relative; box-sizing: border-box; margin: 2px; border-radius: calc(12px * var(--rk, 1)); border: 1px dashed var(--border); display: flex; align-items: center; justify-content: center; color: #fff; cursor: pointer; }
  .cell.today:not(.filled) { border-color: var(--accent); } .cell:not(.filled):hover { background: rgba(var(--rgb), .16); border-style: solid; border-color: var(--accent); }
  .cell.filled { background: var(--c); border: 1px solid var(--c); }
  .cell.jp { margin-inline-start: 0; border-inline-start-width: 0; border-start-start-radius: 0; border-end-start-radius: 0; } .cell.jn { margin-inline-end: 0; border-inline-end-width: 0; border-start-end-radius: 0; border-end-end-radius: 0; }
  .ico { position: absolute; inset-block: 0; inset-inline-start: 0; display: flex; align-items: center; justify-content: center; pointer-events: none; z-index: 3; }
  .cell.dim { background: color-mix(in srgb, var(--c) 26%, transparent); border-color: color-mix(in srgb, var(--c) 30%, transparent); } .cell.dim .ico, .cell.dim .lk { opacity: .45; }
  .cell.lit { background: color-mix(in srgb, var(--c) 78%, #fff); }
  .lk { position: absolute; top: 3px; inset-inline-start: 0; display: flex; justify-content: flex-end; padding-inline-end: 5px; pointer-events: none; opacity: .95; z-index: 3; }
  .sleep { width: 92px; flex: none; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 6px; border-radius: calc(20px * var(--rk, 1)); padding: 8px; text-align: center; border: 1px solid var(--border);
    background: linear-gradient(180deg, rgba(99, 102, 241, .3), rgba(30, 27, 75, .4)); font-size: 12.5px; } .sleep b { font-size: 18px; } .acc { color: var(--accent-text); font-weight: 700; }
  .brush:disabled { opacity: .4; cursor: not-allowed; }
  .dn.tool { cursor: pointer; }
  .info { display: flex; flex-wrap: wrap; align-items: center; gap: 12px; margin-top: 16px; padding: 16px 20px; } .info .grow { flex: 1 1 220px; } .info b { font-size: 17px; }
  @container (max-width: 940px) {
    .wrap { --day: 68px; flex-direction: column; }
    .sleep { width: auto; flex-direction: row; gap: 10px; padding: 6px 12px; }
    .hd { font-size: 11px; } .dn { margin-inline-end: 3px; border-radius: calc(12px * var(--rk, 1)); font-size: 12.5px; } .dn small { font-size: 10.5px; }
    .cell { margin: 2px 1px; border-radius: calc(8px * var(--rk, 1)); } .cell.jp { margin-inline-start: -1px; } .cell.jn { margin-inline-end: -1px; }
    .ico :global(svg) { width: 15px; height: 15px; }
  }
  @media (max-width: 1400px), (max-height: 820px) {
    .tools { gap: 8px; padding: 10px 12px; margin-bottom: 10px; }
    .brushes { gap: 6px; }
    .brush { min-height: 34px; padding: 0 10px; font-size: 12.5px; gap: 6px; }
    .bwrap .brush { padding-inline-end: 30px; }
    .gear { width: 22px; height: 22px; inset-inline-end: 4px; }
    .scroll { padding: 10px; }
  }
  @media (max-height: 820px) { .wrap { --row: 42px; } }
  @media (max-height: 640px) { .wrap { --row: 34px; } }
  .badge-i { width: 40px; height: 40px; border-radius: calc(14px * var(--rk, 1)); color: #fff; display: flex; align-items: center; justify-content: center; }
</style>
