<script>
  import { S, here } from '../lib/store.svelte.js';
  import { EVENTS, nextEvent, mins } from '../lib/events.js';
  import { TRAITS, RARE_IDS, traitFor, traitWhat } from '../lib/game.js';
  // What this event could leave on my flower for good.
  const traitLine = type => {
    const id = traitFor(type);
    if (!id || !S.me) return '';
    const t = TRAITS[id];
    return S.me.up.mut.includes(id)
      ? `${S.me.name} is already ${t.name}.`
      : `Be here and ${S.me.name} might turn ${t.name} for good (${traitWhat(id)}).`;
  };
  // A rare mutation that can only happen during this event, if my flower doesn't have it yet.
  const rareFor = type => RARE_IDS.find(id => TRAITS[id].during === type && S.me && !S.me.up.mut.includes(id)) || '';
  const rareLine = type => {
    const id = rareFor(type);
    return id ? `Every tap has a 1 in ${TRAITS[id].odds} chance of turning ${S.me.name} ${TRAITS[id].name}: ${TRAITS[id].looks} (${traitWhat(id)}).` : '';
  };
  import { ICON } from '../lib/icons.js';

  // The garden's "weather report": what's happening now (the same for everyone), or what's coming next.
  let open = $state(false);
  const ev = $derived(S.event);
  const next = $derived(ev ? null : nextEvent(S.now));
  const friendsHere = $derived(Object.keys(S.plots).filter(id => !S.plots[id].gone && here(id, S.now)).length);
</script>

<svelte:window onclick={e => { if (open && !e.target.closest?.('.ev-wrap')) open = false; }} onkeydown={e => { if (e.key === 'Escape') open = false; }} />

<div class="ev-wrap">
  <button class="tool ev-pill" class:on={ev} type="button" aria-expanded={open} onclick={() => { open = !open; }}
    aria-label={ev ? `${EVENTS[ev.type].name} in the garden, ${mins(ev.end - S.now)} left` : next ? `Next in the garden: ${EVENTS[next.type].name} in ${mins(next.start - S.now)}` : 'Garden forecast'}>
    {#if ev}
      <span class="ev-ico">{@html ICON[ev.type]}</span><b>{EVENTS[ev.type].name}</b><small>{mins(ev.end - S.now)} left</small>
    {:else if next}
      <span class="ev-ico dim">{@html ICON[next.type]}</span><small><span class="ev-name">{EVENTS[next.type].name}&nbsp;</span>in {mins(next.start - S.now)}</small>
    {:else}
      <small>Clear skies</small>
    {/if}
  </button>
  {#if open}
    <div class="ev-card card-paper" role="status">
      {#if ev}
        <p class="ev-title"><span class="ev-ico">{@html ICON[ev.type]}</span>{EVENTS[ev.type].name}</p>
        <p>{EVENTS[ev.type].blurb}</p>
        {#if traitLine(ev.type)}<p class="ev-trait">{@html ICON[traitFor(ev.type)]}{traitLine(ev.type)}</p>{/if}
        {#if rareLine(ev.type)}<p class="ev-trait">{@html ICON[rareFor(ev.type)]}{rareLine(ev.type)}</p>{/if}
        <p class="sub">Everyone in the garden sees it now{ev.by === 'keeper' ? ', started by the keeper' : ''}. {mins(ev.end - S.now)} left.
          {#if S.uid}{friendsHere ? `${friendsHere} friend${friendsHere === 1 ? ' is' : 's are'} here with you.` : 'No friends are here right now.'}{/if}</p>
      {:else if next}
        <p class="ev-title"><span class="ev-ico">{@html ICON[next.type]}</span>Coming up: {EVENTS[next.type].name}</p>
        <p>{EVENTS[next.type].blurb}</p>
        {#if traitLine(next.type)}<p class="ev-trait">{@html ICON[traitFor(next.type)]}{traitLine(next.type)}</p>{/if}
        {#if rareLine(next.type)}<p class="ev-trait">{@html ICON[rareFor(next.type)]}{rareLine(next.type)}</p>{/if}
        <p class="sub">Starts in {mins(next.start - S.now)}, for everyone at once. Be here to make the most of it.</p>
      {:else}
        <p>Clear skies for now.</p>
      {/if}
    </div>
  {/if}
</div>
