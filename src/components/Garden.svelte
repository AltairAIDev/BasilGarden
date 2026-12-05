<script>
  import { S, lovesFor, here } from '../lib/store.svelte.js';
  import { sfx } from '../lib/sound.svelte.js';
  import FlowerFx from './FlowerFx.svelte';
  import { STAGE, growthAt, stageOf, hydrated, TRAITS, PRISM_IDS, prismatic } from '../lib/game.js';
  import { art, emptyPlot } from '../lib/art.js';
  import { ICON } from '../lib/icons.js';

  // The garden is one open field: everyone's flower is planted in the grass, all in view at once.
  // Back rows sit further away (smaller), front rows nearer. Click a flower to go and visit it.

  let copied = $state('');
  let fieldEl = $state();
  let fieldW = $state(0);

  // The painted backdrop ends just behind the back row, so the flowers stand in the grass.
  $effect(() => {
    if (!fieldEl) return;
    const world = fieldEl.closest('.world');
    const place = () => {
      const wr = world.getBoundingClientRect(), fr = fieldEl.getBoundingClientRect();
      S.horizon = Math.max(240, Math.round(fr.top - wr.top + 70));
    };
    const ro = new ResizeObserver(place);
    ro.observe(world);
    ro.observe(fieldEl);
    place();
    return () => { ro.disconnect(); S.horizon = null; };
  });

  // Everyone's flowers, oldest first. Redrawn every 20 s (S.slow) and whenever anything changes.
  const list = $derived.by(() => {
    const now = Math.max(S.slow, Date.now() - 20000);
    const all = Object.values(S.plots).filter(p => !p.gone);
    if (S.me) all.push(S.me);
    return all.sort((a, b) => a.born - b.born).map(p => {
      const L = lovesFor(p.id), g = growthAt(p, now, L), s = stageOf(g);
      const prism = prismatic(p);
      const traits = p.up.mut.filter(id => TRAITS[id] && (!prism || !PRISM_IDS.includes(id)));
      return { id: p.id, p, L, s, prism, traits, dry: s > 0 && !hydrated(p, now), svg: art(p, now, L, true), mine: p.id === S.uid, live: here(p.id, Date.now()) };
    });
  });

  // A steady little number from an id, so each flower keeps its own spot and sway.
  const hash = str => { let h = 2166136261; for (const ch of String(str)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return (h >>> 0) / 4294967296; };

  // Lay the field out in staggered rows: the oldest flowers at the back, newcomers planted at the front,
  // so nobody moves when a friend joins. The last spot is always a patch of free soil for the next friend.
  const layout = $derived.by(() => {
    const W = fieldW || 960;
    const items = [...list, { id: '__free', free: true }];
    const n = items.length;
    const cols = Math.min(n, Math.max(3, Math.min(6, Math.round(W / 215))));
    const rows = Math.ceil(n / cols);
    const cell = W / cols;
    const base = Math.min(230, cell * 1.15);
    const top = 30;
    let y = top;
    const out = [];
    for (let r = 0; r < rows; r++) {
      const t = rows > 1 ? r / (rows - 1) : 1;
      const s = 0.7 + 0.3 * t;                      // further back is smaller
      const w = base * s, h = w * 0.86;
      y += r === 0 ? h : h * 0.7 + 50 * s;          // rows overlap a little; the stagger keeps flowers apart
      const inRow = Math.min(cols, n - r * cols);
      const shift = inRow === cols && rows > 1 ? (r % 2 ? 0.25 : -0.25) * cell : 0;
      for (let c = 0; c < inRow; c++) {
        const it = items[r * cols + c];
        const j = hash(it.id), k = hash(it.id + '~');
        let x = (c + 0.5 + (cols - inRow) / 2) * cell + shift + (j - 0.5) * cell * 0.2;
        x = Math.max(w * 0.42, Math.min(W - w * 0.42, x));
        out.push({ it, x, y: y + (k - 0.5) * 12 * s, w, s, cell, z: r * 100 + Math.round(k * 50), sway: 4 + j * 3, delay: -k * 6 });
      }
    }
    return { spots: out, height: Math.round(y + 80) };
  });

  // Grass tufts, clover and tiny wildflowers scattered over the field. Seeded, so they stay put.
  const decor = $derived.by(() => {
    const W = Math.round(fieldW || 960), H = layout.height;
    let seed = 7;
    const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
    const bits = [];
    const count = Math.round((W * H) / 5200);
    for (let i = 0; i < count; i++) {
      const x = rnd() * W, y = 20 + rnd() * (H - 20), d = 0.55 + 0.45 * (y / H), kind = rnd();
      if (kind < 0.62) {
        const h = (7 + rnd() * 9) * d, lean = (rnd() - 0.5) * 6;
        bits.push(`<path class="tuft" d="M${x - 4 * d} ${y}q${lean - 1} ${-h * .6} ${lean - 3} ${-h}M${x} ${y}q${lean} ${-h * .7} ${lean + 1} ${-h * 1.25}M${x + 4 * d} ${y}q${lean + 2} ${-h * .5} ${lean + 5} ${-h * .9}"/>`);
      } else if (kind < 0.8) {
        const r = (1.6 + rnd() * 1.4) * d, col = rnd() < 0.6 ? 'wild-a' : rnd() < 0.5 ? 'wild-b' : 'wild-c';
        bits.push(`<g class="${col}"><circle cx="${x - r}" cy="${y}" r="${r}"/><circle cx="${x + r}" cy="${y}" r="${r}"/><circle cx="${x}" cy="${y - r}" r="${r}"/><circle cx="${x}" cy="${y + r}" r="${r}"/><circle class="eye" cx="${x}" cy="${y}" r="${r * .7}"/></g>`);
      } else if (kind < 0.92) {
        bits.push(`<ellipse class="patch" cx="${x}" cy="${y}" rx="${(18 + rnd() * 30) * d}" ry="${(5 + rnd() * 6) * d}"/>`);
      } else {
        bits.push(`<ellipse class="pebble" cx="${x}" cy="${y}" rx="${(3 + rnd() * 3) * d}" ry="${(2 + rnd() * 1.5) * d}"/>`);
      }
    }
    return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true">${bits.join('')}</svg>`;
  });

  function visit(it) {
    sfx.click();
    if (it.mine) { location.hash = '#/'; return; }
    S.visit = it.id;
    location.hash = '#/';
  }

  async function invite(label) {
    const link = location.href.split('#')[0];
    try { await navigator.clipboard.writeText(link); copied = label; }
    catch (e) { copied = `${label}:${link}`; }
    setTimeout(() => { copied = ''; }, 2500);
  }
</script>

<section id="garden" class="band garden">
  <div class="ghead">
    <div class="sign">
      <h2>The garden</h2>
      <p>{list.length} flower{list.length === 1 ? '' : 's'} in the field · click one to visit</p>
    </div>
    <button class="btn" type="button" onclick={() => invite('top')}>{copied === 'top' ? 'Link copied' : 'Copy invite link'}</button>
  </div>

  <div class="field" bind:this={fieldEl} bind:clientWidth={fieldW} style="height:{layout.height}px">
    <div class="field-decor">{@html decor}</div>
    {#each layout.spots as sp (sp.it.id)}
      {@const it = sp.it}
      <div class="plant" class:me={it.mine} class:free={it.free}
        style="left:{sp.x}px;top:{sp.y}px;--w:{sp.w}px;--cell:{sp.cell}px;--s:{sp.s};--sway:{sp.sway}s;--delay:{sp.delay}s;z-index:{sp.z}">
        {#if it.free}
          <button class="plant-hit" type="button" onclick={() => invite('free')} aria-label="Free spot: copy an invite link for a friend">
            <span class="pzone"></span>
            <span class="plant-art"><span class="sway">{@html emptyPlot()}</span></span>
            <span class="ptag"><b>{copied === 'free' ? 'Link copied' : 'Free spot'}</b><small>invite a friend</small></span>
          </button>
        {:else}
          <button class="plant-hit" type="button" onclick={() => visit(it)}
            aria-label={it.mine ? `${it.p.name}, your flower. Go and tend it` : `Visit ${it.p.name}, ${it.p.keeper}'s flower`}>
            <span class="pzone"></span>
            <span class="plant-art">
              <span class="sway">{@html it.svg}</span>
              {#if it.live}<FlowerFx type={S.event?.type} small />{/if}
            </span>
            <span class="ptag">
              <b>{#if it.live}<span class="here-dot"></span>{/if}{it.p.name}</b>
              <small>{it.mine ? 'yours' : it.p.keeper} · {STAGE[it.s].toLowerCase()}</small>
              {#if it.prism || it.traits.length || it.dry || it.L}
                <span class="picons">
                  {#if it.dry}<span class="pico dry" title="Thirsty">{@html ICON.drop}</span>{/if}
                  {#if it.L}<span class="pico love" title="{it.L} love today">{@html ICON.heartFull}<b>{it.L}</b></span>{/if}
                  {#if it.prism}<span class="pico" title="Prismatic">{@html ICON.prismatic}</span>{/if}
                  {#each it.traits.slice(0, it.prism ? 2 : 3) as id (id)}<span class="pico" title={TRAITS[id].name}>{@html ICON[id] || ICON.sparkle}</span>{/each}
                  {#if it.traits.length > (it.prism ? 2 : 3)}<span class="pico more">+{it.traits.length - (it.prism ? 2 : 3)}</span>{/if}
                </span>
              {/if}
            </span>
            <em class="go" aria-hidden="true">{it.mine ? 'Tend it' : 'Visit'}{@html ICON.right}</em>
          </button>
        {/if}
      </div>
    {/each}
  </div>
  {#if copied.includes(':')}<p class="note paper">Copy this link: {copied.slice(copied.indexOf(':') + 1)}</p>{/if}
  <p class="note paper">Click a friend's flower to visit it and send love. Every bit of love helps it grow 10% faster that day (up to 50%).</p>
</section>
