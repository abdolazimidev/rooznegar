<script>
  import { lastBackup, diary, cats, goals } from '../lib/store.js';
  import { downloadBackup, copyBackup, parseBackup, applyBackup, buildBackup } from '../lib/backup.js';
  import { faDigits } from '../lib/dates.js';
  import Icon from '../lib/Icon.svelte';

  export let compact = false;
  let msg = '', bad = false, pending = null, undo = null, fileEl;

  $: days = $lastBackup ? Math.floor((Date.now() - new Date($lastBackup).getTime()) / 864e5) : null;
  $: stale = days === null || days > 7;
  $: agoText = days === null ? 'هنوز بکاپ نگرفته‌ای' : days <= 0 ? 'امروز' : faDigits(days) + ' روز پیش';

  const say = (m, isBad = false) => { msg = m; bad = isBad; };
  function make() { downloadBackup(); say('بکاپ ساخته شد. فایل در پوشه‌ی دانلودها است.'); }
  async function copy() { try { await copyBackup(); say('متن بکاپ کپی شد؛ در یک فایل متنی نگه‌اش دار.'); } catch { say('کپی انجام نشد.', true); } }
  async function pick(e) {
    const f = e.target.files && e.target.files[0]; e.target.value = '';
    if (!f) return;
    try { pending = parseBackup(await f.text()); say(''); } catch (err) { pending = null; say(err.message, true); }
  }
  function confirmRestore() {
    undo = buildBackup(); applyBackup(pending);
    pending = null; say('بازگردانی انجام شد.');
  }
  function undoRestore() { applyBackup(undo); undo = null; say('به حالت قبل برگشت.'); }
  const n = (x) => faDigits(x);
</script>

<div class="bk" class:compact>
  <div class="head">
    <Icon name="hard-drive-download" size={compact ? 18 : 22} />
    <div class="t"><b>بکاپ آفلاین</b><span class:warn={stale}>آخرین بکاپ: {agoText}</span></div>
  </div>
  {#if !compact}
    <p class="muted">همه‌ی کارها، یادداشت‌ها، هدف‌ها و تنظیمات در یک فایل JSON ذخیره می‌شود؛ هیچ‌جا ارسال نمی‌شود. فایل را روی فلش یا هارد خارجی نگه دار.</p>
  {/if}
  <div class="btns">
    <button class="btn primary sm" on:click={make}><Icon name="download" size={15} />گرفتن بکاپ</button>
    <button class="btn sm" on:click={() => fileEl.click()}><Icon name="upload" size={15} />بازگردانی</button>
    {#if !compact}<button class="btn sm" on:click={copy}><Icon name="copy" size={15} />کپی متن</button>{/if}
  </div>
  <input type="file" accept="application/json,.json" bind:this={fileEl} on:change={pick} hidden />

  {#if pending}
    <div class="ask">
      <b>جایگزین شود؟</b>
      <span class="muted">{n(Object.keys(pending.data.week || {}).length)} ساعت برنامه · {n(Object.keys(pending.data.diary || {}).length)} روز یادداشت · {n(pending.data.goals.length)} هدف. اطلاعات فعلی عوض می‌شود.</span>
      <div class="btns">
        <button class="btn danger sm" on:click={confirmRestore}>بله، جایگزین کن</button>
        <button class="btn sm" on:click={() => (pending = null)}>انصراف</button>
      </div>
    </div>
  {/if}
  {#if undo}<button class="btn sm" on:click={undoRestore}><Icon name="undo-2" size={15} />برگرداندن به قبل از بازگردانی</button>{/if}
  {#if msg}<div class="msg" class:bad role="status">{msg}</div>{/if}
</div>

<style>
  .bk { display: flex; flex-direction: column; gap: 10px; }
  .bk.compact { padding: 14px 10px 0; border-top: 1px solid var(--border); gap: 8px; }
  .head { display: flex; align-items: center; gap: 10px; }
  .t { display: flex; flex-direction: column; line-height: 1.4; } .t b { font-size: 14px; } .t span { font-size: 12px; color: var(--muted); } .t span.warn { color: #fbbf24; }
  .btns { display: flex; flex-wrap: wrap; gap: 8px; }
  .compact .btn { flex: 1 1 auto; padding: 0 10px; }
  .ask { display: flex; flex-direction: column; gap: 6px; padding: 10px 12px; border-radius: calc(14px * var(--rk, 1)); background: var(--chip); border: 1px solid var(--border); font-size: 13px; }
  .msg { font-size: 12.5px; color: var(--accent-text); } .msg.bad { color: #f87171; }
  p { margin: 0; font-size: 13.5px; }
</style>
