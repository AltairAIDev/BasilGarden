<script>
  import { onMount } from 'svelte';
  import { W, H, BANDS, VIEW_H, MAX_VW, CLOUD_PAD, paintFar, paintNear, paintLawn, paintSky, skyAt, eventSky, fitSky, eventBand, tintInto, lightLayer, eventLayer, paintLight, paintEvent } from '../lib/scene.js';
  import { perf } from '../lib/perf.svelte.js';
  import { S as store } from '../lib/store.svelte.js';

  // The painted backdrop (see scene.js). The sky follows the visitor's own clock: it's repainted every minute, the
  // garden below is painted once per palette (day or night), kept untinted off-screen, and only re-tinted when the
  // light has visibly changed. Everything is painted at about the size it's shown (capped, since soft brushwork doesn't
  // need full retina detail and a phone pays for every pixel; capped lower in smooth mode), again if it grows a lot.
  // The near bushes wait a frame, so the main picture shows first. While the backdrop is scrolled out of view, it
  // stops moving.
  //
  // The painting (scene.js) is painted off screen; the canvases on the page hold the part of it that fits the box,
  // centred and anchored at the bottom, copied out of it.
  //
  // The moving light, and an event's sky, are painted onto two canvases of their own by one animation loop (about 30
  // frames a second in smooth mode). It stops while the backdrop is scrolled away or the tab is hidden, and for
  // visitors who prefer less motion it paints everything once, holding still.
  //
  // To see other hours without waiting: add ?sky=18.5 to the address for a fixed hour (here half past six in the
  // evening), or ?sky=lapse to watch a whole day go by in about a minute and a half.
  //
  // A garden event changes the sky as soon as it starts (eventSky in scene.js): a night sky with a meteor shower for
  // Starfall, curtains of light for the northern lights, a full moon, a grey overcast for rain and snow. To see one
  // without waiting, add ?event=stars (or rain, snow, moon, aurora...) to the address: it changes only the backdrop.
  let box = $state(), skyC = $state(), far = $state(), cloud = $state(), near = $state(), evC = $state(), lightC = $state();
  let night = false, still = $state(false);
  const evQ = typeof location === 'object' ? new URLSearchParams(location.search).get('event') : null;
  const ev = $derived(evQ || store.event?.type || '');

  // smooth mode switched on or off: paint again at the new resolution (and pick up the new light layer)
  let refresh = null;
  // (and when an event starts or ends: the sky changes with it)
  $effect(() => { perf.lite; ev; refresh?.(); });

  // the view is centred on the front of the painting; how much of it shows is VIEW_H and MAX_VW (scene.js), and the
  // clouds' canvas reaches CLOUD_PAD further each side, for their drift (the w-[112%] canvas below)
  const FRONT = W / 2;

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
    // the panorama, off screen: sky, clouds, and the garden kept both untinted and tinted
    const mk = () => document.createElement('canvas');
    const pano = { sky: mk(), cloud: mk(), farBase: mk(), far: mk(), nearBase: mk(), near: mk() };
    let k = 0, lite = perf.lite, pal = null, S = null, tinted = null, raf = 0, resizeT = 0;
    // has the light changed enough since the garden was last tinted to show?
    const same = (a, b) => b && a.every((v, i) => Math.abs(v - b[i]) < (i < 3 ? 3 : .008));

    // ---- the view ----
    // the box's size in CSS px, logical px per CSS px, the view's size in logical px
    let bw = 0, bh = 0, scale = 1, vw = W, vh = H;
    const measure = () => {
      const r = box.getBoundingClientRect();
      bw = r.width; bh = r.height;
      scale = Math.max(bh / VIEW_H, bw / MAX_VW) || 1;
      vw = bw / scale; vh = bh / scale;
    };

    // copy the view's part of one band of the panorama into a canvas on the page: `pad` is how far the canvas reaches
    // past each side of the view
    const put = (dst, img, band, left, top, pad, qq) => {
      const w = vw * (1 + 2 * pad), dw = Math.round(bw * (1 + 2 * pad) * qq), dh = Math.round(bh * qq);
      if (dst.width !== dw || dst.height !== dh) { dst.width = dw; dst.height = dh; }
      const c = dst.getContext('2d');
      c.clearRect(0, 0, dw, dh);
      if (!img.width) return;
      const [x0, y0, bandW, bandH] = BANDS[band], s = img.width / bandW, fx = dw / w, fy = dh / vh, L = left - vw * pad;
      const ya = Math.max(top, y0), yb = Math.min(top + vh, y0 + bandH);
      if (yb <= ya) return;
      const dy0 = Math.round((ya - top) * fy), dy1 = Math.round((yb - top) * fy), sy = (ya - y0) * s, sh = Math.min((yb - ya) * s, img.height - sy);
      const xa = Math.max(L, x0), xb = Math.min(L + w, x0 + bandW);
      if (xb <= xa) return;
      // whole pixels on the page
      const dx0 = Math.round((xa - L) * fx), dx1 = Math.round((xb - L) * fx);
      if (dx1 <= dx0) return;
      const sx = Math.max(0, (L + dx0 / fx - x0) * s), sw = Math.min((dx1 - dx0) / fx * s, img.width - sx);
      if (sw > 0 && sh > 0) c.drawImage(img, sx, sy, sw, sh, dx0, dy0, dx1 - dx0, dy1 - dy0);
    };
    const draw = () => {
      if (!bw || !bh || !k) return;
      // the canvases on the page hold no more detail than the panorama has
      const qq = Math.min(devicePixelRatio || 1, k / scale);
      const left = FRONT - vw / 2, top = H - vh;
      put(skyC, pano.sky, 'sky', left, top, 0, qq);
      put(cloud, pano.cloud, 'sky', left, top, CLOUD_PAD, qq);
      put(far, pano.far, 'far', left, top, 0, qq);
      put(near, pano.near, 'near', left, top, 0, qq);
      Object.assign(view, { left, top, vw, vh, k: scale * qq, dw: Math.round(bw * qq), dh: Math.round(bh * qq) });
      // the light in the same frame as the painting (the loop paints it again as time goes by)
      paintLights(calm() ? null : performance.now() / 1000);
    };

    // ---- the moving light ----
    // the view, for the light's canvases (see paintLight in scene.js)
    const view = { left: 0, top: 0, vw: W, vh: H, k: 1, dw: 0, dh: 0 };
    let light = lightLayer(lite), evL = eventLayer(ev, lite), rays = { x: 1180, y: 250, flip: 1, a: 0 }, band = eventBand(0);
    const fit = c => {
      const x = c.getContext('2d');
      if (c.width !== view.dw || c.height !== view.dh) { c.width = view.dw; c.height = view.dh; }
      else { x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, c.width, c.height); }
      return x;
    };
    function paintLights(t) {
      if (!view.dw || !view.dh || !lightC) return;
      paintLight(fit(lightC), light, view, { t, night, overcast: ev === 'rain' || ev === 'snow', rays });
      if (evL) paintEvent(fit(evC), evL, view, { t, band });
      else if (evC.width) evC.width = 0;
    }
    let loopRaf = 0, lastT = 0;
    const loop = now => {
      loopRaf = 0;
      if (still || document.hidden || calm()) return;
      // smooth mode: about 30 frames a second, plenty for light this slow
      if (!perf.lite || now - lastT > 30) { lastT = now; paintLights(now / 1000); }
      loopRaf = requestAnimationFrame(loop);
    };
    // start the loop (or, for less motion, paint once, holding still)
    const go = () => {
      if (calm()) { cancelAnimationFrame(loopRaf); loopRaf = 0; paintLights(null); }
      else if (!loopRaf && !still && !document.hidden) loopRaf = requestAnimationFrame(loop);
    };
    const reduce = matchMedia('(prefers-reduced-motion: reduce)'), calm = () => reduce.matches;

    // ---- painting ----
    const lawn = () => document.documentElement.style.setProperty('--lawnTile', `url(${paintLawn(pal, S.tint)})`);
    const ground = () => {
      paintFar(pano.farBase, pal, k);
      tintInto(pano.far, pano.farBase, S.tint);
      tinted = S.tint;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        paintNear(pano.nearBase, pal, k);
        tintInto(pano.near, pano.nearBase, tinted);
        lawn();
        draw();
      });
    };
    const update = (sizeChanged, force = false) => {
      let repaint = force;
      if (sizeChanged || force || !k) {
        measure();
        const cap = perf.lite ? .9 : innerWidth < 700 ? 1.1 : 1.3;
        const want = Math.min(cap, Math.max(.5, scale * (devicePixelRatio || 1)));
        if (!k || force || want > k * 1.2) { k = Math.ceil(want * 10) / 10; repaint = true; }
      }
      // the front view is anchored at the bottom: how much of the old painting's top it leaves out (in its own units).
      // The sun and moon, and an event's sky, are kept inside the part of the sky it shows.
      const top = Math.max(0, H - vh);
      S = fitSky(eventSky(skyAt(hourNow()), ev), top);
      paintSky(pano.sky, pano.cloud, S, k);
      night = S.dark;
      if (repaint || S.night !== pal) { pal = S.night; ground(); }
      else if (!same(S.tint, tinted)) { tinted = S.tint; tintInto(pano.far, pano.farBase, tinted); tintInto(pano.near, pano.nearBase, tinted); lawn(); }
      // the sunbeams come from wherever the sun is, mirrored when it's in the east
      const [sx, sy] = S.sun;
      rays = { x: sx, y: sy, flip: sx < W / 2 ? -1 : 1, a: S.sunUp ? S.rays : 0 };
      // the event's meteors or glows, fitted into the strip of sky that shows
      band = eventBand(top);
      draw();
    };

    update(true);
    go();
    refresh = () => { const was = lite; lite = perf.lite; light = lightLayer(lite); evL = eventLayer(ev, lite); update(false, was !== lite); };
    const tick = setInterval(() => {
      if (document.hidden) return;
      if (lapse) lapseH = (lapseH + .1) % 24;
      update(false);
    }, lapse ? 400 : 60000);
    const onVisible = () => { if (!document.hidden) { update(false); go(); } };
    reduce.addEventListener('change', go);
    document.addEventListener('visibilitychange', onVisible);
    // a new size: the view is fitted to it straight away, the painting itself only once the resizing stops
    const ro = new ResizeObserver(() => {
      measure(); draw();
      clearTimeout(resizeT); resizeT = setTimeout(() => update(true), 250);
    });
    ro.observe(box);
    // nothing to animate while the backdrop is scrolled away
    const io = new IntersectionObserver(([e]) => { still = !e.isIntersecting; go(); });
    io.observe(box);
    return () => {
      refresh = null;
      clearInterval(tick); document.removeEventListener('visibilitychange', onVisible);
      ro.disconnect(); io.disconnect(); clearTimeout(resizeT);
      cancelAnimationFrame(raf); cancelAnimationFrame(loopRaf);
      reduce.removeEventListener('change', go);
    };
  });
</script>

<!-- The backdrop fills the top of .world down to the horizon (--horizon, set by the page below), and its bottom edge
     fades into the lawn tile, so there is no seam where it ends. While it's scrolled out of view it holds still. -->
<div class={['absolute inset-x-0 top-0 -z-1 h-[var(--horizon,560px)] overflow-hidden [mask-image:linear-gradient(to_bottom,#000_calc(100%-80px),transparent)]',
  '[&_canvas]:absolute [&_canvas]:inset-0 [&_canvas]:block [&_canvas]:size-full [&_canvas]:object-cover [&_canvas]:object-bottom',
  still && '[&,&_*]:[animation-play-state:paused]!']} aria-hidden="true" bind:this={box}>
  <canvas bind:this={skyC}></canvas>
  <!-- the camera copies what it sees of the panorama into these canvases; the clouds' canvas reaches 6% past each
       side, for its drift -->
  <canvas class="left-[-6%]! w-[112%]! animate-clouds" bind:this={cloud}></canvas>
  <!-- an event's sky moves behind the trees and fence, never over them -->
  <canvas bind:this={evC}></canvas>
  <canvas bind:this={far}></canvas>
  <canvas class="origin-bottom animate-breeze" bind:this={near}></canvas>
  <canvas bind:this={lightC}></canvas>
</div>
