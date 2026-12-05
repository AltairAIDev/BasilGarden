<script>
  import { ICON } from '../lib/icons.js';
  import { EVENTS } from '../lib/events.js';

  // What an event does to one flower, drawn over its pot. Only shown while the flower's keeper is here.
  // Rain has no effect of its own on the pot: the rain falling over the whole page is enough.
  let { type = '', small = false } = $props();
</script>

{#if EVENTS[type] && type !== 'rain'}
  <span class="fx fx-{type}" class:small aria-hidden="true">
    {#if type === 'wind'}
      {#each Array(6) as _, i}<i style="--a:{i * 60}deg;--o:{-(i * 0.5).toFixed(2)}s"></i>{/each}
    {:else if type === 'flutter'}
      <b style="--o:0s">{@html ICON.flutter}</b><b style="--o:-3.2s">{@html ICON.flutter}</b>
    {:else if type === 'stars'}
      <span class="fx-glow"></span>
      {#each Array(5) as _, i}<i style="left:{[22, 74, 30, 68, 50][i]}%;top:{[22, 18, 48, 44, 8][i]}%;--o:{-(i * 0.4).toFixed(1)}s">{@html ICON.sparkle}</i>{/each}
    {:else if type === 'snow'}
      {#each Array(8) as _, i}<i style="left:{[18, 32, 46, 60, 74, 84, 26, 66][i]}%;--o:{-(i * 0.55).toFixed(2)}s;--d:{3 + (i % 3) * 0.6}s"></i>{/each}
    {:else if type === 'rainbow'}
      <span class="fx-arc"></span>
    {:else if type === 'aurora'}
      <span class="fx-aurora"></span>
    {/if}
  </span>
{/if}
