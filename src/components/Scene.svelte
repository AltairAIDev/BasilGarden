<script>
  import { onMount } from 'svelte';
  import { W, H, NEAR_REACH, paintFar, paintNear, paintLawn, paintSky, skyAt, eventSky, fitSky, eventBand, tintInto, motionSVG, eventSVG } from '../lib/scene.js';
  import { perf } from '../lib/perf.svelte.js';
  import { S as store } from '../lib/store.svelte.js';

  // The painted backdrop (see scene.js). The sky follows the visitor's own clock: it's repainted every minute, the
  // garden below is painted once per palette (day or night), kept untinted off-screen, and only re-tinted when the
  // light has visibly changed. Everything is painted at the size it's shown (capped, since soft brushwork doesn't need
  // full retina detail and a phone pays for every pixel; capped lower in smooth mode), again if it grows a lot. The
  // near bushes wait a frame, so the main picture shows first, and are skipped when the backdrop is cropped so narrow
  // that they'd be out of sight (a phone held upright). While the backdrop is scrolled out of view, it stops moving.
  //
  // To see other hours without waiting: add ?sky=18.5 to the address for a fixed hour (here half past six in the
  // evening), or ?sky=lapse to watch a whole day go by in about a minute and a half.
  //
  // A garden event changes the sky as soon as it starts (eventSky in scene.js): a night sky with a meteor shower for
  // Starfall, curtains of light for the northern lights, a full moon, a grey overcast for rain and snow. To see one
  // without waiting, add ?event=stars (or rain, snow, moon, aurora...) to the address: it changes only the backdrop.
  let box = $state(), skyC = $state(), far = $state(), cloud = $state(), near = $state();
  let night = $state(false), nearShown = $state(false), still = $state(false);
  const svg = $derived(motionSVG(perf.lite));
  const evQ = typeof location === 'object' ? new URLSearchParams(location.search).get('event') : null;
  const ev = $derived(evQ || store.event?.type || '');
  const evSvg = $derived(eventSVG(ev, perf.lite));

  // smooth mode switched on or off: paint again at the new resolution (and pick up the new light layer)
  let refresh = null;
  // (and when an event starts or ends: the sky changes with it)
  $effect(() => { perf.lite; svg; ev; refresh?.(); });

  onMount(() => {
    const q = new URLSearchParams(location.search).get('sky');
    const lapse = q === 'lapse', fixed = q && !lapse && isFinite(parseFloat(q)) ? parseFloat(q) : null;
    let lapseH = 4;
    const hourNow = () => {
      if (fixed != null) return fixed;
      if (lapse) return lapseH;
      const d = new Date();
      return d.getHours() + d.getMinutes() / 60 + d.getSeconds() / 3600;
    };
    const farBase = document.createElement('canvas'), nearBase = document.createElement('canvas');
    let k = 0, top = 0, lite = perf.lite, pal = null, S = null, tinted = null, nearOn = null, raf = 0, resizeT = 0;
    // has the light changed enough since the garden was last tinted to show?
    const same = (a, b) => b && a.every((v, i) => Math.abs(v - b[i]) < (i < 3 ? 3 : .008));

    const lawn = () => document.documentElement.style.setProperty('--lawnTile', `url(${paintLawn(pal, S.tint)})`);
    const ground = () => {
      paintFar(farBase, pal, k);
      tintInto(far, farBase, S.tint);
      tinted = S.tint;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        if (nearOn) { paintNear(nearBase, pal, k); tintInto(near, nearBase, tinted); }
        else { nearBase.width = nearBase.height = 0; near.width = near.height = 0; }   // give the memory back
        nearShown = nearOn;
        lawn();
      });
    };
    const update = (sizeChanged, force = false) => {
      let repaint = force;
      if (sizeChanged || force || !k) {
        const r = box.getBoundingClientRect();
        const scale = Math.max(r.width / W, r.height / H) || 1;
        // the painting is anchored at the bottom: how much of its top is cut off (in its own units)
        top = Math.max(0, H - r.height / scale);
        // the canvases are cropped to fill the box: how much of each side edge is cut off
        const showNear = (W - r.width / scale) / 2 < NEAR_REACH;
        if (showNear !== nearOn) { nearOn = showNear; repaint = true; }
        const cap = perf.lite ? 1 : innerWidth < 700 ? 1.3 : 1.6;
        const want = Math.min(cap, Math.max(.6, scale * (devicePixelRatio || 1)));
        if (!k || force || want > k * 1.2) { k = Math.ceil(want * 10) / 10; repaint = true; }
      }
      S = fitSky(eventSky(skyAt(hourNow()), ev), top);
      paintSky(skyC, cloud, S, k);
      night = S.dark;
      if (repaint || S.night !== pal) { pal = S.night; ground(); }
      else if (!same(S.tint, tinted)) { tinted = S.tint; tintInto(far, farBase, tinted); tintInto(near, nearBase, tinted); lawn(); }
      // the sunbeams come from wherever the sun is, mirrored when it's in the east
      const rays = box.querySelector('.rays');
      if (rays) {
        const [sx, sy] = S.sun, flip = sx < W / 2 ? -1 : 1;
        rays.setAttribute('transform', `translate(${sx.toFixed(0)} ${sy.toFixed(0)}) scale(${flip} 1) translate(-1180 -250)`);
        // (an attribute, not a style: a style would give the group `transform-box: fill-box` from app.css)
        rays.setAttribute('opacity', S.sunUp ? S.rays.toFixed(2) : '0');
      }
      // the event's meteors or glows, fitted into the strip of sky that shows
      box.querySelector('.ev-band')?.setAttribute('transform', eventBand(top));
    };

    update(true);
    refresh = () => { const was = lite; lite = perf.lite; update(false, was !== lite); };
    const tick = setInterval(() => {
      if (document.hidden) return;
      if (lapse) lapseH = (lapseH + .1) % 24;
      update(false);
    }, lapse ? 400 : 60000);
    const onVisible = () => { if (!document.hidden) update(false); };
    document.addEventListener('visibilitychange', onVisible);
    const ro = new ResizeObserver(() => { clearTimeout(resizeT); resizeT = setTimeout(() => update(true), 250); });
    ro.observe(box);
    // nothing to animate while the backdrop is scrolled away
    const io = new IntersectionObserver(([e]) => { still = !e.isIntersecting; });
    io.observe(box);
    return () => {
      refresh = null;
      clearInterval(tick); document.removeEventListener('visibilitychange', onVisible);
      ro.disconnect(); io.disconnect(); clearTimeout(resizeT); cancelAnimationFrame(raf);
    };
  });
</script>

<div class="scene" class:after-dark={night} class:overcast={ev === 'rain' || ev === 'snow'} class:still aria-hidden="true" bind:this={box}>
  <canvas bind:this={skyC}></canvas>
  <canvas class="clouds" bind:this={cloud}></canvas>
  <!-- an event's sky moves behind the trees and fence, never over them -->
  {@html evSvg}
  <canvas bind:this={far}></canvas>
  <canvas class="near" bind:this={near} hidden={!nearShown}></canvas>
  {@html svg}
</div>
