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

<button
  class="can {phase}"
  class:full={!watered}
  type="button"
  aria-label={watered ? `Watering can, empty. It refills in ${untilMidnight}` : 'Watering can: press and hold to water your flower'}
  onpointerdown={down}
  onpointerup={stop}
  onpointercancel={stop}
  onclick={click}
  oncontextmenu={e => e.preventDefault()}
>
  <span class="can-art">{@html picture}</span>
  <span class="spout" aria-hidden="true">
    {#if phase === 'pour' && fill > 0}
      {#each Array(9) as _, i}<i style="--d:{(i * 0.07).toFixed(2)}s;--x:{((i % 3) - 1) * 5}px"></i>{/each}
    {/if}
  </span>
</button>

{#if !watered && phase === 'rest'}
  <span class="can-tag ask" aria-hidden="true">Hold to water</span>
{:else if watered && phase !== 'splash'}
  <span class="can-tag" aria-hidden="true">Refills in {untilMidnight}</span>
{/if}

{#if phase === 'pour'}
  <span class="pour-meter" aria-hidden="true"><i style="width:{fill * 100}%"></i><b>{fill < 1 ? 'Pouring… keep holding' : 'Full!'}</b></span>
{/if}
{#if phase === 'splash'}
  <span class="splash" aria-hidden="true"><i></i><i></i><i></i></span>
{/if}
