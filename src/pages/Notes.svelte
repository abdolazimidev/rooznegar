<script>
  import { onMount, onDestroy } from 'svelte';
  import { diary, settings } from '../lib/store.js';
  import { sanitize, FONTS } from '../lib/sanitize.js';
  import { today, fmt } from '../lib/dates.js';
  import Icon from '../lib/Icon.svelte';
  import Select from '../lib/Select.svelte';
  import { faDigits } from '../lib/dates.js';

  let tod = today($settings.tz);
  let pick = null;
  let q = '';
  let el, timer, clock;
  $: day = pick || tod;
  $: isToday = day === tod;
  const focusMe = (n) => n.focus();
  const plain = (h) => (h || '').replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
  $: entries = Object.entries($diary).map(([d, h]) => ({ d, text: plain(h) })).filter((e) => e.text).sort((a, b) => (a.d < b.d ? 1 : -1));
  $: list = (entries.some((e) => e.d === tod) ? entries : [{ d: tod, text: '' }, ...entries]).filter((e) => !q.trim() || e.text.includes(q.trim()));
  $: words = plain($diary[day]).split(' ').filter(Boolean).length;

  const COLORS = [['#FDE68A', 'زرد'], ['#BBF7D0', 'سبز'], ['#BAE6FD', 'آبی'], ['#FBCFE8', 'صورتی'], ['#FED7AA', 'نارنجی']];
  const INKS = [['#EF4444', 'قرمز'], ['#F59E0B', 'نارنجی'], ['#16A34A', 'سبز'], ['#2563EB', 'آبی'], ['#9333EA', 'بنفش']];

  function load(node) {
    el = node; node.innerHTML = sanitize($diary[day] || '') || '<div><br></div>';
    autoDir();
    return { destroy() { save(node); if (el === node) el = null; } };
  }
  const flush = () => { clearTimeout(timer); save(el); };
  function save(node) {
    if (!node) return;
    const base = getComputedStyle(node).color;
    node.querySelectorAll('[style]').forEach((n) => { if (n.style.color === base) n.style.removeProperty('color'); });
    const html = sanitize(node.innerHTML), d = node.dataset.day;
    diary.update((o) => { const n = { ...o }; if (plain(html)) n[d] = html; else delete n[d]; return n; });
  }
  function autoDir() {
    el?.querySelectorAll('div, p, li, h2, h3, blockquote').forEach((b) => {
      if (b.hasAttribute('data-man')) return;
      const first = b.textContent.match(/[A-Za-z\u0620-\u064A\u066E-\u06D3\u06FA-\u06FF]/);
      const d = !first ? null : /[A-Za-z]/.test(first[0]) ? 'ltr' : 'rtl';
      if (!d) b.removeAttribute('dir'); else if (b.getAttribute('dir') !== d) b.setAttribute('dir', d);
    });
  }
  const onInput = () => { autoDir(); clearTimeout(timer); timer = setTimeout(flush, 500); };
  function onPaste(e) { e.preventDefault(); document.execCommand('insertText', false, e.clipboardData.getData('text/plain')); }
  function toggleColor(kind, c) {
    if (kind === 'hi') cmd('hiliteColor', act.hi === c ? 'transparent' : c);
    else if (act.ink === c) clearInk();
    else cmd('foreColor', c);
  }
  function clearInk() { cmd('foreColor', el ? getComputedStyle(el).color : 'inherit'); unwrapColor(); }
  function unwrapColor() {
    if (!el) return;
    const base = getComputedStyle(el).color;
    el.querySelectorAll('[style]').forEach((n) => { if (n.style.color === base) n.style.removeProperty('color'); });
    onInput(); refresh();
  }
  function cmd(c, v) { el?.focus(); document.execCommand('styleWithCSS', false, true); document.execCommand(c, false, v); onInput(); refresh(); }
  const noFocusLoss = (e) => e.preventDefault();
  function go(d) { flush(); pick = d === tod ? null : d; }
  let asking = false;
  function askWipe() { if (plain(el?.innerHTML)) asking = true; }
  function wipe() { asking = false; clearTimeout(timer); diary.update((o) => { const n = { ...o }; delete n[day]; return n; }); if (el) el.innerHTML = '<div><br></div>'; }
  const FONT_OPTS = FONTS.map((f) => ({ v: f, l: f === 'Vazirmatn' ? 'وزیرمتن (پیش‌فرض)' : f }));
  function setFont(e) {
    const f = e.detail, sel = getSelection();
    if (el && saved && !saved.collapsed && el.contains(saved.commonAncestorContainer)) {
      el.focus(); sel.removeAllRanges(); sel.addRange(saved); cmd('fontName', f);
    } else settings.update((s) => ({ ...s, noteFont: f }));
  }
  let saved = null;
  let act = {};
  function refresh() {
    const sel = getSelection();
    if (!el || !sel || !sel.anchorNode || !el.contains(sel.anchorNode)) { act = {}; return; }
    if (sel.rangeCount) saved = sel.getRangeAt(0).cloneRange();
    const q = (c) => { try { return document.queryCommandState(c); } catch { return false; } };
    const v = (c) => { try { return String(document.queryCommandValue(c) || ''); } catch { return ''; } };
    const blk = blockOf(), fb = v('formatBlock').toLowerCase();
    const rgb = (h) => { const n = parseInt(h.slice(1), 16); return `rgb(${n >> 16}, ${(n >> 8) & 255}, ${n & 255})`; };
    const fc = v('foreColor');
    const font = v('fontName').replace(/["']/g, '').split(',')[0].trim();
    act = {
      bold: q('bold'), italic: q('italic'), underline: q('underline'), strike: q('strikeThrough'),
      ul: q('insertUnorderedList'), ol: q('insertOrderedList'), right: q('justifyRight'), center: q('justifyCenter'), left: q('justifyLeft'),
      h2: fb === 'h2', h3: fb === 'h3', quote: fb === 'blockquote', ck: !!(blk && blk.hasAttribute('data-ck')), dir: !!(blk && blk.hasAttribute('data-man')),
      ink: INKS.find(([c]) => rgb(c) === fc)?.[0], hi: hiAt(sel, rgb),
      font: FONTS.includes(font) ? font : null
    };
  }
  function hiAt(sel, rgb) {
    const r = sel.getRangeAt(0);
    let n = r.startContainer;
    if (n.nodeType === 1) n = n.childNodes[r.startOffset] || n;
    while (n && n.nodeType === 1 && n.firstChild) n = n.firstChild;
    for (let e = n?.nodeType === 3 ? n.parentNode : n; e && e !== el; e = e.parentNode) {
      const found = COLORS.find(([c]) => rgb(c) === e.style?.backgroundColor);
      if (found) return found[0];
    }
    return undefined;
  }
  const SIZES = [14, 16, 18, 20, 24].map((v) => ({ v, l: String(v) }));
  const setSize = (e) => settings.update((s) => ({ ...s, noteSize: e.detail }));
  function addCheck() { el?.focus(); document.execCommand('insertHTML', false, '<div data-ck="0">&#8203;</div>'); onInput(); }
  function onClick(e) {
    const row = e.target.closest && e.target.closest('[data-ck]');
    if (!row || !el.contains(row)) return;
    const r = row.getBoundingClientRect(), rtl = getComputedStyle(row).direction === 'rtl';
    if ((rtl ? r.right - e.clientX : e.clientX - r.left) <= 34) { row.setAttribute('data-ck', row.getAttribute('data-ck') === '1' ? '0' : '1'); onInput(); }
  }
  function blockOf() {
    let n = getSelection()?.anchorNode; if (!n) return null;
    if (n.nodeType === 3) n = n.parentNode;
    while (n && n !== el) { if (/^(DIV|P|LI|H2|H3|BLOCKQUOTE)$/.test(n.tagName)) return n; n = n.parentNode; }
    return null;
  }
  function flipDir() {
    const b = blockOf(); if (!b) return;
    const d = getComputedStyle(b).direction === 'rtl' ? 'ltr' : 'rtl';
    b.setAttribute('data-man', '1'); b.setAttribute('dir', d); onInput();
  }
  const stamp = (kind) => { el?.focus(); const d = new Date(); document.execCommand('insertText', false, kind === 'time' ? d.toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit' }) + ' ' : fmt(day, $settings.main, $settings.digits) + ' '); onInput(); };
  let copied = false;
  async function copyDay() { try { await navigator.clipboard.writeText(el.innerText); copied = true; setTimeout(() => (copied = false), 1600); } catch (e) {  } }

  onMount(() => { document.execCommand('defaultParagraphSeparator', false, 'div'); document.addEventListener('selectionchange', refresh); clock = setInterval(() => { const t = today($settings.tz); if (t !== tod) { flush(); tod = t; } }, 60000); });
  onDestroy(() => { clearInterval(clock); document.removeEventListener('selectionchange', refresh); flush(); });
</script>

<svelte:window on:keydown={(e) => { if (e.key === 'Escape') asking = false; }} />

{#if asking}
  <div class="veil" on:mousedown|self={() => (asking = false)}>
    <div class="ask" role="alertdialog" aria-modal="true" aria-label="حذف یادداشت">
      <b>این یادداشت حذف شود؟</b>
      <span class="muted">{fmt(day, $settings.main, $settings.digits)} — قابل برگشت نیست.</span>
      <div class="row">
        <button class="btn danger sm" on:click={wipe}><Icon name="trash" size={16} />حذف</button>
        <button class="btn sm" use:focusMe on:click={() => (asking = false)}>انصراف</button>
      </div>
    </div>
  </div>
{/if}

<div class="page-head"><h1>یادداشت‌ها</h1></div>

<div class="wrap">
  <section class="panel list">
    <input class="field" type="search" placeholder="جستجو در یادداشت‌ها" bind:value={q} aria-label="جستجو" />
    <button class="btn sm" on:click={() => go(tod)} disabled={isToday}><Icon name="calendar-check" size={16} />برو به امروز</button>
    <div class="days">
      {#each list as e (e.d)}
        <button class="li" class:on={e.d === day} on:click={() => go(e.d)}>
          <b>{fmt(e.d, $settings.main, $settings.digits, { weekday: 'long', day: 'numeric', month: 'long' })}{e.d === tod ? ' · امروز' : ''}</b>
          <small class="muted" dir="auto">{e.text.slice(0, 48) || 'صفحه‌ی خالی'}</small>
        </button>
      {:else}<p class="muted">چیزی پیدا نشد.</p>{/each}
    </div>
  </section>

  <section class="panel ed">
    <div class="top">
      <h2>{fmt(day, $settings.main, $settings.digits)}</h2>
      <span class="muted small">{words} کلمه · ذخیره‌ی خودکار</span>
    </div>
    <div class="bar" role="toolbar" aria-label="قالب‌بندی" dir="rtl">
      <button class:on={act.bold} aria-pressed={!!act.bold} on:mousedown={noFocusLoss} on:click={() => cmd('bold')} title="ضخیم" aria-label="ضخیم"><Icon name="bold" size={18} /></button>
      <button class:on={act.italic} aria-pressed={!!act.italic} on:mousedown={noFocusLoss} on:click={() => cmd('italic')} title="کج" aria-label="کج"><Icon name="italic" size={18} /></button>
      <button class:on={act.underline} aria-pressed={!!act.underline} on:mousedown={noFocusLoss} on:click={() => cmd('underline')} title="زیرخط" aria-label="زیرخط"><Icon name="underline" size={18} /></button>
      <button class:on={act.strike} aria-pressed={!!act.strike} on:mousedown={noFocusLoss} on:click={() => cmd('strikeThrough')} title="خط‌خورده" aria-label="خط‌خورده"><Icon name="strikethrough" size={18} /></button>
      <i class="sep" />
      <button class:on={act.h2} aria-pressed={!!act.h2} on:mousedown={noFocusLoss} on:click={() => cmd('formatBlock', 'h2')} title="عنوان بزرگ"><Icon name="h-1" size={18} /></button>
      <button class:on={act.h3} aria-pressed={!!act.h3} on:mousedown={noFocusLoss} on:click={() => cmd('formatBlock', 'h3')} title="عنوان کوچک"><Icon name="h-2" size={18} /></button>
      <button class:on={!act.h2 && !act.h3 && !act.quote} on:mousedown={noFocusLoss} on:click={() => cmd('formatBlock', 'div')} title="متن عادی"><Icon name="paragraph" size={18} /></button>
      <i class="sep" />
      <button class:on={act.ul} aria-pressed={!!act.ul} on:mousedown={noFocusLoss} on:click={() => cmd('insertUnorderedList')} title="فهرست نقطه‌ای"><Icon name="list-unordered" size={18} /></button>
      <button class:on={act.ol} aria-pressed={!!act.ol} on:mousedown={noFocusLoss} on:click={() => cmd('insertOrderedList')} title="فهرست شماره‌دار"><Icon name="list-ordered" size={18} /></button>
      <button class:on={act.right} aria-pressed={!!act.right} on:mousedown={noFocusLoss} on:click={() => cmd('justifyRight')} title="راست‌چین"><Icon name="align-right" size={18} /></button>
      <button class:on={act.center} aria-pressed={!!act.center} on:mousedown={noFocusLoss} on:click={() => cmd('justifyCenter')} title="وسط‌چین"><Icon name="align-center" size={18} /></button>
      <button class:on={act.left} aria-pressed={!!act.left} on:mousedown={noFocusLoss} on:click={() => cmd('justifyLeft')} title="چپ‌چین"><Icon name="align-left" size={18} /></button>
      <i class="sep" />
      <button class:on={act.ck} aria-pressed={!!act.ck} on:mousedown={noFocusLoss} on:click={addCheck} title="فهرست کارهای تیک‌دار" aria-label="چک‌لیست"><Icon name="list-checks" size={17} /></button>
      <button class:on={act.quote} aria-pressed={!!act.quote} on:mousedown={noFocusLoss} on:click={() => cmd('formatBlock', 'blockquote')} title="نقل‌قول" aria-label="نقل‌قول"><Icon name="quote" size={16} /></button>
      <button on:mousedown={noFocusLoss} on:click={() => cmd('insertHorizontalRule')} title="خط جداکننده" aria-label="خط جداکننده"><Icon name="minus" size={17} /></button>
      <button class:on={act.dir} aria-pressed={!!act.dir} on:mousedown={noFocusLoss} on:click={flipDir} title="تغییر جهت پاراگراف" aria-label="جهت پاراگراف"><Icon name="languages" size={17} /></button>
      <button on:mousedown={noFocusLoss} on:click={() => stamp('time')} title="درج ساعت" aria-label="درج ساعت"><Icon name="clock" size={17} /></button>
      <button on:mousedown={noFocusLoss} on:click={() => stamp('date')} title="درج تاریخ" aria-label="درج تاریخ"><Icon name="calendar-days" size={17} /></button>
      <i class="sep" />
      <span class="grp" title="هایلایت">
        <Icon name="palette" size={15} />
        {#each COLORS as [c, n]}<button class="dot" class:cur={act.hi === c} style="background:{c}" on:mousedown={noFocusLoss} on:click={() => toggleColor('hi', c)} aria-label="هایلایت {n}" />{/each}
        <button class="dot none" on:mousedown={noFocusLoss} on:click={() => cmd('hiliteColor', 'transparent')} aria-label="حذف هایلایت" title="حذف هایلایت">×</button>
      </span>
      <span class="grp" title="رنگ متن">
        <b class="aa">A</b>
        {#each INKS as [c, n]}<button class="dot" class:cur={act.ink === c} style="background:{c}" on:mousedown={noFocusLoss} on:click={() => toggleColor('ink', c)} aria-label="رنگ {n}" />{/each}
        <button class="dot none" on:mousedown={noFocusLoss} on:click={clearInk} aria-label="برداشتن رنگ متن" title="رنگ پیش‌فرض">×</button>
      </span>
      <i class="sep" />
      <span class="sz">فونت <Select value={act.font || $settings.noteFont} options={FONT_OPTS} label="فونت" width="170px" on:change={setFont} /></span>
      <span class="sz">اندازه <Select value={$settings.noteSize} options={SIZES} label="اندازه‌ی متن" width="84px" on:change={setSize} /></span>
      <button on:click={copyDay} title="کپی متن این روز" aria-label="کپی متن">{#if copied}<Icon name="check" size={17} />{:else}<Icon name="copy" size={17} />{/if}</button>
      <button class="del" on:click={askWipe} title="پاک کردن این صفحه" aria-label="پاک کردن این صفحه"><Icon name="trash" size={16} /></button>
    </div>
    {#key day}
            <div class="page" contenteditable="true" role="textbox" aria-multiline="true" aria-label="یادداشت روز" data-day={day} use:load
        on:input={onInput} on:click={onClick} on:blur={flush} on:paste={onPaste} style="font-size:{$settings.noteSize}px; font-family:{$settings.noteFont}, Vazirmatn, system-ui, sans-serif"></div>
    {/key}
    {#if !isToday}<p class="muted small">این صفحه‌ی روز گذشته است؛ هر زمان خواستی می‌توانی ویرایشش کنی.</p>{/if}
  </section>
</div>

<style>
  .wrap { display: grid; grid-template-columns: minmax(200px, 270px) minmax(0, 1fr); gap: 20px; align-items: start; }
  .list { display: flex; flex-direction: column; gap: 10px; } .days { display: flex; flex-direction: column; gap: 6px; max-height: 62vh; overflow: auto; }
  .li { padding: 10px 14px; text-align: start; border-radius: calc(14px * var(--rk, 1)); border: 1px solid var(--border); background: var(--chip); cursor: pointer; display: flex; flex-direction: column; gap: 2px; color: var(--text); font: inherit; }
  .li.on { background: var(--accent); color: var(--on-accent); border-color: var(--accent); } .li.on small { color: inherit; opacity: .85; } .li small { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .ed { display: flex; flex-direction: column; gap: 12px; } .top { display: flex; justify-content: space-between; align-items: baseline; flex-wrap: wrap; gap: 8px; } h2 { margin: 0; } .small { font-size: 12.5px; }
  .bar { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; padding: 8px; border-radius: calc(16px * var(--rk, 1)); background: var(--field); border: 1px solid var(--border); }
  .bar button { min-width: 36px; min-height: 36px; padding: 0 8px; border-radius: calc(10px * var(--rk, 1)); border: 1px solid transparent; background: transparent; color: var(--text); font: inherit; cursor: pointer; }
  .bar button.on { background: var(--accent); color: var(--on-accent); border-color: var(--accent); } .bar .dot.cur { border-color: var(--text); box-shadow: 0 0 0 2px var(--accent); }
  .bar button:hover { background: var(--chip); border-color: var(--border); } .sep { width: 1px; height: 22px; background: var(--border); }
  .grp { display: inline-flex; align-items: center; gap: 4px; padding: 0 6px; } .aa { font-size: 15px; }
  .bar .dot { min-width: 22px; width: 22px; min-height: 22px; height: 22px; padding: 0; border-radius: 50%; border: 2px solid var(--border); } .bar .dot.none { background: transparent; font-size: 13px; line-height: 1; color: var(--muted); }
  .sz { display: inline-flex; align-items: center; gap: 6px; font-size: 13px; } .sz .field { min-height: 34px; padding: 0 8px; }
  .del { margin-inline-start: auto; color: #f87171 !important; }
  .page { min-height: 52vh; padding: 20px 24px; border-radius: calc(20px * var(--rk, 1)); border: 1px solid var(--border); background: var(--field); outline: none; line-height: 2; font-family: 'Vazirmatn', system-ui, sans-serif; direction: rtl; text-align: start; overflow-wrap: anywhere; }
  .page :global([style*='background-color']:not([style*='transparent']):not([style*='rgba(0, 0, 0, 0)'])) { color: #111; }
  .page:focus { border-color: var(--accent); }
  .page :global(div), .page :global(p), .page :global(li), .page :global(h2), .page :global(h3), .page :global(blockquote) { unicode-bidi: isolate; text-align: start; }
  .page :global([data-ck]) { position: relative; padding-inline-start: 32px; min-height: 2em; }
  .page :global([data-ck])::before { content: ''; position: absolute; inset-inline-start: 4px; top: .6em; width: 18px; height: 18px; border-radius: calc(6px * var(--rk, 1)); border: 2px solid var(--accent); box-sizing: border-box; }
  .page :global([data-ck='1'])::before { background: var(--accent) url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23000' stroke-width='3.4' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M5 12l5 5 9-10'/%3E%3C/svg%3E") center / 12px no-repeat; }
  .page :global([data-ck='1']) { text-decoration: line-through; opacity: .6; }
  .page :global(blockquote) { margin: .5em 0; padding: .2em 1em; border-inline-start: 4px solid var(--accent); background: var(--chip); border-radius: calc(10px * var(--rk, 1)); }
  .page :global(hr) { border: 0; border-top: 2px solid var(--border); margin: 1em 0; }
  .page :global([dir='ltr']) { direction: ltr; unicode-bidi: isolate; } .page :global([dir='rtl']) { direction: rtl; unicode-bidi: isolate; }
  .page :global(h2) { font-size: 1.5em; margin: .4em 0; } .page :global(h3) { font-size: 1.2em; margin: .4em 0; } .page :global(ul), .page :global(ol) { padding-inline-start: 1.6em; margin: .3em 0; }
  .veil { position: fixed; inset: 0; z-index: 900; display: flex; align-items: center; justify-content: center; padding: 16px; background: rgba(0, 0, 0, .5); }
  .ask { display: flex; flex-direction: column; gap: 10px; width: min(360px, 100%); padding: 22px; border-radius: calc(20px * var(--rk, 1)); background: var(--solid); border: 1px solid var(--border); box-shadow: 0 20px 60px rgba(0, 0, 0, .4); }
  @media (max-width: 900px) { .wrap { grid-template-columns: minmax(0, 1fr); } .days { max-height: 200px; } }
</style>
