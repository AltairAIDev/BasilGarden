<script>
  import { onMount } from 'svelte';
  import { W, H, PW, X0, SKY_TOP, BANDS, paintFar, paintNear, paintLawn, paintSky, skyAt, eventSky, fitSky, eventBand, tintInto, motionSVG, eventSVG } from '../lib/scene.js';
  import { perf } from '../lib/perf.svelte.js';
  import { S as store } from '../lib/store.svelte.js';
  import { cam } from '../lib/camera.svelte.js';

  // The painted backdrop (see scene.js). The sky follows the visitor's own clock: it's repainted every minute, the
  // garden below is painted once per palette (day or night), kept untinted off-screen, and only re-tinted when the
  // light has visibly changed. Everything is painted at about the size it's shown (capped, since soft brushwork doesn't
  // need full retina detail and a phone pays for every pixel; capped lower in smooth mode), again if it grows a lot.
  // The near bushes wait a frame, so the main picture shows first. While the backdrop is scrolled out of view, it
  // stops moving.
  //
  // The camera. The painting is a panorama all the way round the pot, with sky overhead, painted off screen; the four
  // canvases on the page only hold what the camera sees, copied out of it whenever the camera moves. Drag the sky
  // sideways to turn round (it glides on a little when let go), and down to look up. Looking up, the sky moves the
  // whole way and the garden less, the near bushes least, as if they stood closer to the pot. The pot itself stays in
  // front, so it feels like turning round your flower. The moving light (motionSVG) follows: its sky part with the
  // sky, its garden part with the garden. The header's LookAround button turns back to the front.
  // A drag starts only on the bare backdrop (not on a card, the pot or a button) and only inside it; on a touch
  // screen it only turns (an up-and-down swipe still scrolls the page; see `.world` in app.css).
  //
  // To see other hours without waiting: add ?sky=18.5 to the address for a fixed hour (here half past six in the
  // evening), or ?sky=lapse to watch a whole day go by in about a minute and a half.
  //
  // A garden event changes the sky as soon as it starts (eventSky in scene.js): a night sky with a meteor shower for
  // Starfall, curtains of light for the northern lights, a full moon, a grey overcast for rain and snow. To see one
  // without waiting, add ?event=stars (or rain, snow, moon, aurora...) to the address: it changes only the backdrop.
  let box = $state(), skyC = $state(), far = $state(), cloud = $state(), near = $state();
  let night = $state(false), still = $state(false);
  const svg = $derived(motionSVG(perf.lite));
  const evQ = typeof location === 'object' ? new URLSearchParams(location.search).get('event') : null;
  const ev = $derived(evQ || store.event?.type || '');
  const evSvg = $derived(eventSVG(ev, perf.lite));

  // smooth mode switched on or off: paint again at the new resolution (and pick up the new light layer)
  let refresh = null;
  // (and when an event starts or ends: the sky changes with it)
  $effect(() => { perf.lite; svg; ev; refresh?.(); });

  // how much of the painting the front view shows: about VIEW_H tall, never more than MAX_VW wide (so there's always
  // more to turn round to), and how far up the camera can look
  const VIEW_H = 760, MAX_VW = 2200, MAX_TILT = 420, FRONT = W / 2;
  // how far each layer moves down as the camera looks up, against the sky's whole way
  const FAR_RATE = .45, NEAR_RATE = .3;
  // the clouds' canvas reaches this far past each side of the view (a share of its width), for their drift (app.css)
  const CLOUD_PAD = .06;
  // what a drag can start on: the bare backdrop, between the cards
  const BARE = 'html,body,.world,.band,.grow,.stage-col,.top,.ghead,main,section';
  const HINTED = 'bg-look';
  const mod = (a, n) => ((a % n) + n) % n;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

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

    // ---- the camera ----
    // the box's size in CSS px, logical px per CSS px, the view's size in logical px; where the camera faces (the
    // logical x at the middle of the view: FRONT, plus or minus whole turns) and how far it looks up
    let bw = 0, bh = 0, scale = 1, vw = W, vh = H, yaw = FRONT, tilt = 0, spin = 0, drawRaf = 0;
    const maxTilt = () => clamp(H - vh - SKY_TOP, 0, MAX_TILT);
    const measure = () => {
      const r = box.getBoundingClientRect();
      bw = r.width; bh = r.height;
      scale = Math.max(bh / VIEW_H, bw / MAX_VW) || 1;
      vw = bw / scale; vh = bh / scale;
      tilt = Math.min(tilt, maxTilt());
    };

    // copy what the camera sees of one band of the panorama into a canvas on the page: `pad` is how far the canvas
    // reaches past each side of the view, `drop` how far the band has moved down as the camera looks up
    const put = (dst, img, band, left, top, pad, drop, qq) => {
      const w = vw * (1 + 2 * pad), dw = Math.round(bw * (1 + 2 * pad) * qq), dh = Math.round(bh * qq);
      if (dst.width !== dw || dst.height !== dh) { dst.width = dw; dst.height = dh; }
      const c = dst.getContext('2d');
      c.clearRect(0, 0, dw, dh);
      if (!img.width) return;
      const [x0, y0, bandW, bandH] = BANDS[band], s = img.width / bandW, fx = dw / w, fy = dh / vh, L = left - vw * pad;
      const ya = Math.max(top - drop, y0), yb = Math.min(top - drop + vh, y0 + bandH);
      if (yb <= ya) return;
      const dy0 = Math.round((ya - top + drop) * fy), dy1 = Math.round((yb - top + drop) * fy), sy = (ya - y0) * s, sh = Math.min((yb - ya) * s, img.height - sy);
      // the band repeats every turn: the view can take in the end of one turn and the start of the next
      for (let n = -1; n <= 1; n++) {
        const a = x0 + n * PW, xa = Math.max(L, a), xb = Math.min(L + w, a + bandW);
        if (xb <= xa) continue;
        // whole pixels on the page, so the two sides of the seam meet without a hairline between them
        const dx0 = Math.round((xa - L) * fx), dx1 = Math.round((xb - L) * fx);
        if (dx1 <= dx0) continue;
        const sx = Math.max(0, (L + dx0 / fx - a) * s), sw = Math.min((dx1 - dx0) / fx * s, img.width - sx);
        if (sw > 0 && sh > 0) c.drawImage(img, sx, sy, sw, sh, dx0, dy0, dx1 - dx0, dy1 - dy0);
      }
    };
    const draw = () => {
      cancelAnimationFrame(drawRaf); drawRaf = 0;
      if (!bw || !bh || !k) return;
      // the canvases on the page hold no more detail than the panorama has
      const qq = Math.min(devicePixelRatio || 1, k / scale);
      const left = mod(yaw - vw / 2 - X0, PW) + X0, top = H - vh;
      put(skyC, pano.sky, 'sky', left, top, 0, tilt, qq);
      put(cloud, pano.cloud, 'sky', left, top, CLOUD_PAD, tilt, qq);
      put(far, pano.far, 'far', left, top, 0, tilt * FAR_RATE, qq);
      put(near, pano.near, 'near', left, top, 0, tilt * NEAR_RATE, qq);
      const vb = `${left.toFixed(1)} ${top.toFixed(1)} ${vw.toFixed(1)} ${vh.toFixed(1)}`;
      for (const s of box.querySelectorAll('svg')) s.setAttribute('viewBox', vb);
      for (const g of box.querySelectorAll('[data-layer]')) g.setAttribute('transform', `translate(0 ${(tilt * (g.dataset.layer === 'sky' ? 1 : FAR_RATE)).toFixed(1)})`);
      cam.away = Math.abs(mod(yaw - FRONT + PW / 2, PW) - PW / 2) > 40 || tilt > 30;
    };
    const later = () => { if (!drawRaf) drawRaf = requestAnimationFrame(draw); };

    const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
    const halt = () => { cancelAnimationFrame(spin); spin = 0; };
    // the visitor has found out they can look around: no more hint
    const seen = () => {
      if (!cam.hint) return;
      cam.hint = false;
      try { localStorage.setItem(HINTED, '1'); } catch {}
    };
    // turn smoothly to face `toYaw` and look up by `toTilt`
    const turnTo = (toYaw, toTilt) => {
      halt();
      const y0 = yaw, t0 = tilt, t1 = clamp(toTilt, 0, maxTilt()), start = performance.now(), dur = calm() ? 0 : 650;
      const step = now => {
        const p = dur ? Math.min(1, (now - start) / dur) : 1, e = 1 - (1 - p) ** 3;
        yaw = y0 + (toYaw - y0) * e; tilt = t0 + (t1 - t0) * e;
        draw();
        spin = p < 1 ? requestAnimationFrame(step) : 0;
      };
      spin = requestAnimationFrame(step);
    };
    cam.home = () => { seen(); turnTo(yaw - (mod(yaw - FRONT + PW / 2, PW) - PW / 2), 0); };
    cam.turn = (dx, dy = 0) => { seen(); turnTo(yaw + dx, tilt + dy); };
    try { cam.hint = localStorage.getItem(HINTED) !== '1'; } catch { cam.hint = false; }
    // (the hint only waits so long each visit)
    const hintT = setTimeout(() => { cam.hint = false; }, 14000);

    let drag = null, v = 0;
    const onDown = e => {
      if (drag || e.button !== 0 || !e.isPrimary || !(e.target instanceof Element) || !e.target.matches(BARE)) return;
      const r = box.getBoundingClientRect();
      if (e.clientY < r.top || e.clientY > r.bottom) return;
      halt(); v = 0;
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY, t: e.timeStamp, on: false, touch: e.pointerType === 'touch', el: e.target };
    };
    const onMove = e => {
      if (!drag || e.pointerId !== drag.id) return;
      const dx = e.clientX - drag.x, dy = drag.touch ? 0 : e.clientY - drag.y;
      if (!drag.on) {
        if (Math.hypot(dx, dy) < 6) return;
        drag.on = true;
        document.documentElement.classList.add('looking');
        getSelection()?.removeAllRanges();
        try { drag.el.setPointerCapture(drag.id); } catch {}
        seen();
      }
      // the painting follows the pointer: drag left to turn right, drag down to look up
      const dt = Math.max(8, e.timeStamp - drag.t), turn = -dx / scale;
      v = v * .5 + turn / dt * .5;
      yaw += turn;
      tilt = clamp(tilt + dy / scale, 0, maxTilt());
      drag.x = e.clientX; drag.y = e.clientY; drag.t = e.timeStamp;
      later();
    };
    const onUp = e => {
      if (!drag || e.pointerId !== drag.id) return;
      const { on, t } = drag;
      drag = null;
      document.documentElement.classList.remove('looking');
      if (!on || e.type === 'pointercancel' || calm() || e.timeStamp - t > 90) return;
      // let go while turning: the view glides on and slows to a stop
      v = clamp(v, -5, 5);
      let last = performance.now();
      const glide = now => {
        const dt = Math.min(40, now - last);
        last = now;
        yaw += v * dt; v *= Math.exp(-dt / 300);
        draw();
        spin = Math.abs(v) > .02 ? requestAnimationFrame(glide) : 0;
      };
      spin = requestAnimationFrame(glide);
    };
    addEventListener('pointerdown', onDown);
    addEventListener('pointermove', onMove);
    addEventListener('pointerup', onUp);
    addEventListener('pointercancel', onUp);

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
      for (const rays of box.querySelectorAll('.rays')) {
        const [sx, sy] = S.sun, flip = sx < W / 2 ? -1 : 1;
        rays.setAttribute('transform', `translate(${sx.toFixed(0)} ${sy.toFixed(0)}) scale(${flip} 1) translate(-1180 -250)`);
        // (an attribute, not a style: a style would give the group `transform-box: fill-box` from app.css)
        rays.setAttribute('opacity', S.sunUp ? S.rays.toFixed(2) : '0');
      }
      // the event's meteors or glows, fitted into the strip of sky that shows
      box.querySelector('.ev-band')?.setAttribute('transform', eventBand(top));
      draw();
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
    // a new size: the camera's view is fitted to it straight away, the painting itself only once the resizing stops
    const ro = new ResizeObserver(() => {
      measure(); draw();
      clearTimeout(resizeT); resizeT = setTimeout(() => update(true), 250);
    });
    ro.observe(box);
    // nothing to animate while the backdrop is scrolled away
    const io = new IntersectionObserver(([e]) => { still = !e.isIntersecting; });
    io.observe(box);
    return () => {
      refresh = null;
      cam.home = cam.turn = null; cam.away = cam.hint = false;
      removeEventListener('pointerdown', onDown); removeEventListener('pointermove', onMove);
      removeEventListener('pointerup', onUp); removeEventListener('pointercancel', onUp);
      document.documentElement.classList.remove('looking');
      clearInterval(tick); clearTimeout(hintT); document.removeEventListener('visibilitychange', onVisible);
      ro.disconnect(); io.disconnect(); clearTimeout(resizeT);
      cancelAnimationFrame(raf); cancelAnimationFrame(drawRaf); halt();
    };
  });
</script>

<div class="scene" class:after-dark={night} class:overcast={ev === 'rain' || ev === 'snow'} class:still aria-hidden="true" bind:this={box}>
  <canvas bind:this={skyC}></canvas>
  <canvas class="clouds" bind:this={cloud}></canvas>
  <!-- an event's sky moves behind the trees and fence, never over them -->
  {@html evSvg}
  <canvas bind:this={far}></canvas>
  <canvas class="near" bind:this={near}></canvas>
  {@html svg}
</div>
