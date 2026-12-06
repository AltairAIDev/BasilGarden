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

  // a flower to pick: lifts when you point at it
  const card = "grid h-full justify-items-center rounded-hand border-[1.5px] border-line bg-paper-solid/60 px-2 pt-1.5 pb-2.5 text-center text-ink transition-[translate,box-shadow] duration-150 group-hover:-translate-y-[3px] group-hover:shadow-lift-s [&>svg]:block [&>svg]:h-[130px] [&>svg]:w-auto";
  const kindName = "font-hand text-[22px] leading-[1.1] font-bold";
  const kindMean = "text-[15px] leading-[1.2] text-soft";

  function unlock(id) {
    if (unlockKind(id)) kind = id;
  }
  function submit(e) {
    e.preventDefault();
    const n = name.trim();
    if (n && owned(kind)) plant(kind, n, keep);
  }
</script>

<form class="card-paper mx-auto my-[clamp(10px,4vw,48px)] max-w-[920px]" onsubmit={submit}>
  {#if S.pressed}
    <div class="mb-3.5 flex items-center gap-3 rounded-hand border-[1.5px] border-[color-mix(in_srgb,var(--color-sun)_60%,var(--color-line))] bg-[color-mix(in_srgb,var(--color-sun)_18%,var(--color-paper-solid))] px-3.5 py-2.5" role="status">
      <span class="svg-fill size-10 flex-none">{@html ICON.book}</span>
      <p>
        <b>{S.pressed.name}</b> is pressed in your herbarium, safe for good.
        <b>+{S.pressed.seeds} seeds</b>
        <small class="text-soft">
          ({S.pressed.parts.map(([why, n]) => `${n} for ${why}`).join(", ")})
        </small>
      </p>
    </div>
  {/if}
  <h1>
    {S.husk ? "Plant something new" : "Plant a seed"}, {S.profile.username}
  </h1>

  <fieldset class="mt-6 grid grid-cols-[repeat(auto-fill,minmax(132px,1fr))] gap-3">
    <legend class="mb-2 font-hand text-[24px] leading-[normal] font-bold">Your flower</legend>
    {#each KIND_IDS as id (id)}
      {@const k = KINDS[id]}
      {#if owned(id)}
        <label class="group relative cursor-pointer">
          <input class="peer absolute inset-0 m-0 cursor-pointer opacity-0" type="radio" name="kind" value={id} bind:group={kind} />
          <span class="{card} peer-checked:border-[rgba(150,100,20,.45)] peer-checked:bg-[color-mix(in_srgb,var(--color-sun)_40%,var(--color-paper-solid))] peer-checked:shadow-[var(--shadow-lift-s),0_0_0_3px_color-mix(in_srgb,var(--color-sun)_45%,transparent)]
            dark:peer-checked:bg-[color-mix(in_srgb,var(--color-sun)_16%,var(--color-paper-solid))] peer-focus-visible:outline-[2.5px] peer-focus-visible:outline-offset-3 peer-focus-visible:outline-ink peer-focus-visible:outline-dashed">
            {@html previews[id]}<b class={kindName}>{k.label}</b><small class={kindMean}>{k.mean}</small>
          </span>
        </label>
      {:else}
        {@const ready = (b?.seeds || 0) >= k.seeds}
        <button
          class={['group focus-dash focus-visible:rounded-xl', !ready && 'cursor-default']}
          type="button"
          disabled={!ready}
          onclick={() => unlock(id)}
          title={ready
            ? `Unlock ${k.label} for ${k.seeds} seeds`
            : `${k.label}: ${k.seeds} seeds to unlock. Press a flower in full bloom to earn seeds.`}
        >
          <span class={[card, 'relative border-dashed', !ready && '[&>svg]:opacity-55 [&>svg]:grayscale-[.8]']}>
            {@html previews[id]}<b class={kindName}>{k.label}</b><small class={kindMean}>{k.mean}</small>
            <span class={['mt-1 inline-flex items-center gap-[3px] rounded-full border-[1.5px] border-line pr-[9px] pl-1.5 font-hand text-[18px] leading-[1.3] font-bold whitespace-nowrap',
              ready ? 'animate-wiggle bg-mint bg-sheen text-on' : 'bg-paper-solid text-ink']}>
              <span class="svg-fill inline-block size-4 flex-none">
                {@html ready ? ICON.seed : ICON.lock}
              </span>{k.seeds}
            </span>
          </span>
        </button>
      {/if}
    {/each}
  </fieldset>

  {#if heir.slots && heir.from?.mut.length}
    <fieldset class="mt-5">
      <legend class="mb-1.5 font-hand text-[22px] leading-[normal] font-bold">
        Heirloom: keep {heir.slots === 1
          ? "one trait"
          : `up to ${heir.slots} traits`} from {heir.from.name}
      </legend>
      <div class="flex flex-wrap gap-2">
        {#each heir.from.mut as id (id)}
          {@const on = keep.includes(id)}
          <label class={['flex cursor-pointer items-center gap-2 rounded-hand border-[1.5px] border-line2 py-1.5 pr-3 pl-2 has-disabled:cursor-default has-disabled:opacity-55',
            on ? 'bg-[color-mix(in_srgb,var(--color-lav)_35%,var(--color-paper-solid))] shadow-lift-s' : 'border-dashed bg-paper-solid/60']}>
            <input
              class="accent-[#8a6cc4]"
              type="checkbox"
              value={id}
              bind:group={keep}
              disabled={!on && keep.length >= heir.slots}
            />
            <span class="svg-fill inline-block size-[26px] flex-none">{@html ICON[id] || ICON.sparkle}</span>
            <span class="flex min-w-[12ch] flex-col leading-[1.2]"><b>{TRAITS[id].name}</b> <small class="text-sm text-soft">{traitWhat(id)}</small></span>
          </label>
        {/each}
      </div>
    </fieldset>
  {/if}

  <div class="my-[22px] grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] items-end gap-3.5">
    <label class="grid gap-1 text-[18px]" for="pName">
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
  <button class="btn btn-big" type="submit">Plant it</button>
</form>

{#if S.husk}
  <section class="card-paper mx-auto mt-4 mb-[clamp(10px,4vw,48px)] max-w-[920px]" aria-label="Herbarium and seeds">
    <Herbarium p={S.husk} />
  </section>
{/if}
