<script>
  import { S } from '../lib/store.svelte.js';
  import { ICON } from '../lib/icons.js';
  import { perf } from '../lib/perf.svelte.js';

  // The weather over the whole garden during an event. It sits behind the cards, in front of the backdrop.
  // Every event needs an entry here: how many bits fall or fly, and how long each one takes (s).
  // Smooth mode (perf.svelte.js) keeps the falling weather to about half as many pieces; the few that fly stay.
  // Starfall's meteors and the northern lights are in the painted sky instead (scene.js), so nothing hangs over the garden.
  const COUNT = { rain: 110, wind: 36, flutter: 9, stars: 0, moon: 26, bees: 7, snow: 90, rainbow: 0, aurora: 0 };
  const LEN = { rain: [0.55, 1], wind: [6, 11], flutter: [16, 26], stars: [5, 10], moon: [3, 6], bees: [9, 15], snow: [7, 14], rainbow: [1, 1], aurora: [9, 16] };
  const rnd = (a, b) => a + Math.random() * (b - a);

  const type = $derived(S.event?.type || '');
  const bits = $derived.by(() => {
    if (!type || !LEN[type]) return [];
    const [lo, hi] = LEN[type];
    const n = COUNT[type] || 0;
    return Array.from({ length: perf.lite && n > 12 ? Math.round(n * 0.5) : n }, () => {
      const d = rnd(lo, hi);
      return { x: rnd(-10, 105), y: rnd(0, 90), d: d.toFixed(2), o: (-rnd(0, d)).toFixed(2), s: rnd(0.6, 1.25).toFixed(2), dy: rnd(-30, 30).toFixed(0) };
    });
  });
</script>

{#if type}
  <div class="wx wx-{type}" aria-hidden="true">
    <div class="wx-tint"></div>
    {#if type === 'rainbow'}<div class="wx-arc"></div>{/if}
    {#if type === 'snow'}<div class="wx-drift"></div>{/if}
    {#each bits as b, i (i)}
      <i style="left:{b.x}%;top:{b.y}%;--d:{b.d}s;--o:{b.o}s;--s:{b.s};--dy:{b.dy}vh">{#if type === 'flutter'}{@html ICON.flutter}{:else if type === 'bees'}{@html ICON.bees}{/if}</i>
    {/each}
  </div>
{/if}
