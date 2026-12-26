<script>
  import { ICONS } from './icons.js';
  export let name;
  export let size = 18;
  export let stroke = 0;
</script>

<svg class="ico" width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">{@html ICONS[name] || ''}</svg>

<style>
  .ico { flex: none; display: inline-block; vertical-align: middle; stroke: currentColor; stroke-width: .5; stroke-linejoin: round; }
</style>
