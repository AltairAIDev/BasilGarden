<script>
  import { ICON } from '../lib/icons.js';
  // Left/right arrows on either side of the pot, to step through everyone's flowers in the garden.
  let { pos = 0, total = 0, prev, next } = $props();
</script>

{#if total > 1}
  <button class="nav-arrow left" type="button" title="Previous flower" aria-label="Previous flower ({pos} of {total})" onclick={prev}>{@html ICON.left}</button>
  <button class="nav-arrow right" type="button" title="Next flower" aria-label="Next flower ({pos} of {total})" onclick={next}>{@html ICON.right}</button>
  <span class="nav-count" aria-hidden="true">{pos} / {total}</span>
{/if}
