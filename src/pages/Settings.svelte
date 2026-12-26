<script>
  import { settings, bgPhoto, setBgPhoto } from '../lib/store.js';
  import { preparePhoto } from '../lib/photo.js';
  import { fmt, today } from '../lib/dates.js';
  import Icon from '../lib/Icon.svelte';
  import WorldMap from './WorldMap.svelte';
  import Backup from './Backup.svelte';
  import { GLASS_DEFAULTS } from '../lib/theme.js';

  const MODES = [['dark', 'تیره', 'moon', ''], ['light', 'روشن', 'sun', ''], ['glass', 'شیشه‌ای', 'sparkles', '']];
  const SL = [['uiGlass', 'میزان شیشه‌ای بودن', 0, 100, true], ['uiBlur', 'شدت محوشدگی', 0, 40, true], ['uiSat', 'غلظت رنگ‌ها', 100, 250, true], ['uiLight', 'روشنایی لبه‌ها', 0, 100, true], ['uiShadow', 'سایه', 0, 100, true], ['uiBgDim', 'روشنی پس‌زمینه', 0, 60, true], ['uiRadius', 'گردی گوشه‌ها', 0, 160, false]];
  const SEASONS = [['auto', 'خودکار', '', 'بر اساس تاریخ'], ['spring', 'بهار', '#4ADE80', 'سبز'], ['summer', 'تابستان', '#FACC15', 'زرد'], ['autumn', 'پاییز', '#FB923C', 'نارنجی'], ['winter', 'زمستان', '#60A5FA', 'آبی']];
  const set = (p) => settings.update((s) => ({ ...s, ...p }));
  $: tod = today($settings.tz);
  let photoInput, photoError = '';
  async function pickPhoto(e) {
    const file = e.target.files && e.target.files[0]; e.target.value = '';
    if (!file) return;
    photoError = '';
    try {
      if (!setBgPhoto(await preparePhoto(file))) photoError = 'عکس ذخیره نشد؛ عکس کوچک‌تری انتخاب کن.';
      else set({ mode: 'glass' });
    } catch { photoError = 'این فایل باز نشد.'; }
  }
  const LINKS = [
    { name: 'کانال تلگرام', label: 'MH Studio', url: 'https://t.me/mhstudio_channel', icon: 'telegram' },
    { name: 'تلگرام', label: '@abdolazimidev', url: 'https://t.me/abdolazimidev', icon: 'telegram' },
    { name: 'گیت‌هاب', label: 'abdolazimidev', url: 'https://github.com/abdolazimidev', icon: 'github' }
  ];
  async function open(url) {
    if ('__TAURI_INTERNALS__' in window) {
      const { openUrl } = await import('@tauri-apps/plugin-opener');
      await openUrl(url);
    } else window.open(url, '_blank', 'noopener');
  }
</script>

<div class="page-head"><h1>تنظیمات</h1></div>

<section class="panel sec">
  <h2>ظاهر</h2>
  <div class="cards" role="group" aria-label="حالت نمایش">
    {#each MODES as [k, n, ic, d]}
      <button class="opt" class:on={$settings.mode === k} aria-pressed={$settings.mode === k} on:click={() => set({ mode: k })}>
        <Icon name={ic} size={22} /><span><b>{n}</b>{#if d}<small>{d}</small>{/if}</span>
      </button>
    {/each}
  </div>
  <div class="cards" role="group" aria-label="رنگ فصل">
    {#each SEASONS as [k, n, col, d]}
      <button class="opt" class:on={$settings.season === k} aria-pressed={$settings.season === k} on:click={() => set({ season: k })}>
        <i class="sw" style="background:{col || 'var(--accent)'}" /><span><b>{n}</b></span>
      </button>
    {/each}
  </div>
</section>

<section class="panel sec">
  <h2>شخصی‌سازی</h2>
  <div class="sl">
    {#each SL as [k, n, lo, hi, glassOnly]}
      {#if (!glassOnly || $settings.mode === 'glass') && ($bgPhoto || (k !== 'uiBlur' && k !== 'uiSat'))}
        <label class="slr"><span>{n}</span><input type="range" min={lo} max={hi} value={$settings[k] ?? GLASS_DEFAULTS[k]} on:input={(e) => set({ [k]: +e.target.value })} aria-label={n} /><b>{$settings[k] ?? GLASS_DEFAULTS[k]}</b></label>
      {/if}
    {/each}
  </div>
  <div><button class="btn sm" on:click={() => set(GLASS_DEFAULTS)}><Icon name="rotate-ccw" size={15} />بازنشانی</button></div>
  <div class="row">
    <button class="btn sm" on:click={() => photoInput.click()}><Icon name="upload" size={15} />{$bgPhoto ? 'تغییر عکس' : 'آپلود عکس پس‌زمینه'}</button>
    {#if $bgPhoto}<button class="btn danger sm" on:click={() => setBgPhoto('')}><Icon name="trash" size={15} />حذف عکس</button>
      <img class="thumb" src={$bgPhoto} alt="عکس پس‌زمینه" />{/if}
    {#if photoError}<span class="bad" role="alert">{photoError}</span>{/if}
    <input type="file" accept="image/png,image/jpeg,image/webp" bind:this={photoInput} on:change={pickPhoto} hidden />
  </div>
</section>

<section class="panel sec">
  <h2>زمان و منطقه</h2>
  <WorldMap />
</section>

<section class="panel sec"><h2>بکاپ و بازگردانی</h2><Backup /></section>

<section class="panel sec about">
  <h2>درباره‌ی روز‌نگار</h2>
  <div class="row"><span class="badge"><Icon name="shield-check" size={14} />کاملاً آفلاین</span><span class="badge">نسخه ۱٫۰</span><span class="badge">متن‌باز</span></div>
  <p class="muted">همه‌ی داده‌ها فقط روی همین کامپیوتر ذخیره می‌شود و هیچ‌جا ارسال نمی‌شود.</p>
  <div class="dev"><span class="muted">توسعه‌دهنده</span><b dir="ltr">MH Abdolazimi</b></div>
  <div class="links">
    {#each LINKS as l}
      <button class="lnk" on:click={() => open(l.url)} title={l.url}><Icon name={l.icon} size={20} /><span>{l.name}</span><b dir="ltr">{l.label}</b></button>
    {/each}
  </div>
</section>

<style>
  .thumb { width: 72px; height: 44px; object-fit: cover; border-radius: calc(10px * var(--rk, 1)); border: 1px solid var(--border); } .bad { color: #f87171; font-size: 13px; }
  .dev { display: flex; align-items: center; gap: 10px; } .dev b { font-size: 17px; }
  .links { display: flex; flex-wrap: wrap; gap: 10px; } .lnk { display: inline-flex; align-items: center; gap: 10px; min-height: 44px; padding: 0 16px; border-radius: calc(14px * var(--rk, 1)); border: 1px solid var(--border); background: var(--field); color: var(--text); font: inherit; cursor: pointer; } .lnk:hover { border-color: var(--muted); } .lnk b { font-weight: 600; color: var(--muted); }
  .sec { display: flex; flex-direction: column; gap: 16px; margin-bottom: 16px; } p { margin: 0; }
  .cards { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 10px; }
  .opt { display: flex; align-items: center; gap: 12px; min-height: 62px; padding: 8px 16px; border-radius: calc(18px * var(--rk, 1)); border: 2px solid var(--border); background: var(--field); text-align: start; cursor: pointer; transition: border-color .15s; }
  .opt:hover { border-color: var(--muted); } .opt.on { border-color: var(--accent); background: rgba(var(--rgb), .18); }
  .opt span { display: flex; flex-direction: column; line-height: 1.4; } .opt small { color: var(--muted); font-size: 12px; }
  .sl { display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 14px 28px; } .slr { display: grid; grid-template-columns: 1fr 44px; gap: 6px 10px; align-items: center; font-size: 13.5px; } .slr input { grid-column: 1 / -1; grid-row: 2; } .slr b { text-align: end; color: var(--muted); font-weight: 600; }
  .sw { width: 26px; height: 26px; border-radius: 50%; flex: none; border: 2px solid var(--border); }
  .preview { display: flex; flex-direction: column; gap: 2px; padding: 16px 20px; border-radius: calc(20px * var(--rk, 1)); background: linear-gradient(135deg, rgba(var(--rgb), .3), rgba(var(--rgb), .06)); border: 1px solid var(--border); } .preview b { font-size: 22px; }
</style>
