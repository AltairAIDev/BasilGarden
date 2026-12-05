<script>
  import { S, plant, unlockKind, heirlooms } from "../lib/store.svelte.js";
  import {
    KINDS,
    KIND_IDS,
    TRAITS,
    PURSE_PETALS,
    THUMB_HOURS,
    cleanPlot,
    traitWhat,
  } from "../lib/game.js";
  import { art } from "../lib/art.js";
  import { ICON } from "../lib/icons.js";
  import Herbarium from "./Herbarium.svelte";

  // Planting a flower: the very first one, or a new one after pressing (S.husk then holds my seeds,
  // herbarium and perks).
  let kind = $state("sunflower");
  let name = $state("");
  let keep = $state([]);
  const now = Date.now();
  const previews = Object.fromEntries(
    KIND_IDS.map((id) => [
      id,
      art(cleanPlot("x", { kind: id, g: 160, t: now, w: now }), now, 0),
    ]),
  );

  const b = $derived(S.husk?.up);
  const owned = (id) => !KINDS[id].seeds || !!b?.kinds.includes(id);
  const heir = $derived(heirlooms());
  const perks = $derived.by(() => {
    if (!b) return "";
    const out = [];
    if (b.perk.purse)
      out.push(`${5 + PURSE_PETALS * b.perk.purse} petals to start`);
    if (b.perk.thumb)
      out.push(`${THUMB_HOURS * b.perk.thumb} hours of growth already`);
    if (b.perk.roots) out.push(`${10 * b.perk.roots} extra happy taps`);
    if (b.perk.charm) out.push(`weather traits ${25 * b.perk.charm}% more often`);
    if (b.perk.press) out.push(`${b.perk.press} more seed${b.perk.press === 1 ? "" : "s"} when pressed`);
    return out.join(", ");
  });

  function unlock(id) {
    if (unlockKind(id)) kind = id;
  }
  function submit(e) {
    e.preventDefault();
    const n = name.trim();
    if (n && owned(kind)) plant(kind, n, keep);
  }
</script>

<form class="plant card-paper" onsubmit={submit}>
  {#if S.pressed}
    <div class="pressed-note" role="status">
      <span class="pressed-note-ico">{@html ICON.book}</span>
      <p>
        <b>{S.pressed.name}</b> is pressed in your herbarium, safe for good.
        <b>+{S.pressed.seeds} seeds</b>
        <small>
          ({S.pressed.parts.map(([why, n]) => `${n} for ${why}`).join(", ")})
        </small>
      </p>
    </div>
  {/if}
  <h1>
    {S.husk ? "Plant something new" : "Plant a seed"}, {S.profile.username}
  </h1>

  <fieldset class="kinds">
    <legend>Your flower</legend>
    {#each KIND_IDS as id (id)}
      {@const k = KINDS[id]}
      {#if owned(id)}
        <label class="kind">
          <input type="radio" name="kind" value={id} bind:group={kind} />
          <span class="card">
            {@html previews[id]}<b>{k.label}</b><small>{k.mean}</small>
          </span>
        </label>
      {:else}
        {@const ready = (b?.seeds || 0) >= k.seeds}
        <button
          class="kind locked"
          class:ready
          type="button"
          disabled={!ready}
          onclick={() => unlock(id)}
          title={ready
            ? `Unlock ${k.label} for ${k.seeds} seeds`
            : `${k.label}: ${k.seeds} seeds to unlock. Press a flower in full bloom to earn seeds.`}
        >
          <span class="card">
            {@html previews[id]}<b>{k.label}</b><small>{k.mean}</small>
            <span class="price">
              <span class="mini-ico">
                {@html ready ? ICON.seed : ICON.lock}
              </span>{k.seeds}
            </span>
          </span>
        </button>
      {/if}
    {/each}
  </fieldset>

  {#if heir.slots && heir.from?.mut.length}
    <fieldset class="heir">
      <legend>
        Heirloom: keep {heir.slots === 1
          ? "one trait"
          : `up to ${heir.slots} traits`} from {heir.from.name}
      </legend>
      <div class="heir-picks">
        {#each heir.from.mut as id (id)}
          {@const on = keep.includes(id)}
          <label class="heir-pick" class:on>
            <input
              type="checkbox"
              value={id}
              bind:group={keep}
              disabled={!on && keep.length >= heir.slots}
            />
            <span class="mini-ico">{@html ICON[id] || ICON.sparkle}</span>
            <span><b>{TRAITS[id].name}</b> <small>{traitWhat(id)}</small></span>
          </label>
        {/each}
      </div>
    </fieldset>
  {/if}

  <div class="fields">
    <label for="pName">
      Name your flower<input
        id="pName"
        bind:value={name}
        maxlength="20"
        autocomplete="off"
        required
        placeholder="Little Light"
      />
    </label>
  </div>
  <button class="btn big" type="submit">Plant it</button>
</form>

{#if S.husk}
  <section class="plant card-paper herb-card" aria-label="Herbarium and seeds">
    <Herbarium p={S.husk} />
  </section>
{/if}
