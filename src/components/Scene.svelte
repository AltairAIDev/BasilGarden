<script>
  import { onMount } from 'svelte';
  import { W, H, paintFar, paintNear, paintLawn, paintSky, skyAt, tintInto, motionSVG } from '../lib/scene.js';

  // The painted backdrop (see scene.js). The sky follows the visitor's own clock: it's repainted every minute, the
  // garden below is painted once per palette (day or night), kept untinted off-screen, and only re-tinted as the hours
  // pass. Everything is painted at the size it's shown (capped, since soft brushwork doesn't need full retina detail
  // and a phone pays for every pixel), again if it grows a lot. The near bushes wait a frame, so the main picture
  // shows first.
  //
  // To see other hours without waiting: add ?sky=18.5 to the address for a fixed hour (here half past six in the
  // evening), or ?sky=lapse to watch a whole day go by in about a minute and a half.
  let box = $state(), skyC = $state(), far = $state(), cloud = $state(), near = $state();
  let night = $state(false);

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
    const rays = box.querySelector('.rays');
    let k = 0, pal = null, S = null, raf = 0, resizeT = 0;

    const lawn = () => document.documentElement.style.setProperty('--lawnTile', `url(${paintLawn(pal, S.tint)})`);
    const ground = () => {
      paintFar(farBase, pal, k);
      tintInto(far, farBase, S.tint);
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => { paintNear(nearBase, pal, k); tintInto(near, nearBase, S.tint); lawn(); });
    };
    const update = sizeChanged => {
      S = skyAt(hourNow());
      if (sizeChanged || !k) {
        const r = box.getBoundingClientRect();
        const cap = innerWidth < 700 ? 1.3 : 1.6;
        const want = Math.min(cap, Math.max(.6, Math.max(r.width / W, r.height / H) * (devicePixelRatio || 1)));
        if (k && want <= k * 1.2) sizeChanged = false;
        else { k = Math.ceil(want * 10) / 10; sizeChanged = true; }
      }
      paintSky(skyC, cloud, S, k);
      if (sizeChanged || S.night !== pal) { pal = S.night; night = pal; ground(); }
      else { tintInto(far, farBase, S.tint); tintInto(near, nearBase, S.tint); lawn(); }
      // the sunbeams come from wherever the sun is, mirrored when it's in the east
      if (rays) {
        const [sx, sy] = S.sun, flip = sx < W / 2 ? -1 : 1;
        rays.setAttribute('transform', `translate(${sx.toFixed(0)} ${sy.toFixed(0)}) scale(${flip} 1) translate(-1180 -250)`);
        // (an attribute, not a style: a style would give the group `transform-box: fill-box` from app.css)
        rays.setAttribute('opacity', S.sunUp ? S.rays.toFixed(2) : '0');
      }
    };

    update(true);
    const tick = setInterval(() => {
      if (document.hidden) return;
      if (lapse) lapseH = (lapseH + .1) % 24;
      update(false);
    }, lapse ? 400 : 60000);
    const onVisible = () => { if (!document.hidden) update(false); };
    document.addEventListener('visibilitychange', onVisible);
    const ro = new ResizeObserver(() => { clearTimeout(resizeT); resizeT = setTimeout(() => update(true), 250); });
    ro.observe(box);
    return () => { clearInterval(tick); document.removeEventListener('visibilitychange', onVisible); ro.disconnect(); clearTimeout(resizeT); cancelAnimationFrame(raf); };
  });
</script>

<div class="scene" class:after-dark={night} aria-hidden="true" bind:this={box}>
  <canvas bind:this={skyC}></canvas>
  <canvas class="clouds" bind:this={cloud}></canvas>
  <canvas bind:this={far}></canvas>
  <canvas class="near" bind:this={near}></canvas>
  {@html motionSVG}
</div>
