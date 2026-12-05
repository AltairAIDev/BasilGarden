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
  import { EVENTS, RAIN_BOOST } from '../lib/events.js';

  let potEl = $state();
  let can = $state();
  let hop = $state(false);
  let floats = $state([]);
  let bits = $state([]);
  let combo = $state(0);
  let bought = $state('');
  let editing = $state(false);
  let newName = $state('');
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
<div class="grow">
  <div class="stage-col">
    <div class="stage" style="--petal:{k.petal}">
      <button bind:this={potEl} class="pot" class:hop class:thirsty={dry} type="button" aria-label="Tend {S.me.name}: each tap earns petals" onclick={onTap}>
        <span class="pot-art">{@html picture}</span>
      </button>
      {#each bits as b (b.id)}<i class="bit" style="left:{b.x}%;top:{b.y}%;--dx:{b.dx}px;--dy:{b.dy}px;--r:{b.r}deg"></i>{/each}
      {#each floats as f (f.id)}<span class="float {f.cls}" style="left:{f.x}%">{f.text}</span>{/each}
      {#if combo > 2}<span class="combo" aria-hidden="true">×{combo}</span>{/if}
      <FlowerFx type={ev} />
      {#if S.me.taps < 8}<span class="tap-hint" aria-hidden="true">tap me!</span>{/if}
      <WateringCan bind:this={can} {watered} now={S.now} onpoured={onPoured} onshort={onShort} onempty={onEmpty} />
      <PlotNav {pos} total={order.length} {prev} {next} />
    </div>
    <Dialog text={S.say} />
  </div>

  <div class="panel-col calm">
    <header class="cp-head">
      <p class="cp-kind">{k.label} · means <em>{k.mean}</em> · {age} day{age === 1 ? '' : 's'} old</p>
      <div class="cp-title">
        {#if editing}
          <form class="cp-rename" onsubmit={saveName}>
            <label class="sr" for="rName">Flower's name</label>
            <input id="rName" bind:value={newName} maxlength="20" required>
            <button class="btn small" type="submit">Save</button>
            <button class="btn small quiet" type="button" onclick={() => { editing = false; }}>Cancel</button>
          </form>
        {:else}
          <h1>{S.me.name}</h1>
          <button class="cp-pencil" type="button" title="Rename {S.me.name}" aria-label="Rename {S.me.name}" onclick={() => { newName = S.me.name; editing = true; }}>{@html ICON.pencil}</button>
        {/if}
        <button class="cp-traits" class:live={traitLive} class:prism type="button" aria-expanded={traitsOpen} onclick={() => { traitsOpen = !traitsOpen; }}
          title="Weather traits" aria-label="Weather traits: {S.me.up.mut.length} caught">
          {#if prism}{@html ICON.prismatic}{:else if caught.length}{#each caught.slice(0, 3) as id (id)}<i>{@html ICON[id] || ICON.sparkle}</i>{/each}{:else}<i>{@html ICON.sparkle}</i>{/if}
          <span>{S.me.up.mut.length}/{shownTraits.length}</span>
        </button>
      </div>
      {#if traitsOpen}
        <ul class="cp-traitlist">
          {#each shownTraits as id (id)}
            {@const t = TRAITS[id]}
            {@const got = S.me.up.mut.includes(id)}
            <li class:got class:live={!got && t.from && ev === t.from}>
              <span class="cp-trait-ico">{#if got}{@html ICON[id] || ICON.sparkle}{:else}?{/if}</span>
              <span><b>{t.name}</b><small>{got ? traitWhat(id) : traitHow(id, EVENTS)}</small></span>
            </li>
          {/each}
        </ul>
      {/if}
    </header>

    <div class="cp-tabs" role="tablist" aria-label="{S.me.name}" style="--i:{TABS.indexOf(tab)}">
      <span class="cp-tab-glow" aria-hidden="true"></span>
      {#each TABS as t (t)}
        <button type="button" role="tab" aria-selected={tab === t} class:on={tab === t} onclick={() => { tab = t; sfx.click(); bodyEl?.scrollTo(0, 0); }}>
          {TAB_NAME[t]}{#if t === 'shop' && canBuy}<i class="cp-dot" aria-label="(something to buy)"></i>{/if}
        </button>
      {/each}
    </div>

    <div class="cp-body" bind:this={bodyEl}>
    {#if tab === 'today'}
      <section class="cp-grow" aria-label="Growth: {STAGE[s]}, {Math.floor(pct * 100)}% to the next stage">
        <div class="cp-ring" class:paused={dry && !raining} class:done={s >= 5} style="--p:{s >= 5 ? 1 : pct}">
          <span class="cp-ring-ico">{@html stageIcon(s, k.petal)}</span>
        </div>
        <div class="cp-grow-text">
          <p class="cp-stage">{STAGE[s]}{#if s < 5}<small>&nbsp;· {Math.floor(pct * 100)}%</small>{/if}</p>
          <p class="cp-next">{dry && !raining ? 'Resting until you water.' : raining ? `${prog.next}. The rain is helping.` : prog.next}</p>
          <ol class="cp-dots" aria-hidden="true">
            {#each STAGE as name, i (name)}<li class:done={i < s} class:now={i === s} title={name}></li>{/each}
          </ol>
        </div>
      </section>

      <section class="cp-water" aria-label="Water: {left > 0 ? `${Math.ceil(left / HOUR)} hours left` : 'thirsty'}">
        <span class="cp-ico">{@html ICON.drop}</span>
        <div class="cp-bar" class:low={tank < 0.25}><i style="width:{tank * 100}%"></i></div>
        <span class="cp-val">{left > 0 ? `${Math.ceil(left / HOUR)} h` : 'dry'}</span>
      </section>
      {#if watered}
        <p class="cp-note">Watered today. The can refills at midnight.</p>
      {:else}
        <button class="btn big cp-water-btn" type="button" onclick={waterNow}>
          <span class="btn-ico">{@html ICON.drop}</span> Water {S.me.name}
        </button>
      {/if}

      <dl class="cp-stats">
        <div title="Petals: spend them in the shop">
          <dt><span class="cp-ico s">{@html ICON.petal}</span>Petals</dt>
          <dd>{Math.floor(petals.current).toLocaleString()}</dd>
        </div>
        <div title="Happy taps: each tap uses one, and one comes back every {Math.round(joyEvery(S.me) / 6e3) / 10} minutes. When they run out, taps bring just 1 petal.">
          <dt><span class="cp-ico s">{@html ICON.joy}</span>Happy</dt>
          <dd class:dim={joy < 1}>{Math.floor(joy)}<small>/{jmax}</small></dd>
        </div>
        <div class:hot={streak > 1} title="Days in a row you've watered">
          <dt><span class="cp-ico s">{@html ICON.flame}</span>Streak</dt>
          <dd>{streak}<small> day{streak === 1 ? '' : 's'}</small></dd>
        </div>
        <div title="Flowers grow with time while they're watered. Each friend's love today adds 10% speed (up to 50%).">
          <dt><span class="cp-ico s">{@html ICON.sun}</span>{ev ? EVENTS[ev].short : 'Speed'}</dt>
          <dd class:dim={!speed}>{speed ? `×${speed.toFixed(2).replace(/\.?0+$/, '')}` : 'rest'}{#if L}<small> ♥{L}</small>{/if}</dd>
        </div>
      </dl>
      {#if joy < 1}<p class="cp-note">{S.me.name} is content for now. Fully happy again in {hoursText(fullIn / HOUR)}.</p>{/if}

      {#if seeds}
        <section class="press" aria-label="Press {S.me.name}">
          {#if !pressing}
            <button class="btn press-btn" type="button" onclick={() => { pressing = true; }}>
              <span class="btn-ico">{@html ICON.book}</span> Press {S.me.name} · <span class="mini-ico">{@html ICON.seed}</span>{seeds.total}
            </button>
            <p class="sub">{S.me.name} is in full bloom. Press it into your herbarium to keep it for good, earn seeds and plant something new.{extrasOf(g) < 4 ? ' Each extra blossom adds a seed, so waiting pays too.' : ''}</p>
          {:else}
            <p class="press-ask">Press {S.me.name}? It leaves the garden and goes into your herbarium for good. You get <b>{seeds.total} seeds</b>: {seeds.parts.map(([why, n]) => `${n} for ${why}`).join(', ')}.</p>
            <p class="sub">Petals and petal upgrades start over with your next flower. Seeds, seed perks and the herbarium stay.{heirSlots && S.me.up.mut.length ? ` Your Heirloom perk lets you keep ${heirSlots === 1 ? 'one trait' : `${heirSlots} traits`}.` : ''}</p>
            <span class="pair">
              <button class="btn" type="button" onclick={doPress}>Press it</button>
              <button class="btn quiet" type="button" onclick={() => { pressing = false; }}>Not yet</button>
            </span>
          {/if}
        </section>
      {/if}

    {:else if tab === 'shop'}
      <p class="cp-purse"><span class="cp-ico">{@html ICON.petal}</span><b>{Math.floor(petals.current).toLocaleString()}</b> petals <small>{joy < 1 ? '+1 per tap while content' : `+${perTap} per tap`}</small></p>
      <div class="cp-shop">
        {#each UPS as u (u.k)}
          {@const lvl = S.me.up[u.k]}
          {@const full = lvl >= u.max}
          {@const c = cost(u, lvl)}
          {@const ready = !full && S.me.petals >= c}
          <button class="cp-item" class:ready class:full class:bought={bought === u.k} type="button" disabled={!ready} onclick={() => onBuy(u)}
            title={full || ready ? '' : `${Math.ceil(c - S.me.petals)} more petals needed`}
            aria-label="{u.name}, level {lvl} of {u.max}. {u.what}. {full ? 'All levels bought' : `Costs ${c} petals`}">
            <span class="cp-item-ico">{@html ICON[u.icon]}</span>
            <span class="cp-item-body">
              <b>{u.name}</b>
              <small>{u.what}</small>
              <span class="cp-pips">{#each Array(u.max) as _, i}<i class:on={i < lvl}></i>{/each}</span>
            </span>
            <span class="cp-price" style="--f:{full ? 100 : Math.min(1, S.me.petals / c) * 100}%">{#if full}Done{:else}<span class="mini-ico">{@html ICON.petal}</span>{c}{/if}</span>
          </button>
        {/each}
      </div>

    {:else}
      {#if s < 5}<p class="cp-note">At full bloom you can press {S.me.name} for seeds.</p>{/if}
      <Herbarium p={S.me} />
    {/if}
    </div>
  </div>
</div>
{/if}
