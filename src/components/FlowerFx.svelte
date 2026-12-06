<script>
  import { ICON } from '../lib/icons.js';
  import { EVENTS } from '../lib/events.js';

  // What an event does to one flower, drawn over its pot. Only shown while the flower's keeper is here.
  // Rain has no effect of its own on the pot: the rain falling over the whole page is enough.
  let { type = '', small = false } = $props();
</script>

{#if EVENTS[type] && type !== 'rain'}
  <!-- sized to the pot, so the pieces move in container units (cqw, cqh); on a small flower every piece is a fleck -->
  <span class={['pointer-events-none absolute inset-0 z-2 @container-size', small && '[&_i]:h-[9px]! [&_i]:w-[3px]!']} aria-hidden="true">
    {#if type === 'wind'}
      {#each Array(6) as _, i}<i class="absolute top-[38%] left-1/2 -m-[7px] h-[15px] w-3 animate-[fx-orbit_3s_linear_var(--o)_infinite] rounded-[0_100%_0_100%] bg-pink bg-[radial-gradient(circle_at_30%_30%,rgba(255,255,255,.6),transparent_60%)] shadow-[inset_-2px_-2px_3px_rgba(80,30,20,.25)] odd:bg-sun motion-reduce:hidden" style="--a:{i * 60}deg;--o:{-(i * 0.5).toFixed(2)}s"></i>{/each}
    {:else if type === 'flutter'}
      {#each ['0s', '-3.2s'] as o (o)}<b class="svg-fill absolute top-[30%] left-1/2 -m-[9cqw] size-[18cqw] animate-[fx-circle_6.4s_linear_var(--o)_infinite] text-[rgba(70,45,30,.55)] motion-reduce:hidden [&>svg]:animate-[wx-flap_.28s_ease-in-out_infinite_alternate]" style="--o:{o}">{@html ICON.flutter}</b>{/each}
    {:else if type === 'stars'}
      <span class="absolute inset-x-[8%] top-0 h-[72%] animate-[fx-glow_2.6s_ease-in-out_infinite] rounded-full bg-[radial-gradient(closest-side,rgba(255,232,150,.6),rgba(190,170,240,.26)_60%,transparent)]"></span>
      {#each Array(5) as _, i}<i class="svg-fill absolute -m-[4.5cqw] size-[9cqw] animate-[fx-twinkle_1.8s_ease-in-out_var(--o)_infinite] text-[rgba(110,80,20,.5)] drop-shadow-[0_0_4px_rgba(255,236,160,.9)] motion-reduce:hidden" style="left:{[22, 74, 30, 68, 50][i]}%;top:{[22, 18, 48, 44, 8][i]}%;--o:{-(i * 0.4).toFixed(1)}s">{@html ICON.sparkle}</i>{/each}
    {:else if type === 'snow'}
      {#each Array(8) as _, i}<i class="absolute top-0 size-[2.6cqw] animate-[fx-flake_var(--d)_linear_var(--o)_infinite] rounded-full bg-white shadow-[0_0_4px_rgba(255,255,255,.8)] motion-reduce:hidden" style="left:{[18, 32, 46, 60, 74, 84, 26, 66][i]}%;--o:{-(i * 0.55).toFixed(2)}s;--d:{3 + (i % 3) * 0.6}s"></i>{/each}
    {:else if type === 'rainbow'}
      <span class="absolute inset-x-[14%] top-[4%] aspect-[2/1] animate-[fx-glow_3s_ease-in-out_infinite] rounded-[50%_50%_0_0/100%_100%_0_0] bg-[radial-gradient(circle_at_50%_100%,transparent_54%,rgba(195,178,224,.7)_55%,rgba(169,207,220,.7)_61%,rgba(184,214,162,.7)_67%,rgba(242,208,122,.7)_73%,rgba(239,176,168,.7)_79%,transparent_80%)] motion-reduce:animate-none"></span>
    {:else if type === 'aurora'}
      <span class="absolute inset-x-[4%] top-[2%] h-[60%] animate-[fx-aurora_4s_ease-in-out_infinite_alternate] rounded-full bg-[radial-gradient(closest-side,rgba(143,224,184,.45),rgba(195,166,240,.28)_60%,transparent)] blur-[4px] motion-reduce:animate-none"></span>
    {/if}
  </span>
{/if}
