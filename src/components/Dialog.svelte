<script>
  import { prefersReducedMotion } from 'svelte/motion';
  let { text = '' } = $props();

  // Type the line out a letter at a time, like a picture-book game. Click to show it all.
  let shown = $state(0);
  $effect(() => {
    const full = text;
    if (prefersReducedMotion.current) { shown = full.length; return; }
    shown = 0;
    const id = setInterval(() => {
      shown += 1;
      if (shown >= full.length) clearInterval(id);
    }, 24);
    return () => clearInterval(id);
  });
  const done = $derived(shown >= text.length);
</script>

<!-- black with a white frame, like the text boxes it is a nod to -->
<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
<div class="relative mx-[3px] mt-[18px] min-h-20 cursor-pointer border-[3px] border-white bg-[#0d0d0d] px-[18px] py-3.5 text-[19px] text-white shadow-[0_0_0_3px_#0d0d0d,0_14px_30px_-12px_rgba(0,0,0,.6)] xl:mt-3 xl:min-h-16 xl:px-4 xl:py-2.5" onclick={() => { shown = text.length; }}>
  <p aria-hidden="true">{text.slice(0, shown)}<span class="invisible">{text.slice(shown)}</span></p>
  <p class="sr-only" aria-live="polite">{text}</p>
  {#if text && done}<span class="absolute right-3.5 bottom-2 size-0 animate-nudge border-x-[7px] border-t-[9px] border-x-transparent border-t-white" aria-hidden="true"></span>{/if}
</div>
