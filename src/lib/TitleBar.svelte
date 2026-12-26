<script>
  const native = typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window;
  async function win(action) {
    const { getCurrentWindow } = await import('@tauri-apps/api/window');
    await getCurrentWindow()[action]();
  }
</script>

{#if native}
  <header class="tb" data-tauri-drag-region dir="ltr">
    <div class="ctl">
      <button on:click={() => win('minimize')} aria-label="کوچک کردن">
        <svg width="10" height="10" viewBox="0 0 10 10"><path d="M0 5h10" /></svg></button>
      <button on:click={() => win('toggleMaximize')} aria-label="بزرگ کردن">
        <svg width="10" height="10" viewBox="0 0 10 10"><rect x=".5" y=".5" width="9" height="9" rx="1.5" /></svg></button>
      <button class="close" on:click={() => win('close')} aria-label="بستن">
        <svg width="10" height="10" viewBox="0 0 10 10"><path d="M0 0l10 10M10 0L0 10" /></svg></button>
    </div>
  </header>
{/if}

<style>
  .tb { flex: none; height: 34px; display: flex; justify-content: flex-end; user-select: none; }
  .ctl { display: flex; }
  button { width: 44px; height: 34px; border: 0; background: transparent; color: var(--text); opacity: .75; cursor: pointer; display: flex; align-items: center; justify-content: center; }
  button:hover { opacity: 1; background: var(--chip); }
  .close:hover { background: #e81123; color: #fff; }
  svg { fill: none; stroke: currentColor; stroke-width: 1; }
</style>
