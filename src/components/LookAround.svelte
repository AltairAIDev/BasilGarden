<script>
  import { cam } from '../lib/camera.svelte.js';
  import { PW } from '../lib/scene.js';
  import { sfx } from '../lib/sound.svelte.js';

  // The camera's button in the header (see Scene.svelte). Facing the front, it turns a quarter of the way round;
  // turned away, it turns back to the front. While it has focus, the arrow keys turn and look up and down.
  // On a first visit a hint under it says the sky can be dragged, until the visitor first looks around.
  const STEP = PW / 16, LIFT = 90;
  function go() {
    sfx.click();
    if (cam.away) cam.home?.();
    else cam.turn?.(PW / 4);
  }
  function key(e) {
    const d = { ArrowLeft: [-STEP, 0], ArrowRight: [STEP, 0], ArrowUp: [0, LIFT], ArrowDown: [0, -LIFT] }[e.key];
    if (d) { e.preventDefault(); cam.turn?.(...d); }
    else if (e.key === 'Home') { e.preventDefault(); cam.home?.(); }
  }
</script>

<div class="look-wrap">
  <button class="tool look" class:away={cam.away} type="button" onclick={go} onkeydown={key}
    title={cam.away ? 'Face the garden again' : 'Look around: drag the sky, or use the arrow keys here'}
    aria-label={cam.away ? 'Face the garden again' : 'Look around the garden'}>
    <svg viewBox="0 0 32 32" aria-hidden="true" focusable="false"><g fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round">
      <circle cx="16" cy="11" r="4.6" fill="#ffe27a"/>
      <path d="M8.5 15.2C4.6 16.4 3 18 3 19.6c0 3.4 5.8 6 13 6s13 -2.6 13 -6c0 -1.6 -1.6 -3.2 -5.5 -4.4"/>
      <path d="M20.5 22.6l3.4 3l-3.8 2.2"/>
    </g></svg>
  </button>
  {#if cam.hint && !cam.away}<span class="look-hint" role="status">Drag the sky to look around</span>{/if}
</div>
