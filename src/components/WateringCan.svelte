<script>
  import { wateringCan } from '../lib/art.js';
  import { sfx } from '../lib/sound.svelte.js';

  // Press and hold the can: it lifts over the pot, tips, and pours. Hold until the meter fills.
  // Keyboard users press Enter or Space once and the can pours by itself.
  let { watered = false, now = Date.now(), onpoured, onshort, onempty } = $props();

  const LIFT = 320, POUR = 1300;          // ms to lift the can, then ms of pouring
  let phase = $state('rest');             // rest | pour | splash | empty
  let fill = $state(0);                   // 0..1 how much water has gone in
  let raf = 0, start = 0, auto = false;
  const picture = wateringCan();
  // the paper tag by the can, tipped a little
  const tag = 'pointer-events-none absolute top-[68%] -right-[2%] z-3 [transform:rotate(4deg)] rounded-[8px_12px_8px_10px] border px-2.5 font-hand text-[17px] leading-[1.3] font-bold whitespace-nowrap shadow-lift-s';

  const untilMidnight = $derived.by(() => {
    const d = new Date(now); d.setHours(24, 0, 0, 0);
    const m = Math.max(0, Math.ceil((d - now) / 60000));
    return m >= 60 ? `${Math.floor(m / 60)}h ${m % 60}m` : `${m}m`;
  });

  function step(t) {
    fill = Math.max(0, Math.min(1, (t - start - LIFT) / POUR));
    if (fill >= 1) return finish();
    raf = requestAnimationFrame(step);
  }
  function begin(isAuto) {
    if (phase !== 'rest') return;
    if (watered) { empty(); return; }
    sfx.pourStart();
    auto = isAuto; phase = 'pour'; fill = 0; start = performance.now();
    raf = requestAnimationFrame(step);
  }
  function finish() {
    cancelAnimationFrame(raf);
    sfx.pourStop();
    phase = 'splash';
    onpoured?.();
    setTimeout(() => { phase = 'rest'; fill = 0; }, 900);
  }
  function stop() {
    if (phase !== 'pour' || auto) return;
    cancelAnimationFrame(raf);
    sfx.pourStop();
    phase = 'rest';
    const f = fill; fill = 0;
    onshort?.(f);
  }
  function empty() {
    phase = 'empty';
    onempty?.();
    setTimeout(() => { if (phase === 'empty') phase = 'rest'; }, 600);
  }

  function down(e) {
    if (e.button !== 0) return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    begin(false);
  }
  // A click with detail 0 comes from the keyboard (or a screen reader).
  function click(e) { if (e.detail === 0) begin(true); }

  /** Let other buttons ("Water now") start a pour. */
  export function pour() { begin(true); }

  $effect(() => () => { cancelAnimationFrame(raf); sfx.pourStop(); });
</script>

<!-- (the can and its bits are placed in percent of the .stage box, so it knows where the soil is) -->
<button
  class={['absolute top-[77%] left-[70%] z-3 aspect-[160/124] w-[32%] origin-[60%_64.5%] cursor-grab touch-none p-0 drop-shadow-[2px_6px_5px_rgba(30,20,5,.3)] transition-transform duration-[.32s] ease-spring [-webkit-tap-highlight-color:transparent] [-webkit-touch-callout:none] focus-dash [--ring:4px] focus-visible:rounded-xl',
    phase === 'rest' && (watered ? 'hover:[transform:translateY(-6px)_rotate(-6deg)]' : 'animate-can-bob'),
    phase === 'pour' && 'cursor-grabbing [transform:translate(-11%,-232%)_rotate(-45deg)]',
    phase === 'empty' && 'animate-shake',
    watered && 'saturate-[.45]']}
  type="button"
  aria-label={watered ? `Watering can, empty. It refills in ${untilMidnight}` : 'Watering can: press and hold to water your flower'}
  onpointerdown={down}
  onpointerup={stop}
  onpointercancel={stop}
  onclick={click}
  oncontextmenu={e => e.preventDefault()}
>
  <span class="svg-fill pointer-events-none block size-full [&>svg]:pointer-events-none">{@html picture}</span>
  <span class="absolute top-[33%] left-[6.3%] size-0 rotate-45" aria-hidden="true">
    {#if phase === 'pour' && fill > 0}
      {#each Array(9) as _, i}<i class="absolute top-0 left-[var(--x)] -ml-[3px] h-3 w-1.5 animate-fall rounded-[50%_50%_50%_50%/62%_62%_38%_38%] bg-[linear-gradient(90deg,rgba(255,255,255,.85),#8cc8e8_45%,#5e9fc4)] opacity-0" style="--d:{(i * 0.07).toFixed(2)}s;--x:{((i % 3) - 1) * 5}px"></i>{/each}
    {/if}
  </span>
</button>

{#if !watered && phase === 'rest'}
  <span class="{tag} animate-tag-pulse border-[rgba(30,60,70,.22)] bg-sky text-on" aria-hidden="true">Hold to water</span>
{:else if watered && phase !== 'splash'}
  <span class="{tag} border-line bg-paper-solid text-ink" aria-hidden="true">Refills in {untilMidnight}</span>
{/if}

{#if phase === 'pour'}
  <span class="pointer-events-none absolute inset-x-[12%] -bottom-0.5 z-6 h-8 overflow-hidden rounded-full border-[1.5px] border-line2 bg-paper-solid shadow-lift-s" aria-hidden="true"><i class="absolute inset-y-0 left-0 bg-sky bg-[repeating-linear-gradient(-45deg,transparent_0_8px,rgba(255,255,255,.4)_8px_13px)]" style="width:{fill * 100}%"></i><b class="relative block text-center font-hand text-[18px] leading-[29px] font-bold text-ink">{fill < 1 ? 'Pouring… keep holding' : 'Full!'}</b></span>
{/if}
{#if phase === 'splash'}
  <span class="pointer-events-none absolute top-[73.5%] left-[66%] z-3" aria-hidden="true">
    {#each [0, 0.12, 0.24] as d (d)}<i class="absolute -top-2 -left-[30px] h-4 w-[60px] animate-ripple rounded-full border-2 border-[rgba(150,205,235,.85)] opacity-0" style="animation-delay:{d}s"></i>{/each}
  </span>
{/if}
