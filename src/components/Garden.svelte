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
        bits.push(`<path class="stroke-tuft opacity-75" fill="none" stroke-width="1.7" stroke-linecap="round" d="M${x - 4 * d} ${y}q${lean - 1} ${-h * .6} ${lean - 3} ${-h}M${x} ${y}q${lean} ${-h * .7} ${lean + 1} ${-h * 1.25}M${x + 4 * d} ${y}q${lean + 2} ${-h * .5} ${lean + 5} ${-h * .9}"/>`);
      } else if (kind < 0.8) {
        const r = (1.6 + rnd() * 1.4) * d, col = rnd() < 0.6 ? '#fbf3e4' : rnd() < 0.5 ? '#f6c8d4' : '#cdb8ff';
        bits.push(`<g fill="${col}"><circle cx="${x - r}" cy="${y}" r="${r}"/><circle cx="${x + r}" cy="${y}" r="${r}"/><circle cx="${x}" cy="${y - r}" r="${r}"/><circle cx="${x}" cy="${y + r}" r="${r}"/><circle fill="#f2c45c" cx="${x}" cy="${y}" r="${r * .7}"/></g>`);
      } else if (kind < 0.92) {
        bits.push(`<ellipse class="fill-patch" cx="${x}" cy="${y}" rx="${(18 + rnd() * 30) * d}" ry="${(5 + rnd() * 6) * d}"/>`);
      } else {
        bits.push(`<ellipse class="fill-pebble opacity-85" cx="${x}" cy="${y}" rx="${(3 + rnd() * 3) * d}" ry="${(2 + rnd() * 1.5) * d}"/>`);
      }
    }
    return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true">${bits.join('')}</svg>`;
  });

  // The pieces of a flower in the field. Pointing at one lifts it, lights the soil under it (always a little under
  // your own) and shows its "Visit" bubble.
  const hit = mine => `group pointer-events-none relative isolate m-0 flex w-full flex-col items-center p-0 [-webkit-tap-highlight-color:transparent] focus-visible:rounded-2xl focus-dash [--ring:4px]
    before:absolute before:inset-x-[14%] before:top-[calc(var(--w)*.7)] before:-z-1 before:h-[calc(var(--w)*.18)] before:rounded-full before:bg-[radial-gradient(closest-side,rgba(255,236,160,.75),rgba(255,236,160,0))] before:transition-opacity before:duration-250
    ${mine ? 'before:opacity-70' : 'before:opacity-0'} hover:before:opacity-100 focus-visible:before:opacity-100`;
  const zone = 'pointer-events-auto absolute inset-x-[30%] top-[22%] -z-1 h-[calc(var(--w)*.66)] rounded-[40%_40%_30%_30%]';
  const artCls = 'relative block aspect-[200/172] w-full text-[#2f2a20] transition-[translate,scale] duration-250 ease-calm group-hover:-translate-y-1.5 group-hover:scale-105 group-focus-visible:-translate-y-1.5 group-focus-visible:scale-105 group-active:-translate-y-0.5 group-active:scale-98';
  const sway = 'svg-fill block size-full origin-[50%_92%] animate-plant-sway [&_svg_g]:pointer-events-auto';
  // a paper name tag at the flower's feet, a little crooked
  const tag = 'pointer-events-auto relative mt-[calc(-4px*var(--s))] grid max-w-[min(calc(var(--w)+24px),calc(var(--cell)-6px))] rotate-[var(--tilt)] justify-items-center rounded-[5px_8px_5px_7px] border border-[rgba(110,75,30,.35)] px-[calc(10px*var(--s))] pt-0.5 pb-[3px] text-center leading-[1.1] text-[#3a2915] shadow-[0_2px_0_rgba(110,75,30,.25),0_8px_14px_-9px_rgba(30,15,0,.6)] transition-[rotate,translate] duration-250 ease-calm group-hover:-translate-y-0.5 group-hover:rotate-0';
  const tagName = 'max-w-full truncate font-hand text-[length:calc(21px*max(var(--s),.8))] leading-[normal] font-bold';
  const tagSub = 'max-w-full truncate text-[length:calc(14px*max(var(--s),.85))] text-[#6e5030]';
  const pico = 'inline-flex h-[22px] min-w-[22px] items-center justify-center gap-px rounded-full border border-[rgba(70,50,20,.22)] bg-chalk p-0.5 font-hand text-sm leading-none font-bold text-on shadow-[0_2px_5px_-2px_rgba(30,15,0,.45)] [&>svg]:block [&>svg]:size-[15px]';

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

<section id="garden" class="band">
  <div class="mx-auto mb-[26px] flex max-w-[1240px] flex-wrap items-end justify-between gap-3.5">
    <!-- a painted wooden sign -->
    <div class="relative -rotate-[1.5deg] rounded-[8px_12px_7px_10px] border border-wood-line bg-wood bg-[linear-gradient(rgba(255,230,190,.2),rgba(40,20,5,.15)),repeating-linear-gradient(0deg,transparent_0_13px,rgba(60,30,10,.12)_13px_15px)] px-6 pt-2.5 pb-3 text-[#fff4e0] shadow-[0_2px_0_rgba(60,30,10,.4),0_16px_26px_-14px_rgba(20,10,0,.7)]">
      <h2 class="[text-shadow:0_2px_3px_rgba(50,25,5,.45)]">The garden</h2>
      <p class="text-[17px] text-[#f6dfbd]">{list.length} flower{list.length === 1 ? '' : 's'} in the field · click one to visit</p>
    </div>
    <button class="btn" type="button" onclick={() => invite('top')}>{copied === 'top' ? 'Link copied' : 'Copy invite link'}</button>
  </div>

  <!-- one open field, every flower planted in the grass and all in view at once, a warm light pooled in the middle -->
  <div class="relative mx-auto max-w-[1240px] bg-[radial-gradient(ellipse_62%_58%_at_50%_60%,light-dark(rgba(255,236,170,.17),rgba(130,210,180,.06)),transparent_74%)]"
    bind:this={fieldEl} bind:clientWidth={fieldW} style="height:{layout.height}px">
    <div class="pointer-events-none absolute inset-0 [&>svg]:block [&>svg]:size-full [&>svg]:overflow-visible">{@html decor}</div>
    {#each layout.spots as sp, i (sp.it.id)}
      {@const it = sp.it}
      <!-- flowers overlap, so only the drawing, a zone round the stem and the name tag take the pointer, never the
           empty air around them -->
      <div class="pointer-events-none absolute w-[var(--w)] -translate-x-1/2 translate-y-[calc(var(--w)*-.86)] focus-within:z-[1000]! hover:z-[1000]!"
        style="left:{sp.x}px;top:{sp.y}px;--w:{sp.w}px;--cell:{sp.cell}px;--s:{sp.s};--sway:{sp.sway}s;--delay:{sp.delay}s;--tilt:{i % 2 ? -2 : 2}deg;z-index:{sp.z}">
        {#if it.free}
          <button class={hit(false)} type="button" onclick={() => invite('free')} aria-label="Free spot: copy an invite link for a friend">
            <span class={zone}></span>
            <span class="{artCls} opacity-85"><span class={sway}>{@html emptyPlot()}</span></span>
            <span class="{tag} border-dashed bg-[rgba(255,248,232,.55)]"><b class={tagName}>{copied === 'free' ? 'Link copied' : 'Free spot'}</b><small class={tagSub}>invite a friend</small></span>
          </button>
        {:else}
          <button class={hit(it.mine)} type="button" onclick={() => visit(it)}
            aria-label={it.mine ? `${it.p.name}, your flower. Go and tend it` : `Visit ${it.p.name}, ${it.p.keeper}'s flower`}>
            <span class={zone}></span>
            <span class={artCls}>
              <span class={sway}>{@html it.svg}</span>
              {#if it.live}<FlowerFx type={S.event?.type} small />{/if}
            </span>
            <span class="{tag} {it.mine ? 'bg-[#f3c9b8]' : 'bg-[#ead3a2]'} bg-[linear-gradient(rgba(255,255,255,.25),rgba(120,80,30,.08))]">
              <b class={tagName}>{#if it.live}<span class="here-dot mr-1 size-2"></span>{/if}{it.p.name}</b>
              <small class={tagSub}>{it.mine ? 'yours' : it.p.keeper} · {STAGE[it.s].toLowerCase()}</small>
              {#if it.prism || it.traits.length || it.dry || it.L}
                <span class="absolute top-0 left-1/2 flex -translate-x-1/2 -translate-y-[72%] gap-0.5">
                  {#if it.dry}<span class="{pico} animate-bob" title="Thirsty">{@html ICON.drop}</span>{/if}
                  {#if it.L}<span class="{pico} pr-1.5 pl-[3px]" title="{it.L} love today">{@html ICON.heartFull}<b>{it.L}</b></span>{/if}
                  {#if it.prism}<span class={pico} title="Prismatic">{@html ICON.prismatic}</span>{/if}
                  {#each it.traits.slice(0, it.prism ? 2 : 3) as id (id)}<span class={pico} title={TRAITS[id].name}>{@html ICON[id] || ICON.sparkle}</span>{/each}
                  {#if it.traits.length > (it.prism ? 2 : 3)}<span class="{pico} px-[5px]">+{it.traits.length - (it.prism ? 2 : 3)}</span>{/if}
                </span>
              {/if}
            </span>
            <!-- a little "Visit" bubble above the flower when you point at it -->
            <em class={['pointer-events-none absolute top-0 left-1/2 z-3 inline-flex -translate-x-1/2 -translate-y-[40%] scale-85 items-center gap-0.5 rounded-full border border-[rgba(90,40,30,.25)] bg-sheen py-0.5 pr-1.5 pl-3 font-hand text-[17px] leading-[1.2] font-bold whitespace-nowrap text-on not-italic opacity-0 shadow-lift-s transition-[opacity,translate,scale] duration-250 ease-calm',
              'group-hover:-translate-y-[70%] group-hover:scale-100 group-hover:opacity-100 group-focus-visible:-translate-y-[70%] group-focus-visible:scale-100 group-focus-visible:opacity-100 [&>svg]:block [&>svg]:size-[18px]',
              it.mine ? 'bg-mint' : 'bg-pink']} aria-hidden="true">{it.mine ? 'Tend it' : 'Visit'}{@html ICON.right}</em>
          </button>
        {/if}
      </div>
    {/each}
  </div>
  {#if copied.includes(':')}<p class="paper mx-auto mt-[26px] text-center text-base">Copy this link: {copied.slice(copied.indexOf(':') + 1)}</p>{/if}
  <p class="paper mx-auto mt-[26px] text-center text-base">Click a friend's flower to visit it and send love. Every bit of love helps it grow 10% faster that day (up to 50%).</p>
</section>
