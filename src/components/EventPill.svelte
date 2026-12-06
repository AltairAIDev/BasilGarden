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

<!-- (.ev-wrap: clicks outside it close the card) On a phone the card hangs from the whole tool cluster, which sits at
     the screen's right edge, not from this button, so it never spills off the left side. -->
<div class="ev-wrap relative max-lg:static">
  <button class={['tool pr-3.5 pl-2 max-ml:pr-3 max-xs:w-10 max-xs:p-0', ev && 'bg-sun/85 bg-sheen text-on animate-ev-glow']} type="button" aria-expanded={open} onclick={() => { open = !open; }}
    aria-label={ev ? `${EVENTS[ev.type].name} in the garden, ${mins(ev.end - S.now)} left` : next ? `Next in the garden: ${EVENTS[next.type].name} in ${mins(next.start - S.now)}` : 'Garden forecast'}>
    {#if ev}
      <span class="svg-fill inline-block size-[26px] flex-none">{@html ICON[ev.type]}</span><b class="font-hand text-[19px] font-bold max-ml:hidden">{EVENTS[ev.type].name}</b><small class="text-[15px] whitespace-nowrap opacity-85 max-xs:hidden">{mins(ev.end - S.now)} left</small>
    {:else if next}
      <span class="svg-fill inline-block size-[26px] flex-none opacity-75">{@html ICON[next.type]}</span><small class="text-[15px] whitespace-nowrap opacity-85 max-xs:hidden"><span class="max-2xl:hidden">{EVENTS[next.type].name}&nbsp;</span>in {mins(next.start - S.now)}</small>
    {:else}
      <small class="text-[15px] whitespace-nowrap opacity-85 max-xs:hidden">Clear skies</small>
    {/if}
  </button>
  {#if open}
    <div class="card-paper absolute top-[calc(100%+12px)] right-0 z-20 w-[min(340px,86vw)] animate-pop-in px-4 py-3.5 text-left text-base
      max-lg:max-h-[calc(100dvh-90px)] max-lg:w-[min(360px,calc(100vw-2*max(4vw,16px)))] max-lg:overflow-y-auto max-lg:overscroll-contain" role="status">
      {#if ev}
        {@render title(ev.type, EVENTS[ev.type].name)}
        <p>{EVENTS[ev.type].blurb}</p>
        {@render traits(ev.type)}
        <p class="mt-1.5 text-base text-soft">Everyone in the garden sees it now{ev.by === 'keeper' ? ', started by the keeper' : ''}. {mins(ev.end - S.now)} left.
          {#if S.uid}{friendsHere ? `${friendsHere} friend${friendsHere === 1 ? ' is' : 's are'} here with you.` : 'No friends are here right now.'}{/if}</p>
      {:else if next}
        {@render title(next.type, `Coming up: ${EVENTS[next.type].name}`)}
        <p>{EVENTS[next.type].blurb}</p>
        {@render traits(next.type)}
        <p class="mt-1.5 text-base text-soft">Starts in {mins(next.start - S.now)}, for everyone at once. Be here to make the most of it.</p>
      {:else}
        <p>Clear skies for now.</p>
      {/if}
    </div>
  {/if}
</div>

{#snippet title(type, text)}
  <p class="mb-1 flex items-center gap-2 font-hand text-[22px] leading-[normal] font-bold"><span class="svg-fill inline-block size-[26px] flex-none">{@html ICON[type]}</span>{text}</p>
{/snippet}

{#snippet traits(type)}
  {#if traitLine(type)}<p class="mt-1.5 flex items-center gap-1.5 text-[15px] [&>svg]:size-6 [&>svg]:flex-none">{@html ICON[traitFor(type)]}{traitLine(type)}</p>{/if}
  {#if rareLine(type)}<p class="mt-1.5 flex items-center gap-1.5 text-[15px] [&>svg]:size-6 [&>svg]:flex-none">{@html ICON[rareFor(type)]}{rareLine(type)}</p>{/if}
{/snippet}
