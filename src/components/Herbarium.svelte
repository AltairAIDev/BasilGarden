<script>
  import { buyPerk, unlockKind } from '../lib/store.svelte.js';
  import { KINDS, KIND_IDS, PERKS, TRAITS, TH, EXTRA, HOUR, cleanPlot } from '../lib/game.js';
  import { art } from '../lib/art.js';
  import { ICON } from '../lib/icons.js';

  // The herbarium (flowers I've pressed) and the seed shop. `p` is whatever holds my seeds right now:
  // my growing flower, or the husk of the one I just pressed.
  let { p } = $props();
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
</script>

<div class="herb">
  <p class="seed-purse"><span class="mini-ico">{@html ICON.seed}</span><b>{p.up.seeds}</b> seed{p.up.seeds === 1 ? '' : 's'}</p>

  <h3 class="h3 herb-head">Herbarium <small>{herb.length} pressed</small></h3>
  {#if herb.length}
    <ul class="album">
      {#each herb as h, i (`${h.at}:${i}`)}
        <li class="pressed" style="--tilt:{((i * 7) % 5) - 2}deg"
          title="{h.name}, a {KINDS[h.kind].label.toLowerCase()} grown for {days(h)} days, pressed {when(h)}{h.mut.length ? `. ${h.mut.map(id => TRAITS[id].name).join(', ')}` : ''}">
          <span class="pressed-art">{@html pics[i]}</span>
          <b>{h.name}</b>
          <small>{KINDS[h.kind].label} · {days(h)} days</small>
          {#if h.mut.length}
            <span class="pressed-traits" aria-label="Traits: {h.mut.map(id => TRAITS[id].name).join(', ')}">
              {#each h.mut as id (id)}<i>{@html ICON[id] || ICON.sparkle}</i>{/each}
            </span>
          {/if}
        </li>
      {/each}
    </ul>
  {:else}
    <p class="sub">Empty for now. When a flower reaches full bloom you can press it here to keep it for good. Pressing gives seeds.</p>
  {/if}

  <h3 class="h3 shop-head">Spend seeds <small>these stay with every flower</small></h3>
  <div class="shop seed-shop">
    {#each PERKS as u (u.k)}
      {@const lvl = p.up.perk[u.k]}
      {@const full = lvl >= u.costs.length}
      {@const c = u.costs[lvl]}
      {@const ready = !full && p.up.seeds >= c}
      <button class="item" class:ready class:full class:bought={bought === u.k} type="button" disabled={!ready} onclick={() => onPerk(u.k)}
        title={full || ready ? '' : `${c - p.up.seeds} more seed${c - p.up.seeds === 1 ? '' : 's'} needed`}
        aria-label="{u.name}, level {lvl} of {u.costs.length}. {u.what}. {full ? 'All levels bought' : `Costs ${c} seeds`}">
        <span class="item-ico">{@html ICON[u.k]}</span>
        <span class="item-body">
          <b>{u.name} <span class="pips">{#each u.costs as _, i}<i class:on={i < lvl}></i>{/each}</span></b>
          <small>{u.what}</small>
        </span>
        <span class="price">{#if full}Done{:else}<span class="mini-ico">{@html ICON.seed}</span>{c}{/if}</span>
      </button>
    {/each}
    {#each lockedKinds as id (id)}
      {@const k = KINDS[id]}
      {@const ready = p.up.seeds >= k.seeds}
      <button class="item kind-item" class:ready class:bought={bought === id} type="button" disabled={!ready} onclick={() => onKind(id)}
        style="--petal:{k.petal}" aria-label="{k.label} seeds: a new flower to plant, meaning {k.mean}. Costs {k.seeds} seeds">
        <span class="item-ico">{@html ICON.lock}</span>
        <span class="item-body"><b>{k.label} seeds</b><small>A new flower: <em>{k.mean}</em></small></span>
        <span class="price"><span class="mini-ico">{@html ICON.seed}</span>{k.seeds}</span>
      </button>
    {/each}
  </div>
</div>
