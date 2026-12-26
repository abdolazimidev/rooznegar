<script>
  import { createEventDispatcher, onDestroy } from 'svelte';
  import Icon from './Icon.svelte';
  export let value;
  export let options = [];
  export let label = '';
  export let width = '';
  const dispatch = createEventDispatcher();
  let open = false, root, list, hi = 0, up = false;
  $: cur = options.find((o) => o.v === value);

  function toggle() {
    open = !open;
    if (open) {
      hi = Math.max(0, options.findIndex((o) => o.v === value));
      const r = root.getBoundingClientRect();
      up = innerHeight - r.bottom < 260 && r.top > 260;
      setTimeout(() => list?.querySelector('.on')?.scrollIntoView({ block: 'nearest' }), 0);
      document.addEventListener('mousedown', away, true);
    } else document.removeEventListener('mousedown', away, true);
  }
  function away(e) { if (root && !root.contains(e.target)) { open = false; document.removeEventListener('mousedown', away, true); } }
  function pick(o) { value = o.v; dispatch('change', o.v); open = false; document.removeEventListener('mousedown', away, true); }
  function key(e) {
    if (!open && (e.key === 'ArrowDown' || e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); toggle(); return; }
    if (!open) return;
    if (e.key === 'Escape') { open = false; }
    else if (e.key === 'ArrowDown') { e.preventDefault(); hi = Math.min(options.length - 1, hi + 1); list.children[hi]?.scrollIntoView({ block: 'nearest' }); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); hi = Math.max(0, hi - 1); list.children[hi]?.scrollIntoView({ block: 'nearest' }); }
    else if (e.key === 'Enter') { e.preventDefault(); pick(options[hi]); }
  }
  onDestroy(() => document.removeEventListener('mousedown', away, true));
</script>

<div class="sel" bind:this={root} style={width ? `width:${width}` : ''}>
  <button type="button" class="trig field" aria-haspopup="listbox" aria-expanded={open} aria-label={label} on:click={toggle} on:keydown={key}>
    <span class="v">{cur ? cur.l : ''}</span><Icon name="chevron-down" size={16} />
  </button>
  {#if open}
    <ul class="pop" class:up role="listbox" bind:this={list}>
      {#each options as o, i}
        <li role="option" aria-selected={o.v === value} class:on={o.v === value} class:hi={i === hi} on:mousedown|preventDefault={() => pick(o)} on:mouseenter={() => (hi = i)}>{o.l}</li>
      {/each}
    </ul>
  {/if}
</div>

<style>
  .sel { position: relative; display: inline-block; min-width: 92px; }
  .trig { width: 100%; display: flex; align-items: center; justify-content: space-between; gap: 8px; cursor: pointer; text-align: start; min-height: 40px; }
  .pop { position: absolute; z-index: 60; inset-inline: 0; top: calc(100% + 6px); margin: 0; padding: 6px; list-style: none; max-height: 250px; overflow-y: auto; min-width: max-content;
    border-radius: calc(18px * var(--rk, 1)); background: var(--pop); border: 1px solid var(--border); box-shadow: 0 16px 40px rgba(0, 0, 0, .35); }
  .pop.up { top: auto; bottom: calc(100% + 6px); }
  li { padding: 9px 14px; border-radius: calc(12px * var(--rk, 1)); cursor: pointer; white-space: nowrap; }
  li.hi { background: var(--chip); } li.on { background: var(--accent); color: var(--on-accent); font-weight: 700; }
</style>
