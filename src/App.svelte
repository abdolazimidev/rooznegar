<script>
  import { onMount } from 'svelte';
  import { settings, bgPhoto } from './lib/store.js';
  import { rollWeek } from './lib/tasks.js';
  import { today, seasonOf } from './lib/dates.js';
  import Icon from './lib/Icon.svelte';
  import Home from './pages/Home.svelte';
  import Weekly from './pages/Weekly.svelte';
  import Notes from './pages/Notes.svelte';
  import Goals from './pages/Goals.svelte';
  import Settings from './pages/Settings.svelte';
  import Backup from './pages/Backup.svelte';
  import { applyNative } from './lib/native.js';
  import { installTooltips } from './lib/tooltip.js';
  import { applyTheme } from './lib/theme.js';
  import TitleBar from './lib/TitleBar.svelte';

  const pages = [
    ['home', 'خانه', Home, 'house'], ['week', 'برنامه هفتگی', Weekly, 'calendar-days'],
    ['notes', 'یادداشت‌ها', Notes, 'notebook-pen'], ['goals', 'هدف‌گذاری‌ها', Goals, 'target']
  ];
  let page = 'home';
  onMount(() => { installTooltips(); const run = () => rollWeek(today($settings.tz)); run(); const t = setInterval(run, 600000); return () => clearInterval(t); });

  $: season = $settings.season === 'auto' ? seasonOf(today()) : $settings.season;
  $: if (typeof document !== 'undefined') {
    document.documentElement.dataset.mode = $settings.mode;
    document.documentElement.dataset.season = season;
  }
  $: applyNative($settings.mode, !!$bgPhoto);
  $: applyTheme($settings);
  $: current = page === 'settings' ? Settings : pages.find((p) => p[0] === page)[2];
</script>

{#if $settings.mode === 'glass' && $bgPhoto}
  <img class="bgphoto" src={$bgPhoto} alt="" />
{/if}

<div class="frame">
<TitleBar />
<div class="shell">
  <aside class="side">
    <div class="brandrow">
      <span class="logo"><svg width="42" height="42" viewBox="0 0 1024 1024" aria-hidden="true"><defs><linearGradient id="sun" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f6c9a8"/><stop offset="1" stop-color="#e08a5e"/></linearGradient></defs><rect width="1024" height="1024" rx="230" fill="#22101a"/><path d="M267 532a245 245 0 0 1 490 0z" fill="url(#sun)"/><rect x="175" y="610" width="675" height="56" rx="28" fill="#faf0e6"/><rect x="256" y="712" width="513" height="56" rx="28" fill="#6db2f0"/><rect x="328" y="815" width="369" height="56" rx="28" fill="#956d69"/></svg></span>
      <div class="bt"><div class="brand">روز‌نگار</div></div>
    </div>
    <nav aria-label="بخش‌های برنامه">
      {#each pages as [id, label, comp, icon]}
        <button class="nav" class:on={page === id} aria-current={page === id ? 'page' : undefined} on:click={() => (page = id)}>
          <Icon name={icon} size={19} /><span class="lbl">{label}</span>
        </button>
      {/each}
    </nav>
    <div class="grow" />
    <button class="nav set" class:on={page === 'settings'} aria-current={page === 'settings' ? 'page' : undefined} on:click={() => (page = 'settings')}>
      <Icon name="settings" size={19} /><span class="lbl">تنظیمات</span>
    </button>
    <div class="bkw"><Backup compact /></div>
  </aside>
  <main><svelte:component this={current} /></main>
</div>
</div>

<style>
  .frame { display: flex; flex-direction: column; height: 100%; }
  .shell { display: flex; flex: 1; min-height: 0; padding: 14px; gap: 14px; }
  .frame :global(.tb + .shell) { padding-top: 0; }
  .side { width: 244px; flex: none; display: flex; flex-direction: column; gap: 20px; padding: 20px 14px 14px; border-radius: calc(26px * var(--rk, 1));
    background: var(--side); border: 1px solid var(--border); backdrop-filter: var(--blur); -webkit-backdrop-filter: var(--blur); box-shadow: var(--shadow); overflow-y: auto; }
  .brandrow { display: flex; align-items: center; gap: 12px; padding: 0 6px; }
  .logo { display: inline-flex; width: 42px; height: 42px; align-items: center; justify-content: center; border-radius: calc(14px * var(--rk, 1)); }
  .brand { font-size: 21px; font-weight: 700; line-height: 1.2; } .small { font-size: 12px; } .grow { flex: 1; }
  nav { display: flex; flex-direction: column; gap: 6px; }
  .nav { display: flex; align-items: center; gap: 12px; min-height: 46px; padding: 0 16px; border-radius: calc(16px * var(--rk, 1)); border: 1px solid transparent; background: transparent; text-align: start; cursor: pointer; font-size: 14.5px; transition: background .15s; }
  .nav:hover:not(.on) { background: var(--chip); }
  .nav.on { background: var(--accent); color: var(--on-accent); font-weight: 700; }
  .set { border-color: var(--border); }
  @media (max-width: 1180px) {
    .side { width: 76px; padding: 18px 10px 12px; align-items: stretch; } .bt, .lbl, .bkw { display: none; } .brandrow { justify-content: center; padding: 0; }
    .nav { justify-content: center; padding: 0; } .shell { padding: 10px; gap: 10px; }
  }
  @media (max-width: 640px) { .shell { flex-direction: column-reverse; padding: 8px; gap: 8px; } .side { width: auto; flex-direction: row; padding: 6px; border-radius: calc(22px * var(--rk, 1)); gap: 4px; overflow: visible; }
    .brandrow, .grow { display: none; } nav { flex-direction: row; flex: 1; } .nav { flex: 1; min-height: 44px; } .set { border: 1px solid transparent; flex: none; width: 48px; } }
  main { flex: 1; min-width: 0; overflow-y: auto; overflow-x: hidden; padding: 0 8px 24px; }
  @media (max-height: 700px) and (min-width: 641px) { .side { gap: 10px; padding-block: 12px 10px; } nav { gap: 3px; } .nav { min-height: 40px; flex: none; } }
</style>
