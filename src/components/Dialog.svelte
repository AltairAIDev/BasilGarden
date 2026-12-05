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

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
<div class="dialog" class:done onclick={() => { shown = text.length; }}>
  <p aria-hidden="true">{text.slice(0, shown)}<span class="ghost">{text.slice(shown)}</span></p>
  <p class="sr" aria-live="polite">{text}</p>
  {#if text && done}<span class="more" aria-hidden="true"></span>{/if}
</div>
