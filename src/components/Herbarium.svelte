<script>
  import { buyPerk, unlockKind } from '../lib/store.svelte.js';
  import { KINDS, KIND_IDS, PERKS, TRAITS, TH, EXTRA, HOUR, cleanPlot } from '../lib/game.js';
  import { art } from '../lib/art.js';
  import { ICON } from '../lib/icons.js';

  // The herbarium (flowers I've pressed) and the seed shop. `p` is whatever holds my seeds right now:
  // my growing flower, or the husk of the one I just pressed.
  // In the calm side card (MyFlower) the rows are softer and borderless, to match it.
  let { p, calm = false } = $props();
  let bought = $state('');

  const herb = $derived(p.up.herb);
  // Pressed flowers drawn without a pot, at the size they were pressed.
  const pics = $derived.by(() => {
    const now = Date.now();
    return herb.map(h => art(cleanPlot('x', { kind: h.kind, g: TH[5] + h.ex * EXTRA, t: now, w: now, up: { mut: h.mut } }), now, 0, false, true));
  });
  const days = h => Math.max(1, Math.round((h.at - h.born) / (24 * HOUR)));
  const when = h => new Date(h.at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  const lockedKinds = $derived(KIND_IDS.filter(id => KINDS[id].seeds && !p.up.kinds.includes(id)));

  function flash(k) {
    bought = k;
    setTimeout(() => { if (bought === k) bought = ''; }, 700);
  }
  const onPerk = k => { if (buyPerk(k)) flash(k); };
  const onKind = id => { if (unlockKind(id)) flash(id); };

  const h3 = 'mb-2 font-hand text-[26px] font-bold';
  const aside = 'font-body text-[15px] font-normal text-soft';
  const mini = 'svg-fill inline-block size-5 flex-none';
  const coin = 'svg-fill inline-block size-4 flex-none';
  // each perk's icon has its own colour
  const TILE = ['bg-mint', 'bg-sun', 'bg-sky', 'bg-lav', 'bg-pink', 'bg-coral'];
  // a row of the shop: lifts when it can be bought, dashed once it's all bought
  const row = (ready, full, isBought) => [
    'relative grid w-full grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2.5 overflow-hidden text-left transition-[translate,rotate,box-shadow,background-color] duration-150 focus-dash disabled:cursor-default',
    calm ? 'rounded-[18px] bg-quiet px-3 py-2.5' : 'rounded-hand border-[1.5px] border-line bg-paper-solid/75 px-2.5 py-1',
    ready && 'hover:-translate-y-[3px] hover:-rotate-[.5deg] active:translate-y-px',
    ready && (calm ? 'hover:bg-mint/18' : 'border-[rgba(70,110,40,.35)] hover:shadow-lift active:shadow-lift-s'),
    full && 'border-dashed',
    isBought && 'animate-bought'
  ];
  const tile = (ready, full) => ['svg-fill size-[34px] flex-none bg-sheen p-[5px] text-on', calm ? 'rounded-xl' : 'rounded-[10px_8px_10px_8px] border border-[rgba(40,60,60,.2)]', !ready && !full && 'grayscale-[.55]'];
  const price = (ready, full) => ['inline-flex items-center gap-[3px] rounded-full font-hand text-[18px] leading-[1.3] font-bold whitespace-nowrap',
    calm ? 'bg-ring-in' : ready ? 'border-[1.5px] border-line bg-mint bg-sheen shadow-lift-s' : full ? 'border-[1.5px] border-line bg-sun bg-sheen' : 'border-[1.5px] border-line bg-paper-solid',
    ready ? 'animate-wiggle text-on' : full ? 'text-on' : 'text-ink', full ? 'px-[9px]' : 'pr-[9px] pl-1.5'];
</script>

<div>
  <p class={['flex items-center gap-1.5 text-[17px]', !calm && 'mt-1.5']}><span class={mini}>{@html ICON.seed}</span><b class="font-hand text-[24px] leading-none font-bold">{p.up.seeds}</b> seed{p.up.seeds === 1 ? '' : 's'}</p>

  <h3 class="{h3} mt-2.5">Herbarium <small class="{aside} ml-1.5">{herb.length} pressed</small></h3>
  {#if herb.length}
    <ul class="mt-1.5 grid grid-cols-[repeat(auto-fill,minmax(104px,1fr))] gap-3">
      {#each herb as h, i (`${h.at}:${i}`)}
        <!-- a pressed flower taped onto a card -->
        <li class="relative grid rotate-[var(--tilt)] justify-items-center rounded-[3px] border border-[rgba(120,90,50,.35)] bg-[#f6ecd4] px-1.5 py-2 text-center text-[#2f2a20] shadow-[0_6px_12px_-8px_rgba(40,25,5,.6)] transition-[rotate,translate] duration-200 hover:-translate-y-[3px] hover:rotate-0
          before:absolute before:-top-[7px] before:left-1/2 before:-ml-[19px] before:h-[13px] before:w-[38px] before:-rotate-3 before:border before:border-[rgba(150,120,60,.25)] before:bg-[rgba(240,220,170,.75)]" style="--tilt:{((i * 7) % 5) - 2}deg"
          title="{h.name}, a {KINDS[h.kind].label.toLowerCase()} grown for {days(h)} days, pressed {when(h)}{h.mut.length ? `. ${h.mut.map(id => TRAITS[id].name).join(', ')}` : ''}">
          <span class="svg-fill block aspect-[200/172] w-full contrast-[.95] saturate-[.8] sepia-[.35]">{@html pics[i]}</span>
          <b class="max-w-full truncate font-hand text-[18px] leading-[1.1] font-bold">{h.name}</b>
          <small class="text-[13px] leading-[1.2] text-[#6c6553]">{KINDS[h.kind].label} · {days(h)} days</small>
          {#if h.mut.length}
            <span class="mt-[3px] flex flex-wrap justify-center gap-0.5" aria-label="Traits: {h.mut.map(id => TRAITS[id].name).join(', ')}">
              {#each h.mut as id (id)}<i class="svg-fill block size-4">{@html ICON[id] || ICON.sparkle}</i>{/each}
            </span>
          {/if}
        </li>
      {/each}
    </ul>
  {:else}
    <p class={['mt-1 text-soft', calm ? 'text-[15px]' : 'text-base']}>Empty for now. When a flower reaches full bloom you can press it here to keep it for good. Pressing gives seeds.</p>
  {/if}

  <h3 class="{h3} mt-2.5 mb-1 flex items-baseline justify-between gap-x-2.5 gap-y-0.5">Spend seeds <small class={aside}>these stay with every flower</small></h3>
  <div class="mt-2.5 grid gap-1.5">
    {#each PERKS as u, i (u.k)}
      {@const lvl = p.up.perk[u.k]}
      {@const full = lvl >= u.costs.length}
      {@const c = u.costs[lvl]}
      {@const ready = !full && p.up.seeds >= c}
      <button class={row(ready, full, bought === u.k)} type="button" disabled={!ready} onclick={() => onPerk(u.k)}
        title={full || ready ? '' : `${c - p.up.seeds} more seed${c - p.up.seeds === 1 ? '' : 's'} needed`}
        aria-label="{u.name}, level {lvl} of {u.costs.length}. {u.what}. {full ? 'All levels bought' : `Costs ${c} seeds`}">
        <span class={[tile(ready, full), TILE[i] || 'bg-sky']}>{@html ICON[u.k]}</span>
        <span class="flex min-w-0 flex-col">
          <b class="flex items-center gap-2 font-hand text-[18px] leading-[1.1] font-bold">{u.name}
            <span class="inline-flex gap-[3px]">{#each u.costs as _, j}<i class={['size-2 rounded-full border-[1.5px]', j < lvl ? 'border-[rgba(120,80,10,.4)] bg-sun' : 'border-line2']}></i>{/each}</span></b>
          <small class="truncate text-sm leading-[1.15] text-soft">{u.what}</small>
        </span>
        <span class={price(ready, full)}>{#if full}Done{:else}<span class={coin}>{@html ICON.seed}</span>{c}{/if}</span>
      </button>
    {/each}
    {#each lockedKinds as id (id)}
      {@const k = KINDS[id]}
      {@const ready = p.up.seeds >= k.seeds}
      <button class={row(ready, false, bought === id)} type="button" disabled={!ready} onclick={() => onKind(id)}
        style="--petal:{k.petal}" aria-label="{k.label} seeds: a new flower to plant, meaning {k.mean}. Costs {k.seeds} seeds">
        <span class={[tile(ready, false), 'bg-[color-mix(in_srgb,var(--petal)_60%,var(--color-paper-solid))]']}>{@html ICON.lock}</span>
        <span class="flex min-w-0 flex-col"><b class="flex items-center gap-2 font-hand text-[18px] leading-[1.1] font-bold">{k.label} seeds</b><small class="truncate text-sm leading-[1.15] text-soft">A new flower: <em class="text-ink not-italic">{k.mean}</em></small></span>
        <span class={price(ready, false)}><span class={coin}>{@html ICON.seed}</span>{k.seeds}</span>
      </button>
    {/each}
  </div>
</div>
