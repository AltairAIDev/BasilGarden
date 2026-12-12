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
  import ShareCard from './ShareCard.svelte';
  import { GROW, STAGE as STAGE_BOX, POT, POT_ART, HEART, SUB } from '../lib/ui.js';

  // the growth path: six stages on a vine, the one it's on ringed by its progress (--p)
  const NODE_NOW = 'animate-node-pulse border-[rgba(90,60,10,.3)] text-on [transform:scale(1.14)] dark:text-ink bg-[radial-gradient(closest-side,#fdf6e4_76%,transparent_78%),conic-gradient(var(--color-sun)_calc(var(--p)*1turn),rgba(127,127,127,.28)_0)] dark:bg-[radial-gradient(closest-side,#1d3238_76%,transparent_78%),conic-gradient(var(--color-sun)_calc(var(--p)*1turn),rgba(127,127,127,.28)_0)]';
  const NODE_PAUSED = 'border-[rgba(90,60,10,.3)] text-on [transform:scale(1.14)] dark:text-ink bg-[radial-gradient(closest-side,#eef0ec_76%,transparent_78%),conic-gradient(#9fb0b4_calc(var(--p)*1turn),rgba(127,127,127,.28)_0)] dark:bg-[radial-gradient(closest-side,#25343a_76%,transparent_78%),conic-gradient(#7d9298_calc(var(--p)*1turn),rgba(127,127,127,.28)_0)]';
  const NODE_DONE = 'border-[rgba(50,80,30,.25)] bg-mint bg-sheen text-on group-hover/li:[transform:translateY(-3px)_rotate(-6deg)]';
  const NODE_LATER = 'border-line2 bg-paper-solid text-ink group-hover/li:[transform:translateY(-3px)_rotate(-6deg)]';
  const chipIco = 'svg-fill size-[22px] flex-none text-ink';
  const TRAIT = 'svg-fill relative grid size-[34px] animate-trait-in place-items-center rounded-full border-[1.5px] border-line2 p-1 shadow-lift-s transition-transform duration-150 hover:-translate-y-[3px] hover:-rotate-[8deg] max-md:size-7 max-md:p-[3px]';

  // Someone else's flower, seen up close: look, but only they can tend it. You can send love.
  let { p, pos, total, prev, next, home } = $props();

  let potEl = $state();
  let wobble = $state(false);
  let hearts = $state([]);
  let hid = 0;
  let sharing = $state(false);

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

<div class={GROW}>
  <div>
    <div class={STAGE_BOX} style="--petal:{k.petal}">
      <button bind:this={potEl} class={POT} type="button" aria-label="Poke {p.name}" onclick={poke}>
        <span class={[POT_ART, wobble ? 'animate-wobble' : 'group-hover:animate-sway']}>{@html picture}</span>
      </button>
      {#if live}<FlowerFx type={S.event?.type || ''} />{/if}
      {#each hearts as h (h.id)}<i class={HEART} style="left:{h.x}%;--d:{h.d}s;--r:{h.r}deg">{@html ICON.heartFull}</i>{/each}
      <PlotNav {pos} {total} {prev} {next} />
    </div>
    <Dialog text={line} />
  </div>

  <div class="card-paper p-[clamp(16px,2vw,26px)] xl:max-h-[calc(100dvh-110px)] xl:overflow-auto">
    <div class="flex items-center gap-3">
      <h1 class="text-[clamp(32px,3vw,40px)]">{p.name}</h1>
      {#if p.up.mut.length}
        <!-- weather traits: a little collection next to the flower's name -->
        <ul class="ml-auto flex gap-1.5 max-md:gap-1" aria-label="Weather traits">
          {#if prismatic(p)}<li class="{TRAIT} bg-[conic-gradient(from_0deg,#efb0a8,#f2d07a,#b8d6a2,#a9cfdc,#c3b2e0,#efb0a8)] text-on" title="Prismatic: all six garden weather traits">{@html ICON.prismatic}<span class="sr-only">Prismatic</span></li>{/if}
          {#each p.up.mut.filter(id => !prismatic(p) || !PRISM_IDS.includes(id)) as id (id)}<li class="{TRAIT} bg-paper-solid bg-sheen text-ink" title="{TRAITS[id].name}: {TRAITS[id].looks}">{@html ICON[id] || ICON.sparkle}<span class="sr-only">{TRAITS[id].name}</span></li>{/each}
        </ul>
      {/if}
    </div>
    <p class="mb-2.5 text-soft">
      {#if live}<span class="here-dot" title="{p.keeper} is here now"></span>{/if}{k.label} · means <em class="bg-[linear-gradient(transparent_58%,color-mix(in_srgb,var(--color-sun)_55%,transparent)_58%)] text-ink not-italic">{k.mean}</em> · kept by <b class="text-ink">{p.keeper}</b>{live ? ' (here now)' : ''}
    </p>

    <section class="mb-2" aria-label="Growth: {STAGE[s]}">
      <!-- the vine: a faint track, and the grown part in green over it (--done) -->
      <div class="relative before:absolute before:inset-x-[calc(100%/12)] before:top-[18px] before:h-1.5 before:rounded-md before:bg-soft/22
        after:absolute after:top-[18px] after:left-[calc(100%/12)] after:h-1.5 after:w-[calc((100%-100%/6)*var(--done))] after:rounded-md after:bg-[linear-gradient(#a9cf86,#6f9f52)] after:shadow-[0_0_8px_rgba(160,210,120,.5)] after:transition-[width] after:duration-600"
        style="--done:{Math.min(1, (s + (s < 5 ? pct : 1)) / 5)}">
        <ol class="relative z-1 grid grid-cols-6">
          {#each STAGE as name, i (name)}
            <li class="group/li grid content-start justify-items-center gap-1 text-center">
              <span class={['svg-fill grid size-[42px] place-items-center rounded-full border-[1.5px] p-2 shadow-lift-s transition-transform duration-200 max-md:p-1.5',
                i === s ? (dry ? NODE_PAUSED : NODE_NOW) : i < s ? NODE_DONE : NODE_LATER]} style="--p:{i === s ? pct : i < s ? 1 : 0}">{@html stageIcon(i, k.petal)}</span>
              <small class={['text-[13px] leading-[1.1] max-md:text-xs', i === s ? 'font-bold text-ink' : 'text-soft']}>{name}</small>
            </li>
          {/each}
        </ol>
      </div>
      <p class="{SUB} mt-1.5! flex flex-wrap items-baseline gap-x-1 gap-y-0.5">
        <span class="mr-1 inline-block rounded-full border border-[rgba(90,60,10,.25)] bg-sun bg-sheen px-[9px] font-hand text-[18px] leading-[1.3] font-bold text-on">{prog.pct < 1 ? `${Math.floor(pct * 100)}%` : 'done'}</span>
        {dry ? 'Growth is paused until it gets water.' : prog.next}
      </p>
    </section>

    <!-- the water tank, with a wave and bubbles -->
    <section class="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2.5" aria-label="Water: {left > 0 ? `${Math.ceil(left / HOUR)} hours left` : 'thirsty'}">
      <span class="svg-fill size-9 text-ink">{@html ICON.drop}</span>
      <div class="relative h-[26px] overflow-hidden rounded-[14px] border-[1.5px] border-line2 bg-paper-solid/70 shadow-[inset_0_2px_5px_rgba(30,20,5,.18)]">
        <i class={['absolute inset-y-0 left-0 overflow-hidden transition-[width] duration-600', tank < 0.25 ? 'bg-[linear-gradient(#f8d9b0,#e2945a)]' : 'bg-[linear-gradient(#bfe2f2,#6fa9cf)]']} style="width:{tank * 100}%">
          <b class="absolute inset-x-0 top-1 h-[3px] animate-flow rounded-sm bg-[repeating-linear-gradient(90deg,rgba(255,255,255,.75)_0_12px,transparent_12px_26px)]"></b>
          {#each [[12, 0], [38, 0.7], [64, 1.3], [86, 1.9]] as [x, d] (x)}<em class="absolute -bottom-2 size-1.5 animate-bubble rounded-full border-[1.5px] border-white/80" style="left:{x}%;animation-delay:{d}s"></em>{/each}
        </i>
      </div>
      <span class="font-hand text-[24px] leading-[normal] font-bold whitespace-nowrap">{left > 0 ? `${Math.ceil(left / HOUR)} h` : 'dry'}</span>
    </section>

    <ul class="mt-2.5 flex flex-wrap justify-between gap-x-3 gap-y-1 border-y-[1.5px] border-dashed border-line py-1.5 [&>li]:flex [&>li]:items-center [&>li]:gap-[5px] [&>li]:whitespace-nowrap [&_b]:font-hand [&_b]:text-[21px] [&_b]:leading-none [&_b]:font-bold [&_small]:text-sm [&_small]:text-soft">
      <li title="Days in a row {p.keeper} has watered"><span class={[chipIco, streak > 1 && 'origin-[50%_90%] animate-flicker']}>{@html ICON.flame}</span><b>{streak}</b><small>day streak</small></li>
      <li title="Love from friends today"><span class={chipIco}>{@html ICON.heartFull}</span><b>{L}</b><small>love today</small></li>
      <li title="Age"><span class={chipIco}>{@html ICON.cake}</span><b>{age}</b><small>day{age === 1 ? '' : 's'} old</small></li>
      {#if p.up.herb.length}<li title="Flowers {p.keeper} has grown to full bloom and pressed into their herbarium"><span class={chipIco}>{@html ICON.book}</span><b>{p.up.herb.length}</b><small>pressed</small></li>{/if}
    </ul>

    <div class="mt-3.5 flex flex-wrap items-center gap-2.5">
      <button class={['group inline-flex min-h-[46px] items-center gap-1.5 rounded-full border border-[rgba(90,40,30,.25)] py-1 pr-[18px] pl-2.5 font-hand text-[22px] leading-[normal] font-bold text-on transition-transform duration-150 focus-dash',
        sent ? 'cursor-default bg-chalk' : 'bg-pink bg-sheen shadow-[0_2px_0_rgba(90,40,30,.2),0_8px_16px_-10px_rgba(30,10,5,.7)] hover:-translate-y-0.5 hover:-rotate-2 active:translate-y-px active:shadow-[0_1px_0_rgba(90,40,30,.2)]']}
        type="button" disabled={sent} onclick={love} aria-label={sent ? `Love sent to ${p.name} today` : `Send love to ${p.name}`}>
        <span class={['svg-fill inline-block size-7 flex-none', !sent && 'group-hover:animate-beat']}>{@html sent ? ICON.heartFull : ICON.heart}</span>{sent ? 'Love sent today' : `Send love to ${p.name}`}
      </button>
      <button class="btn btn-quiet" type="button" onclick={() => { sharing = true; sfx.click(); }} aria-label="Share a card of {p.name}"><span class="svg-fill mr-1 inline-block size-[26px] align-[-6px]">{@html ICON.share}</span>Share</button>
      {#if S.me}<button class="btn btn-quiet" type="button" onclick={home}>Back to {S.me.name}</button>{/if}
      <a class="btn btn-quiet" href="#/garden">Back to the garden</a>
    </div>
    <p class="mt-2 text-sm text-soft">Love once a day helps a flower grow 10% faster that day.</p>
  </div>
</div>
{#if sharing}<ShareCard {p} onclose={() => { sharing = false; }} />{/if}
