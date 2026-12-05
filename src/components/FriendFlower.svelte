<script>
  import { prefersReducedMotion } from 'svelte/motion';
  import { S, lovesFor, sentLove, sendLove, here } from '../lib/store.svelte.js';
  import { sfx } from '../lib/sound.svelte.js';
  import { KINDS, STAGE, HOUR, growthAt, stageOf, hydrated, hydOf, rateOf, progress, today, yesterday, TRAITS, PRISM_IDS, prismatic } from '../lib/game.js';
  import { art } from '../lib/art.js';
  import { ICON, stageIcon } from '../lib/icons.js';
  import Dialog from './Dialog.svelte';
  import FlowerFx from './FlowerFx.svelte';
  import PlotNav from './PlotNav.svelte';

  // Someone else's flower, seen up close: look, but only they can tend it. You can send love.
  let { p, pos, total, prev, next, home } = $props();

  let potEl = $state();
  let wobble = $state(false);
  let hearts = $state([]);
  let hid = 0;

  const L = $derived(lovesFor(p.id));
  const g = $derived(growthAt(p, S.now, L));
  const s = $derived(stageOf(g));
  const dry = $derived(!hydrated(p, S.now));
  const k = $derived(KINDS[p.kind]);
  const rate = $derived(rateOf(p, L));
  const prog = $derived(progress(g, rate));
  const pct = $derived(Math.max(0, Math.min(1, prog.pct)));
  const left = $derived(p.w + hydOf(p) - S.now);
  const tank = $derived(Math.max(0, Math.min(1, left / hydOf(p))));
  const age = $derived(Math.max(0, Math.floor((S.now - p.born) / (24 * HOUR))));
  const streak = $derived(p.day === today() || p.day === yesterday() ? p.streak : 0);
  const sent = $derived(sentLove(p.id));
  const live = $derived(here(p.id, S.now));
  const look = $derived(`${p.id}|${p.kind}|${s}|${dry}|${L}|${p.up.mut.join(',')}|${Math.floor(S.slow / 20000)}`);
  const picture = $derived.by(() => { look; return art(p, Date.now(), L); });
  const line = $derived(
    sent ? `You sent love to ${p.name} today. It grows a little faster for it.`
    : dry ? `${p.name} looks thirsty. Only ${p.keeper} can water it, but love still helps.`
    : `You're visiting ${p.name}, ${p.keeper}'s ${k.label.toLowerCase()}.`
  );

  function poke() {
    sfx.tap(1, true);
    wobble = false;
    requestAnimationFrame(() => { wobble = true; });
  }
  function love() {
    if (sent) return;
    sendLove(p.id);
    sfx.love();
    if (prefersReducedMotion.current) return;
    const fresh = Array.from({ length: 6 }, (_, i) => ({ id: ++hid, x: 30 + Math.random() * 40, d: i * 0.06, r: Math.random() * 40 - 20 }));
    hearts = [...hearts, ...fresh];
    setTimeout(() => { const gone = new Set(fresh.map(h => h.id)); hearts = hearts.filter(h => !gone.has(h.id)); }, 1300);
  }

  // Same lawn line as on your own flower, so the pot stands on the grass.
  $effect(() => {
    if (!potEl) return;
    const world = potEl.closest('.world');
    const place = () => {
      const wr = world.getBoundingClientRect(), pr = potEl.getBoundingClientRect();
      const sc = Math.min(pr.width / 200, pr.height / 260);
      S.horizon = Math.max(240, Math.round(pr.top - wr.top + (pr.height - 260 * sc) / 2 + 0.95 * 260 * sc));
    };
    const ro = new ResizeObserver(place);
    ro.observe(world);
    ro.observe(potEl);
    place();
    return () => { ro.disconnect(); S.horizon = null; };
  });
</script>

<div class="grow visiting">
  <div class="stage-col">
    <div class="stage" style="--petal:{k.petal}">
      <button bind:this={potEl} class="pot" class:wobble class:thirsty={dry} type="button" aria-label="Poke {p.name}" onclick={poke}>
        <span class="pot-art">{@html picture}</span>
      </button>
      {#if live}<FlowerFx type={S.event?.type || ''} />{/if}
      {#each hearts as h (h.id)}<i class="heart-fly" style="left:{h.x}%;--d:{h.d}s;--r:{h.r}deg">{@html ICON.heartFull}</i>{/each}
      <PlotNav {pos} {total} {prev} {next} />
    </div>
    <Dialog text={line} />
  </div>

  <div class="panel-col card-paper">
    <div class="title-row">
      <h1>{p.name}</h1>
      {#if p.up.mut.length}
        <ul class="traits" aria-label="Weather traits">
          {#if prismatic(p)}<li class="trait got prism" title="Prismatic: all six garden weather traits">{@html ICON.prismatic}<span class="sr">Prismatic</span></li>{/if}
          {#each p.up.mut.filter(id => !prismatic(p) || !PRISM_IDS.includes(id)) as id (id)}<li class="trait got" title="{TRAITS[id].name}: {TRAITS[id].looks}">{@html ICON[id] || ICON.sparkle}<span class="sr">{TRAITS[id].name}</span></li>{/each}
        </ul>
      {/if}
    </div>
    <p class="kept">
      {#if live}<span class="here-dot" title="{p.keeper} is here now"></span>{/if}{k.label} · means <em>{k.mean}</em> · kept by <b>{p.keeper}</b>{live ? ' (here now)' : ''}
    </p>

    <section class="journey" aria-label="Growth: {STAGE[s]}">
      <div class="path" style="--done:{Math.min(1, (s + (s < 5 ? pct : 1)) / 5)}">
        <ol>
          {#each STAGE as name, i (name)}
            <li class:done={i < s} class:now={i === s} class:paused={i === s && dry}>
              <span class="node" style="--p:{i === s ? pct : i < s ? 1 : 0}">{@html stageIcon(i, k.petal)}</span>
              <small>{name}</small>
            </li>
          {/each}
        </ol>
      </div>
      <p class="sub next">
        <span class="chip">{prog.pct < 1 ? `${Math.floor(pct * 100)}%` : 'done'}</span>
        {dry ? 'Growth is paused until it gets water.' : prog.next}
      </p>
    </section>

    <section class="tank-row" aria-label="Water: {left > 0 ? `${Math.ceil(left / HOUR)} hours left` : 'thirsty'}">
      <span class="tank-ico">{@html ICON.drop}</span>
      <div class="tank" class:low={tank < 0.25}>
        <i style="width:{tank * 100}%"><b class="wave"></b><span class="bubbles"><em></em><em></em><em></em><em></em></span></i>
      </div>
      <span class="num">{left > 0 ? `${Math.ceil(left / HOUR)} h` : 'dry'}</span>
    </section>

    <ul class="chips">
      <li class:hot={streak > 1} title="Days in a row {p.keeper} has watered"><span class="chip-ico">{@html ICON.flame}</span><b>{streak}</b><small>day streak</small></li>
      <li title="Love from friends today"><span class="chip-ico">{@html ICON.heartFull}</span><b>{L}</b><small>love today</small></li>
      <li title="Age"><span class="chip-ico">{@html ICON.cake}</span><b>{age}</b><small>day{age === 1 ? '' : 's'} old</small></li>
      {#if p.up.herb.length}<li title="Flowers {p.keeper} has grown to full bloom and pressed into their herbarium"><span class="chip-ico">{@html ICON.book}</span><b>{p.up.herb.length}</b><small>pressed</small></li>{/if}
    </ul>

    <div class="visit-actions">
      <button class="love-btn big-love" class:sent type="button" disabled={sent} onclick={love}
        aria-label={sent ? `Love sent to ${p.name} today` : `Send love to ${p.name}`}>
        <span class="mini-ico">{@html sent ? ICON.heartFull : ICON.heart}</span>{sent ? 'Love sent today' : `Send love to ${p.name}`}
      </button>
      {#if S.me}<button class="btn quiet" type="button" onclick={home}>Back to {S.me.name}</button>{/if}
      <a class="btn quiet" href="#/garden">Back to the garden</a>
    </div>
    <p class="sub visit-note">Love once a day helps a flower grow 10% faster that day.</p>
  </div>
</div>
