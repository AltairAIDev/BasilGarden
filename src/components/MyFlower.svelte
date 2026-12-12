<script>
  import { untrack } from 'svelte';
  import { Tween, prefersReducedMotion } from 'svelte/motion';
  import { S, lovesFor, tap, water, buy, rename, press } from '../lib/store.svelte.js';
  import { joyAt, joyMax, joyFullIn, joyEvery, seedsFor, duration as hoursText } from '../lib/game.js';
  import Herbarium from './Herbarium.svelte';
  import { KINDS, STAGE, UPS, HOUR, cost, growthAt, stageOf, extrasOf, hydrated, hydOf, rateOf, progress, today, yesterday, TRAITS, TRAIT_IDS, PRISM_IDS, traitWhat, traitHow, prismatic, petalsPerTap, chancesFor } from '../lib/game.js';
  import { art } from '../lib/art.js';
  import { ICON, stageIcon } from '../lib/icons.js';
  import WateringCan from './WateringCan.svelte';
  import { sfx } from '../lib/sound.svelte.js';
  import Dialog from './Dialog.svelte';
  import FlowerFx from './FlowerFx.svelte';
  import FriendFlower from './FriendFlower.svelte';
  import PlotNav from './PlotNav.svelte';
  import ShareCard from './ShareCard.svelte';
  import { EVENTS, RAIN_BOOST } from '../lib/events.js';
  import { GROW, STAGE as STAGE_BOX, POT, POT_ART, FLOAT, BIT, SUB, BTN_ICO } from '../lib/ui.js';

  let potEl = $state();
  let can = $state();
  let hop = $state(false);
  let floats = $state([]);
  let bits = $state([]);
  let combo = $state(0);
  let bought = $state('');
  let editing = $state(false);
  let newName = $state('');
  let sharing = $state(false);
  let fid = 0, comboTimer = 0;

  // Arrows step through everyone's flowers, in the same order as the garden field (oldest first).
  // A flower picked in the garden field opens straight away.
  let viewId = $state(untrack(() => { const v = S.visit; S.visit = null; return v; }));
  const order = $derived([...Object.values(S.plots).filter(p => !p.gone), ...(S.me ? [S.me] : [])].sort((a, b) => a.born - b.born).map(p => p.id));
  const curId = $derived(viewId && S.plots[viewId] && !S.plots[viewId].gone ? viewId : S.uid);
  const friend = $derived(curId === S.uid ? null : S.plots[curId]);
  const pos = $derived(Math.max(0, order.indexOf(curId)) + 1);
  function step(d) {
    if (order.length < 2) return;
    const i = (order.indexOf(curId) + d + order.length) % order.length;
    viewId = order[i] === S.uid ? null : order[i];
  }
  const prev = () => step(-1), next = () => step(1), home = () => { viewId = null; };
  function onKey(e) {
    if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.target.closest?.('input,textarea,select,[contenteditable]')) return;
    if (e.key === 'ArrowLeft') { e.preventDefault(); prev(); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); next(); }
  }

  const L = $derived(lovesFor(S.uid));
  const g = $derived(growthAt(S.me, S.now, L));
  const s = $derived(stageOf(g));
  const dry = $derived(!hydrated(S.me, S.now));
  const k = $derived(KINDS[S.me.kind]);
  const rate = $derived(rateOf(S.me, L));
  const ev = $derived(S.event?.type || '');
  const raining = $derived(ev === 'rain');
  // Growth per hour right now: rain adds 3x on top, even when the flower is thirsty.
  const speed = $derived((dry ? 0 : rate) + (raining ? rate * RAIN_BOOST : 0));
  const prog = $derived(progress(g, speed || rate));
  const pct = $derived(Math.max(0, Math.min(1, prog.pct)));
  const left = $derived(S.me.w + hydOf(S.me) - S.now);
  const tank = $derived(Math.max(0, Math.min(1, left / hydOf(S.me))));
  const age = $derived(Math.max(0, Math.floor((S.now - S.me.born) / (24 * HOUR))));
  const streak = $derived(S.me.day === today() || S.me.day === yesterday() ? S.me.streak : 0);
  const watered = $derived(S.me.day === today());
  // Redraw the flower only when what it looks like changes, not every second.
  const look = $derived(`${S.me.kind}|${s}|${extrasOf(g)}|${dry}|${S.me.up.mut.join(',')}`);
  const prism = $derived(prismatic(S.me));
  // The title row has room for the weather traits, plus any fusion or rare trait already caught.
  // The six Prismatic traits always have a spot; anything else shows once it's caught.
  const shownTraits = $derived(TRAIT_IDS.filter(id => PRISM_IDS.includes(id) || S.me.up.mut.includes(id)));
  const catchable = $derived(new Set(ev ? chancesFor(S.me, ev, s) : []));
  // Wind doubles a tap; the northern lights add a petal for each mutation (snowballs vary, so they're left out).
  const perTap = $derived(petalsPerTap(S.me) * (ev === 'wind' ? 2 : 1) + (ev === 'aurora' ? S.me.up.mut.length : 0));
  const picture = $derived.by(() => { look; return untrack(() => art(S.me, Date.now(), L)); });
  // The petal counter rolls up and down instead of jumping.
  const petals = new Tween(untrack(() => S.me.petals), { duration: 450 });
  $effect(() => { petals.set(S.me.petals, { duration: prefersReducedMotion.current ? 0 : 450 }); });

  function pop(text, cls = '') {
    const id = ++fid;
    floats = [...floats, { id, text, cls, x: 30 + Math.random() * 40 }];
    setTimeout(() => { floats = floats.filter(f => f.id !== id); }, 900);
  }
  // A little burst of petals in this flower's colour.
  function burst(n, x = 50, y = 46) {
    if (prefersReducedMotion.current) return;
    const fresh = Array.from({ length: n }, () => {
      const a = Math.random() * Math.PI * 2, d = 50 + Math.random() * 70;
      return { id: ++fid, x, y, dx: Math.cos(a) * d, dy: Math.sin(a) * d - 40, r: Math.random() * 540 - 270 };
    });
    bits = [...bits, ...fresh].slice(-40);
    setTimeout(() => { const gone = new Set(fresh.map(b => b.id)); bits = bits.filter(b => !gone.has(b.id)); }, 950);
  }
  function onTap() {
    const tired = joy < 1;
    const gain = tap();
    if (!gain) return;
    pop(`+${gain}`, tired ? 'dim' : '');
    burst(tired ? 1 : 4);
    combo += 1;
    sfx.tap(combo, tired);
    clearTimeout(comboTimer);
    comboTimer = setTimeout(() => { combo = 0; }, 900);
    hop = false;
    requestAnimationFrame(() => { hop = true; });
  }
  // Bonuses from events (butterfly petals, stardust) float up over the pot.
  let seenGift = untrack(() => S.gift?.id || 0);
  $effect(() => {
    const gf = S.gift;
    if (gf && gf.id > seenGift) untrack(() => { seenGift = gf.id; sfx.gift(); pop(gf.text, 'gold'); burst(6, 50, 30); });
  });
  function onPoured() {
    const gain = water();
    if (gain) { sfx.watered(); pop(`+${gain} petals`, 'blue'); burst(10, 66, 70); }
  }
  // The panel button: bring the pot into view (on phones it's above), then pour.
  function waterNow() {
    const st = potEl?.closest('.stage');
    const r = st?.getBoundingClientRect();
    if (r && (r.top < 0 || r.bottom > innerHeight)) {
      st.scrollIntoView({ behavior: prefersReducedMotion.current ? 'auto' : 'smooth', block: 'center' });
      setTimeout(() => can?.pour(), 450);
    } else can?.pour();
  }
  function onShort(f) {
    S.say = f > 0.05 ? `Almost. Keep holding the can until ${S.me.name} has had a full drink.` : 'Press and hold the watering can to pour.';
  }
  function onEmpty() {
    sfx.nope();
    S.say = `The can is empty for today. ${S.me.name} has all the water it needs until tomorrow.`;
  }
  function onBuy(u) {
    const before = S.me.up[u.k];
    buy(u.k);
    if (S.me.up[u.k] > before) {
      bought = u.k;
      sfx.buy();
      setTimeout(() => { if (bought === u.k) bought = ''; }, 700);
    }
  }
  // Happy taps: full-value taps left before the flower is content.
  const joy = $derived(joyAt(S.me, S.now));
  const jmax = $derived(joyMax(S.me));
  const fullIn = $derived(joyFullIn(S.me, S.now));
  // Pressing, once in full bloom.
  let pressing = $state(false);
  const seeds = $derived(s >= 5 ? seedsFor(S.me, g) : null);
  const heirSlots = $derived(S.me.up.perk.heir);
  // The side card: today at a glance, with the shop and herbarium a tab away.
  const TABS = ['today', 'shop', 'herb'];
  const TAB_NAME = { today: 'Today', shop: 'Shop', herb: 'Herbarium' };
  let tab = $state('today');
  let bodyEl = $state();
  let traitsOpen = $state(false);
  const caught = $derived(shownTraits.filter(id => S.me.up.mut.includes(id)));
  const traitLive = $derived(shownTraits.some(id => !S.me.up.mut.includes(id) && TRAITS[id].from && ev === TRAITS[id].from));
  const canBuy = $derived(UPS.some(u => S.me.up[u.k] < u.max && S.me.petals >= cost(u, S.me.up[u.k])));
  // The side card's growth ring fills round the stage icon: green while growing, grey while resting, a rainbow at
  // full bloom (--p is how far along it is).
  const RING_FILL = {
    grow: 'animate-ring-breathe bg-[radial-gradient(closest-side,var(--color-ring-in)_84%,transparent_85.5%),conic-gradient(from_-90deg,#cfe3a8,#9cc77c_calc(var(--p)*1turn),color-mix(in_srgb,var(--color-soft)_18%,transparent)_0)]',
    rest: 'saturate-[.6] bg-[radial-gradient(closest-side,var(--color-ring-in)_84%,transparent_85.5%),conic-gradient(from_-90deg,#b9c4c6_calc(var(--p)*1turn),color-mix(in_srgb,var(--color-soft)_18%,transparent)_0)]',
    done: 'animate-ring-breathe bg-[radial-gradient(closest-side,var(--color-ring-in)_84%,transparent_85.5%),conic-gradient(from_-90deg,#f6d27a,#e9a49c,#c3b2e0,#a9cfdc,#f6d27a)]'
  };
  const statIco = 'svg-fill mr-[5px] inline-block size-[18px] flex-none align-[-3px]';
  const note = 'mt-2 text-[15px] text-soft';

  function doPress() { pressing = false; tab = 'today'; sfx.press(); press(); window.scrollTo(0, 0); }

  function saveName(e) {
    e.preventDefault();
    const n = newName.trim();
    if (n) { rename(n); editing = false; }
  }

  // The backdrop ends at the pot's foot (.95 of the way down its 260-tall picture), so the pot stands on the painted
  // lawn in front of the fence, and the plain lawn below takes up less of the page.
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

<svelte:window onkeydown={onKey} />

{#if friend}
  {#key friend.id}<FriendFlower p={friend} {pos} total={order.length} {prev} {next} {home} />{/key}
{:else}
<div class={GROW}>
  <div>
    <div class={STAGE_BOX} style="--petal:{k.petal}">
      <button bind:this={potEl} class={POT} type="button" aria-label="Tend {S.me.name}: each tap earns petals" onclick={onTap}>
        <span class={[POT_ART, 'group-hover:animate-sway', hop && '[&>svg]:animate-hop']}>{@html picture}</span>
      </button>
      {#each bits as b (b.id)}<i class={BIT} style="left:{b.x}%;top:{b.y}%;--dx:{b.dx}px;--dy:{b.dy}px;--r:{b.r}deg"></i>{/each}
      {#each floats as f (f.id)}<span class={FLOAT[f.cls] || FLOAT['']} style="left:{f.x}%">{f.text}</span>{/each}
      {#if combo > 2}<span class="pointer-events-none absolute top-[6%] right-[2%] z-5 [transform:rotate(8deg)] animate-combo-in rounded-full border border-[rgba(90,60,10,.3)] bg-sun bg-sheen px-3 font-hand text-[30px] leading-[1.2] font-bold text-on shadow-[var(--shadow-lift-s),0_0_18px_rgba(242,196,92,.6)]" aria-hidden="true">×{combo}</span>{/if}
      <FlowerFx type={ev} />
      {#if S.me.taps < 8}
        <!-- a speech bubble with a little tail pointing at the pot -->
        <span class="pointer-events-none absolute top-[16%] left-0 z-3 animate-bob rounded-hand border-[1.5px] border-line bg-paper-solid px-3 font-hand text-[22px] leading-[normal] font-bold text-ink shadow-lift-s
          after:absolute after:-right-2 after:bottom-1.5 after:size-3 after:[transform:rotate(45deg)_skew(10deg,10deg)] after:border-[1.5px] after:border-b-0 after:border-l-0 after:border-line after:bg-paper-solid" aria-hidden="true">tap me!</span>
      {/if}
      <WateringCan bind:this={can} {watered} now={S.now} onpoured={onPoured} onshort={onShort} onempty={onEmpty} />
      <PlotNav {pos} total={order.length} {prev} {next} />
    </div>
    <Dialog text={S.say} />
  </div>

  <!-- the calm side card: one focal point (the growth ring), lots of air, the rest a tab away. On wide screens it keeps
       one height on every tab: the head and tabs stay put, only the tab's body scrolls. -->
  <div class="rounded-[30px] border border-glass-line bg-calm px-7 pt-[26px] pb-6 shadow-[var(--shadow-glass),0_30px_60px_-30px_rgba(10,16,10,.55)] backdrop-blur-[20px] backdrop-saturate-[1.25] [scrollbar-color:color-mix(in_srgb,var(--color-soft)_40%,transparent)_transparent] [scrollbar-width:thin]
    lite:backdrop-filter-none max-md:rounded-[26px] max-md:px-[18px] max-md:pt-[22px] max-md:pb-5 xl:flex xl:h-[min(640px,calc(100dvh-120px))] xl:flex-col xl:overflow-hidden xl:pb-0">
    <header class="mb-[18px] xl:flex-none">
      <p class="text-[15px] tracking-[.2px] text-soft">{k.label} · means <em class="text-ink not-italic">{k.mean}</em> · {age} day{age === 1 ? '' : 's'} old</p>
      <div class="group/title mt-0.5 flex items-center gap-1.5">
        {#if editing}
          <form class="flex flex-1 flex-wrap items-center gap-2" onsubmit={saveName}>
            <label class="sr-only" for="rName">Flower's name</label>
            <input class="w-auto flex-[1_1_160px] px-3 py-1 font-hand text-[26px] leading-[normal] font-bold" id="rName" bind:value={newName} maxlength="20" required>
            <button class="btn btn-small" type="submit">Save</button>
            <button class="btn btn-small btn-quiet" type="button" onclick={() => { editing = false; }}>Cancel</button>
          </form>
        {:else}
          <h1 class="text-[clamp(36px,3.4vw,46px)] leading-[1.05] tracking-[.5px]">{S.me.name}</h1>
          <button class="svg-fill size-8 flex-none rounded-full p-1.5 text-soft opacity-45 transition-[opacity,background-color] duration-300 group-hover/title:opacity-100 hover:bg-quiet focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink focus-visible:outline-dashed"
            type="button" title="Rename {S.me.name}" aria-label="Rename {S.me.name}" onclick={() => { newName = S.me.name; editing = true; }}>{@html ICON.pencil}</button>
          <button class="svg-fill size-9 flex-none rounded-full p-1.5 text-soft transition-[background-color,translate] duration-300 hover:-translate-y-0.5 hover:bg-quiet focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink focus-visible:outline-dashed"
            type="button" title="Share {S.me.name}" aria-label="Share a card of {S.me.name}" onclick={() => { sharing = true; sfx.click(); }}>{@html ICON.share}</button>
        {/if}
        <button class={['ml-auto inline-flex h-[34px] flex-none items-center gap-0.5 rounded-full pr-3 pl-2 text-[15px] transition-colors duration-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink focus-visible:outline-dashed [&_i]:block [&_i]:size-[22px] [&_svg]:block [&_svg]:size-[22px]',
          prism ? 'bg-[conic-gradient(from_0deg,#efb0a8,#f2d07a,#b8d6a2,#a9cfdc,#c3b2e0,#efb0a8)] text-on' : traitLive ? 'bg-sun/60 text-on' : 'bg-quiet text-soft hover:bg-ink/9 hover:text-ink',
          traitLive && 'animate-soft-glow']} type="button" aria-expanded={traitsOpen} onclick={() => { traitsOpen = !traitsOpen; }}
          title="Weather traits" aria-label="Weather traits: {S.me.up.mut.length} caught">
          {#if prism}{@html ICON.prismatic}{:else if caught.length}{#each caught.slice(0, 3) as id (id)}<i>{@html ICON[id] || ICON.sparkle}</i>{/each}{:else}<i>{@html ICON.sparkle}</i>{/if}
          <span class="ml-1">{S.me.up.mut.length}/{shownTraits.length}</span>
        </button>
      </div>
      {#if traitsOpen}
        <ul class="mt-3 grid animate-pop-in gap-1 rounded-[18px] bg-quiet p-2.5 xl:max-h-[180px] xl:overflow-y-auto">
          {#each shownTraits as id (id)}
            {@const t = TRAITS[id]}
            {@const got = S.me.up.mut.includes(id)}
            {@const live = !got && t.from && ev === t.from}
            <li class={['grid grid-cols-[30px_minmax(0,1fr)] items-center gap-2.5 px-1.5 py-1', !got && !live && 'opacity-75']}>
              <span class={['grid size-[30px] place-items-center rounded-full font-hand text-base font-bold [&_svg]:block [&_svg]:size-[22px]',
                got ? 'bg-ring-in text-soft' : live ? 'bg-sun/55 text-on' : 'border border-dashed border-line2 text-soft']}>{#if got}{@html ICON[id] || ICON.sparkle}{:else}?{/if}</span>
              <span><b class="block font-hand text-[18px] leading-[1.1] font-bold">{t.name}</b><small class="block text-sm leading-[1.2] text-soft">{got ? traitWhat(id) : traitHow(id, EVENTS)}</small></span>
            </li>
          {/each}
        </ul>
      {/if}
    </header>

    <!-- tabs inside the card: a soft pill slides under the one you're on -->
    <div class="relative mb-[22px] grid grid-cols-3 rounded-full bg-quiet p-1 xl:flex-none" role="tablist" aria-label="{S.me.name}" style="--i:{TABS.indexOf(tab)}">
      <span class="absolute inset-y-1 left-1 w-[calc((100%-8px)/3)] translate-x-[calc(var(--i)*100%)] rounded-full bg-ring-in shadow-[0_2px_8px_-3px_rgba(20,15,5,.3)] transition-[translate] duration-500 ease-calm" aria-hidden="true"></span>
      {#each TABS as t (t)}
        <button class={['relative z-1 rounded-full px-1.5 py-[9px] text-base leading-none transition-colors duration-[.4s] ease-calm focus-visible:outline-2 focus-visible:-outline-offset-3 focus-visible:outline-ink focus-visible:outline-dashed',
          tab === t ? 'text-ink' : 'text-soft hover:text-ink']} type="button" role="tab" aria-selected={tab === t} onclick={() => { tab = t; sfx.click(); bodyEl?.scrollTo(0, 0); }}>
          {TAB_NAME[t]}{#if t === 'shop' && canBuy}<i class="pulse-ring relative ml-[5px] inline-block size-[7px] rounded-full bg-coral align-[3px] [--pulse:2.4s]" aria-label="(something to buy)"></i>{/if}
        </button>
      {/each}
    </div>

    <div class="min-h-0 xl:-mx-3.5 xl:flex-1 xl:overflow-y-auto xl:overscroll-contain xl:px-3.5 xl:pt-0.5 xl:pb-[26px] xl:[mask-image:linear-gradient(to_bottom,#000_calc(100%-28px),transparent)] xl:[scrollbar-color:color-mix(in_srgb,var(--color-soft)_40%,transparent)_transparent] xl:[scrollbar-width:thin]" bind:this={bodyEl}>
    {#if tab === 'today'}
      <section class="mb-[22px] flex items-center gap-5" aria-label="Growth: {STAGE[s]}, {Math.floor(pct * 100)}% to the next stage">
        <div class={['relative grid size-[104px] flex-none place-items-center rounded-full shadow-[0_10px_24px_-14px_rgba(40,70,20,.6)] max-md:size-[88px]', RING_FILL[s >= 5 ? 'done' : dry && !raining ? 'rest' : 'grow']]} style="--p:{s >= 5 ? 1 : pct}">
          <span class="svg-fill block size-[58px] text-ink max-md:size-12">{@html stageIcon(s, k.petal)}</span>
        </div>
        <div>
          <p class="font-hand text-[30px] leading-[1.1] font-bold">{STAGE[s]}{#if s < 5}<small class="text-[22px] font-normal text-soft">&nbsp;· {Math.floor(pct * 100)}%</small>{/if}</p>
          <p class="mt-1 text-base leading-[1.35] text-soft">{dry && !raining ? 'Resting until you water.' : raining ? `${prog.next}. The rain is helping.` : prog.next}</p>
          <ol class="mt-3 flex gap-[7px]" aria-hidden="true">
            {#each STAGE as name, i (name)}<li class={['size-2 rounded-full transition-[background-color,scale] duration-600', i < s ? 'bg-[#9cc77c]' : i === s ? 'scale-135 bg-sun' : 'bg-soft/28']} title={name}></li>{/each}
          </ol>
        </div>
      </section>

      <!-- water: one slim line -->
      <section class="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3" aria-label="Water: {left > 0 ? `${Math.ceil(left / HOUR)} hours left` : 'thirsty'}">
        <span class="svg-fill inline-block size-6 flex-none align-[-5px]">{@html ICON.drop}</span>
        <div class="relative h-2 overflow-hidden rounded-lg bg-soft/18"><i class={['absolute inset-0 rounded-lg transition-transform duration-800 ease-calm', tank < 0.25 ? 'bg-[linear-gradient(90deg,#f8d9b0,#e2945a)]' : 'bg-[linear-gradient(90deg,#9fd0ea,#6fa9cf)]']} style="transform:translateX({(Math.min(1, Math.max(0, tank)) - 1) * 100}%)"></i></div>
        <span class="min-w-9 text-right font-hand text-[20px] leading-none font-bold">{left > 0 ? `${Math.ceil(left / HOUR)} h` : 'dry'}</span>
      </section>
      {#if watered}
        <p class={note}>Watered today. The can refills at midnight.</p>
      {:else}
        <button class="btn btn-big btn-sky mt-3.5 min-h-[46px] px-[18px] py-1.5 text-[24px]" type="button" onclick={waterNow}>
          <span class={BTN_ICO}>{@html ICON.drop}</span> Water {S.me.name}
        </button>
      {/if}

      <!-- a few numbers, no boxes -->
      <dl class="mt-6 grid grid-cols-4 gap-2 border-t border-line pt-[18px] max-md:grid-cols-2 max-md:gap-y-3.5 [&_dt]:flex [&_dt]:items-center [&_dt]:truncate [&_dt]:text-sm [&_dt]:text-soft [&_dd]:mt-0.5 [&_dd]:text-[26px] [&_dd]:leading-[1.1] [&_dd]:font-bold [&_dd]:whitespace-nowrap [&_dd_small]:text-base [&_dd_small]:font-normal [&_dd_small]:text-soft">
        <div title="Petals: spend them in the shop">
          <dt><span class={statIco}>{@html ICON.petal}</span>Petals</dt>
          <dd>{Math.floor(petals.current).toLocaleString()}</dd>
        </div>
        <div title="Happy taps: each tap uses one, and one comes back every {Math.round(joyEvery(S.me) / 6e3) / 10} minutes. When they run out, taps bring just 1 petal.">
          <dt><span class={statIco}>{@html ICON.joy}</span>Happy</dt>
          <dd class={[joy < 1 && 'text-soft']}>{Math.floor(joy)}<small>/{jmax}</small></dd>
        </div>
        <div title="Days in a row you've watered">
          <dt><span class={[statIco, streak > 1 && 'origin-[50%_90%] animate-flicker-slow']}>{@html ICON.flame}</span>Streak</dt>
          <dd>{streak}<small> day{streak === 1 ? '' : 's'}</small></dd>
        </div>
        <div title="Flowers grow with time while they're watered. Each friend's love today adds 10% speed (up to 50%).">
          <dt><span class={statIco}>{@html ICON.sun}</span>{ev ? EVENTS[ev].short : 'Speed'}</dt>
          <dd class={[!speed && 'text-soft']}>{speed ? `×${speed.toFixed(2).replace(/\.?0+$/, '')}` : 'rest'}{#if L}<small> ♥{L}</small>{/if}</dd>
        </div>
      </dl>
      {#if joy < 1}<p class={note}>{S.me.name} is content for now. Fully happy again in {hoursText(fullIn / HOUR)}.</p>{/if}

      {#if seeds}
        <section class="mt-5 rounded-[20px] bg-sun/14 px-3 py-2.5" aria-label="Press {S.me.name}">
          {#if !pressing}
            <button class="btn btn-sun flex w-full items-center justify-center gap-1.5" type="button" onclick={() => { pressing = true; }}>
              <span class="{BTN_ICO} mr-0!">{@html ICON.book}</span> Press {S.me.name} · <span class="svg-fill inline-block size-[22px] flex-none">{@html ICON.seed}</span>{seeds.total}
            </button>
            <p class="{SUB} text-[15px]!">{S.me.name} is in full bloom. Press it into your herbarium to keep it for good, earn seeds and plant something new.{extrasOf(g) < 4 ? ' Each extra blossom adds a seed, so waiting pays too.' : ''}</p>
          {:else}
            <p class="mb-1">Press {S.me.name}? It leaves the garden and goes into your herbarium for good. You get <b>{seeds.total} seeds</b>: {seeds.parts.map(([why, n]) => `${n} for ${why}`).join(', ')}.</p>
            <p class="{SUB} text-[15px]!">Petals and petal upgrades start over with your next flower. Seeds, seed perks and the herbarium stay.{heirSlots && S.me.up.mut.length ? ` Your Heirloom perk lets you keep ${heirSlots === 1 ? 'one trait' : `${heirSlots} traits`}.` : ''}</p>
            <span class="mt-2 flex flex-wrap gap-2.5">
              <button class="btn" type="button" onclick={doPress}>Press it</button>
              <button class="btn btn-quiet" type="button" onclick={() => { pressing = false; }}>Not yet</button>
            </span>
          {/if}
        </section>
      {/if}

    {:else if tab === 'shop'}
      <p class="mb-3.5 flex items-center gap-2 text-base text-soft"><span class="svg-fill inline-block size-6 flex-none">{@html ICON.petal}</span><b class="font-hand text-[30px] leading-none font-bold text-ink">{Math.floor(petals.current).toLocaleString()}</b> petals <small class="ml-auto text-sm">{joy < 1 ? '+1 per tap while content' : `+${perTap} per tap`}</small></p>
      <div class="grid gap-2">
        {#each UPS as u (u.k)}
          {@const lvl = S.me.up[u.k]}
          {@const full = lvl >= u.max}
          {@const c = cost(u, lvl)}
          {@const ready = !full && S.me.petals >= c}
          <button class={['relative grid w-full grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3.5 overflow-hidden rounded-[20px] bg-quiet px-3.5 py-3 text-left transition-[background-color,translate] duration-300 ease-calm focus-dash disabled:cursor-default',
            ready && 'hover:-translate-y-0.5 hover:bg-mint/18', bought === u.k && 'animate-bought']} type="button" disabled={!ready} onclick={() => onBuy(u)}
            title={full || ready ? '' : `${Math.ceil(c - S.me.petals)} more petals needed`}
            aria-label="{u.name}, level {lvl} of {u.max}. {u.what}. {full ? 'All levels bought' : `Costs ${c} petals`}">
            <span class={['svg-fill grid size-11 place-items-center rounded-[14px] bg-ring-in p-[9px]', !ready && !full && 'opacity-80 grayscale-[.5]']}>{@html ICON[u.icon]}</span>
            <span class="grid min-w-0 gap-px">
              <b class="font-hand text-[19px] leading-[1.1] font-bold">{u.name}</b>
              <small class="text-sm leading-[1.2] text-soft">{u.what}</small>
              <span class="mt-[5px] flex gap-1">{#each Array(u.max) as _, i}<i class={['h-1 w-3.5 rounded', i < lvl ? 'bg-sun' : 'bg-soft/25']}></i>{/each}</span>
            </span>
            <!-- the price fills with coral as you save up for it (--f) -->
            <span class={['inline-flex items-center gap-[3px] rounded-full px-3 py-2 font-hand text-[18px] leading-none font-bold',
              ready ? 'bg-mint bg-sheen text-on shadow-[0_4px_10px_-6px_rgba(50,90,30,.6)]' : full ? 'bg-sun/70 text-on' : 'bg-[linear-gradient(90deg,color-mix(in_srgb,var(--color-coral)_22%,var(--color-ring-in))_var(--f),var(--color-ring-in)_var(--f))] text-soft']}
              style="--f:{full ? 100 : Math.min(1, S.me.petals / c) * 100}%">{#if full}Done{:else}<span class="svg-fill inline-block size-4 flex-none">{@html ICON.petal}</span>{c}{/if}</span>
          </button>
        {/each}
      </div>

    {:else}
      {#if s < 5}<p class={note}>At full bloom you can press {S.me.name} for seeds.</p>{/if}
      <Herbarium p={S.me} calm />
    {/if}
    </div>
  </div>
</div>
{#if sharing}<ShareCard p={S.me} onclose={() => { sharing = false; }} />{/if}
{/if}
