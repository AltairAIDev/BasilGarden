<script>
  import { S } from '../lib/store.svelte.js';
  import { TRAITS, TRAIT_IDS, PRISM_IDS, SKY_IDS, FUSION_IDS, RARE_IDS, traitWhat, traitHow, prismatic, chancesFor, effects, PRISM_MULT } from '../lib/game.js';
  import { EVENTS } from '../lib/events.js';
  import { ICON } from '../lib/icons.js';

  // My flower's mutation collection: weather traits, fusions and rare ones, with what each does.
  // `stage` is the flower's growth stage (seeds can't catch anything), `ev` the event happening now.
  let { stage = 0, ev = '' } = $props();
  let pick = $state('');

  const GROUPS = [
    { label: 'Weather', ids: PRISM_IDS, hint: 'Caught during garden events. All six make the flower Prismatic' },
    { label: 'Skies', ids: SKY_IDS, hint: 'Caught during the rarer skies: Snowfall, Rainbow and Northern lights' },
    { label: 'Fusions', ids: FUSION_IDS, hint: 'Two weather traits fused together' },
    { label: 'Rare', ids: RARE_IDS, hint: 'Can happen at any time' }
  ];
  const own = $derived(new Set(S.me.up.mut));
  const prism = $derived(prismatic(S.me));
  // What could happen right now: this event's chances, plus any rare mutation that only comes during it.
  const live = $derived(new Set(ev ? [...chancesFor(S.me, ev, stage), ...(stage >= 1 ? RARE_IDS.filter(id => TRAITS[id].during === ev) : [])] : []));

  // Everything my mutations do, added up, in words.
  const total = $derived.by(() => {
    const e = effects(S.me), out = [];
    if (e.tap) out.push(`+${e.tap} per tap`);
    if (e.mult > 1) out.push(`×${e.mult} petals per tap`);
    for (const l of e.lucky) out.push(`1 in ${Math.round(1 / l.chance)} taps brings ${l.petals} extra`);
    if (e.grow) out.push(`grows ${Math.round(e.grow * 100)}% faster`);
    if (e.hyd) out.push(`water lasts ${e.hyd} h longer`);
    if (e.water) out.push(`+${e.water} each watering`);
    if (e.drift) out.push(`a petal every ${e.drift / 1000} s while you're here`);
    return out.join(' · ');
  });

  const TRAIT = 'svg-fill relative grid size-[34px] place-items-center rounded-full border-[1.5px] p-1 font-hand text-[18px] font-bold transition-transform duration-150 max-md:size-7 max-md:p-[3px]';
  const traitCls = (got, live) => [TRAIT, got ? 'animate-trait-in border-line2 bg-paper-solid bg-sheen text-ink shadow-lift-s hover:-translate-y-[3px] hover:-rotate-[8deg]'
    : live ? 'animate-trait-wait border-[rgba(150,100,20,.45)] bg-[color-mix(in_srgb,var(--color-sun)_45%,var(--color-paper-solid))] text-ink shadow-[0_0_12px_color-mix(in_srgb,var(--color-sun)_60%,transparent)]'
    : 'border-dashed border-line2 text-soft'];

  function about(id) {
    const t = TRAITS[id];
    if (own.has(id)) return `${t.name}: ${t.looks}. ${traitWhat(id)}.`;
    if (stage < 1) return `${t.name} (${traitWhat(id)}). ${S.me.name} needs to sprout before it can catch anything.`;
    if (live.has(id)) return `${t.name} could happen right now! Stay here. (${traitWhat(id)})`;
    return `${t.name}, not yet. ${traitHow(id, EVENTS)}. (${traitWhat(id)})`;
  }
  const detail = $derived(pick === 'prismatic'
    ? `Prismatic: all ${PRISM_IDS.length} garden weather traits. ×${PRISM_MULT} petals for every tap.`
    : pick ? about(pick) : '');
</script>

<section aria-label="Mutations: {own.size} of {TRAIT_IDS.length}{prism ? ', Prismatic' : ''}">
  <h2 class="mt-[22px] mb-2 text-[26px]">Mutations <small class="font-body text-[15px] font-normal text-soft">{own.size} of {TRAIT_IDS.length}</small></h2>
  {#each GROUPS as grp (grp.label)}
    <div class="mb-1.5 flex items-center gap-2">
      <span class="w-[5.5em] text-[15px] text-soft" title={grp.hint}>{grp.label}</span>
      <ul class="flex gap-1.5 max-md:gap-1">
        {#each grp.ids as id (id)}
          {@const got = own.has(id)}
          <li>
            <button class={traitCls(got, !got && live.has(id))} type="button"
              title={about(id)} aria-label={about(id)} onclick={() => { pick = pick === id ? '' : id; }}>
              {#if got}{@html ICON[id]}{:else}<span aria-hidden="true">?</span>{/if}
            </button>
          </li>
        {/each}
        {#if grp.label === 'Weather' && prism}
          <li><button class="{TRAIT} border-line2 bg-[conic-gradient(from_0deg,#efb0a8,#f2d07a,#b8d6a2,#a9cfdc,#c3b2e0,#efb0a8)] text-on shadow-lift-s" type="button" title="Prismatic: all {PRISM_IDS.length} garden weather traits. ×{PRISM_MULT} petals for every tap."
            aria-label="Prismatic: all {PRISM_IDS.length} garden weather traits. ×{PRISM_MULT} petals for every tap." onclick={() => { pick = pick === 'prismatic' ? '' : 'prismatic'; }}>{@html ICON.prismatic}</button></li>
        {/if}
      </ul>
    </div>
  {/each}
  <p class="mt-1 text-base text-soft" aria-live="polite">
    {#if detail}{detail}
    {:else if total}All together: {total}{prism ? ` (Prismatic ×${PRISM_MULT} included)` : ''}.
    {:else}No mutations yet. Be here during garden events, and tap a ? to see how to get each one.{/if}
  </p>
</section>
