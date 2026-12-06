<script>
  import { ICON } from '../lib/icons.js';
  // Left/right arrows on either side of the pot, to step through everyone's flowers in the garden.
  let { pos = 0, total = 0, prev, next } = $props();
  const arrow = 'svg-fill absolute top-[48%] z-4 grid size-[46px] place-items-center rounded-full border-[1.5px] border-line2 bg-paper-solid p-2.5 text-ink shadow-lift-s transition-[translate,scale,background-color] duration-150 hover:scale-108 hover:bg-sun hover:text-on active:scale-94 focus-dash max-md:size-10 max-md:p-[9px]';
</script>

{#if total > 1}
  <button class="{arrow} -left-3.5 hover:-translate-x-[3px] max-md:-left-1" type="button" title="Previous flower" aria-label="Previous flower ({pos} of {total})" onclick={prev}>{@html ICON.left}</button>
  <button class="{arrow} -right-3.5 hover:translate-x-[3px] max-md:-right-1" type="button" title="Next flower" aria-label="Next flower ({pos} of {total})" onclick={next}>{@html ICON.right}</button>
  <span class="pointer-events-none absolute top-[calc(48%+52px)] -right-3.5 z-4 w-[46px] text-center font-hand text-base leading-[normal] font-bold text-ink [text-shadow:0_1px_3px_rgba(0,0,0,.5)] max-md:-right-1 max-md:w-10" aria-hidden="true">{pos} / {total}</span>
{/if}
