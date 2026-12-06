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

  // A wash of colour over the page for each event (the night skies darken the painting itself instead, in scene.js).
  const TINT = {
    rain: 'bg-[linear-gradient(rgba(40,62,80,.38),rgba(40,62,80,.12))]',
    wind: 'bg-[linear-gradient(rgba(240,190,170,.2),transparent_70%)]',
    flutter: 'bg-[radial-gradient(circle_at_50%_30%,rgba(255,236,170,.24),transparent_70%)]',
    bees: 'bg-[radial-gradient(circle_at_50%_40%,rgba(255,214,110,.22),transparent_70%)]',
    snow: 'bg-[linear-gradient(rgba(190,210,232,.32),rgba(225,236,248,.14))]',
    rainbow: 'bg-[linear-gradient(rgba(255,240,215,.2),transparent_60%)]'
  };
  // How each falling or flying piece looks and moves. Each piece is placed at its own left/top, takes --d seconds,
  // starts --o seconds in, is --s times the usual size and drifts --dy up or down.
  const PIECE = {
    rain: 'top-[-15%]! w-0.5 h-[calc(28px*var(--s))] rounded-xs bg-[linear-gradient(transparent,rgba(214,234,250,.9))] animate-[wx-rain_var(--d)_linear_var(--o)_infinite]',
    wind: 'left-[-8%]! w-[calc(14px*var(--s))] h-[calc(18px*var(--s))] rounded-[0_100%_0_100%] bg-pink nth-[3n]:bg-sun nth-[4n]:bg-[#fbf3e4] bg-[radial-gradient(circle_at_30%_30%,rgba(255,255,255,.6),transparent_60%)] shadow-[inset_-2px_-2px_3px_rgba(80,30,20,.25)] animate-[wx-wind_var(--d)_linear_var(--o)_infinite]',
    flutter: 'left-[-8%]! size-[calc(40px*var(--s))] text-[rgba(70,45,30,.55)] animate-[wx-flutter_var(--d)_linear_var(--o)_infinite] svg-fill [&>svg]:animate-[wx-flap_.3s_ease-in-out_infinite_alternate]',
    moon: 'size-[calc(5px*var(--s))] rounded-full bg-[#eef4ff] shadow-[0_0_8px_2px_rgba(200,220,255,.7)] opacity-0 animate-[fx-twinkle_var(--d)_ease-in-out_var(--o)_infinite]',
    bees: 'left-[-8%]! size-[calc(30px*var(--s))] text-[rgba(70,45,30,.6)] animate-[wx-flutter_var(--d)_linear_var(--o)_infinite] svg-fill [&>svg]:animate-[wx-buzz_.12s_linear_infinite_alternate]',
    // soft flakes that sway on the way down
    snow: 'top-[-8%]! size-[calc(8px*var(--s))] nth-[3n]:size-[calc(4px*var(--s))] nth-[3n]:opacity-70 rounded-full bg-[radial-gradient(circle,#fff_40%,rgba(255,255,255,.6)_70%,transparent)] blur-[.3px] lite:blur-none animate-[wx-snow_var(--d)_linear_var(--o)_infinite]'
  };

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
  <div class="pointer-events-none fixed inset-0 -z-1 overflow-hidden" aria-hidden="true">
    <div class="absolute inset-0 animate-[wx-in_2.5s_ease-out_both] {TINT[type] || ''}"></div>
    <!-- Rainbow: one big soft arc across the sky -->
    {#if type === 'rainbow'}<div class="absolute inset-x-[8%] top-[6vh] aspect-[2/1] animate-[wx-arc_3s_ease-out_both] rounded-[50%_50%_0_0/100%_100%_0_0] bg-[radial-gradient(circle_at_50%_100%,transparent_56%,rgba(195,178,224,.55)_57%,rgba(169,207,220,.55)_61%,rgba(184,214,162,.55)_65%,rgba(242,208,122,.55)_69%,rgba(239,176,168,.55)_73%,transparent_74%)] blur-[3px] motion-reduce:animate-none"></div>{/if}
    <!-- Snowfall: a drift building up along the bottom -->
    {#if type === 'snow'}<div class="absolute inset-x-[-5%] bottom-[-2vh] h-[9vh] animate-[wx-pile_40s_ease-out_both] rounded-[50%_50%_0_0/100%_100%_0_0] bg-[linear-gradient(#fbfdff,#dde9f4)] opacity-85 shadow-[0_-4px_18px_rgba(255,255,255,.5)] motion-reduce:animate-none"></div>{/if}
    {#each bits as b, i (i)}
      <i class="absolute block motion-reduce:hidden {PIECE[type] || ''}" style="left:{b.x}%;top:{b.y}%;--d:{b.d}s;--o:{b.o}s;--s:{b.s};--dy:{b.dy}vh">{#if type === 'flutter'}{@html ICON.flutter}{:else if type === 'bees'}{@html ICON.bees}{/if}</i>
    {/each}
  </div>
{/if}
