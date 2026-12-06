<script>
  import { sound, LAYERS, MOODS, WEATHER_NOTE, levelOf, moodNow, playing, toggleSound, setVolume, setLevel, setMood, setFollow, setUiSounds, sfx } from '../lib/sound.svelte.js';
  import { ICON } from '../lib/icons.js';

  // The soundscape: a button in the header that opens a small mixer, like a focus app's.
  let open = $state(false);
  const live = $derived(playing());
  const mood = $derived(moodNow());
  const layers = $derived(LAYERS.filter(l => l.id !== 'music' || sound.musicReady));
  const note = $derived(sound.follow && WEATHER_NOTE[sound.weather] || '');
  function toggle() { open = !open; sfx.click(); }
  const check = 'flex min-h-8 cursor-pointer items-center gap-2 text-[15px] text-soft';
</script>

<svelte:window onclick={e => { if (open && !e.target.closest?.('.snd-wrap')) open = false; }} onkeydown={e => { if (e.key === 'Escape') open = false; }} />

<!-- (.snd-wrap: clicks outside it close the mixer) -->
<div class="snd-wrap relative max-lg:static">
  <button class={['tool w-[42px] p-0 max-sm:w-10', live && 'bg-mint/80 bg-sheen text-on']} type="button" aria-expanded={open} aria-haspopup="dialog" onclick={toggle}
    title="Soundscape" aria-label="Soundscape: {live ? 'playing' : 'off'}">
    {#if live}
      <!-- three little bars sway while something is playing -->
      <span class="flex h-4 items-end gap-[3px] [&>i]:block [&>i]:h-full [&>i]:w-[3px] [&>i]:origin-bottom [&>i]:animate-eq [&>i]:rounded-xs [&>i]:bg-current" aria-hidden="true">
        <i></i><i style="animation-duration:2.3s;animation-delay:-.6s"></i><i style="animation-duration:2s;animation-delay:-1.1s"></i>
      </span>
    {:else}
      <span class="svg-fill block size-6">{@html ICON.speakerOff}</span>
    {/if}
  </button>

  {#if open}
    <div class="pop w-[min(340px,calc(100vw-32px))] px-[18px] pt-[18px] pb-3.5 max-lg:w-[min(360px,calc(100vw-2*max(4vw,16px)))]" role="dialog" aria-label="Soundscape">
      <div class="mb-3 flex items-center justify-between gap-3">
        <p class="font-hand text-[26px] leading-none font-bold">Soundscape</p>
        <label class="relative flex cursor-pointer items-center gap-3" title={sound.on ? 'Turn all sound off' : 'Turn sound on'}>
          <input class="peer absolute m-0 h-[26px] w-[46px] cursor-pointer opacity-0" type="checkbox" checked={sound.on} onchange={toggleSound} aria-label="Sound on">
          <span class="toggle h-[26px] w-[46px] after:top-[3px] after:left-[3px] after:size-[18px] peer-checked:after:translate-x-5"></span>
        </label>
      </div>

      <div class="mb-3.5 grid grid-cols-4 gap-1.5" role="group" aria-label="Moods">
        {#each MOODS as m (m.id)}
          {@const on = sound.on && mood === m.id}
          <button type="button" class={['grid justify-items-center gap-[3px] rounded-[14px] border px-1 pt-[9px] pb-[7px] text-center text-sm leading-[1.1] transition-[background-color,color,translate] duration-300 ease-calm hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink focus-visible:outline-dashed',
            on ? 'border-[rgba(150,100,20,.3)] bg-[color-mix(in_srgb,var(--color-sun)_70%,var(--color-glass-solid))] text-on' : 'border-transparent bg-ink/5 text-soft hover:text-ink']}
            aria-pressed={on} onclick={() => setMood(m.id)}>
            <span class="svg-fill block size-7">{@html ICON[m.icon]}</span>{m.name}
          </button>
        {/each}
      </div>

      <div class={['grid gap-1 transition-opacity duration-[.4s]', !sound.on && 'opacity-45']}>
        {#each layers as l (l.id)}
          {@const v = sound.mix[l.id]}
          {@const eff = levelOf(l.id)}
          <label class="grid min-h-[34px] grid-cols-[26px_92px_minmax(0,1fr)] items-center gap-2">
            {@render ico(ICON[l.icon], sound.on && eff > 0.01)}
            <span class="text-base leading-[1.1] whitespace-nowrap">{l.name}{#if sound.on && eff > v + 0.01}<small class="block text-xs text-soft"> + weather</small>{/if}</span>
            <input class="range" type="range" min="0" max="1" step="0.01" value={v} style="--v:{v * 100}%"
              oninput={e => setLevel(l.id, e.currentTarget.value)} aria-label="{l.name} volume">
          </label>
        {/each}
        <label class="mt-1.5 grid min-h-[34px] grid-cols-[26px_92px_minmax(0,1fr)] items-center gap-2 border-t border-line pt-2">
          {@render ico(ICON.speaker, true)}
          <span class="text-base leading-[1.1] whitespace-nowrap">Volume</span>
          <input class="range" type="range" min="0" max="1" step="0.01" value={sound.vol} style="--v:{sound.vol * 100}%"
            oninput={e => setVolume(e.currentTarget.value)} aria-label="Overall volume">
        </label>
      </div>

      {#if note}<p class="mt-2.5 flex items-center gap-1.5 text-[15px] text-soft [&>svg]:size-[22px] [&>svg]:flex-none">{@html ICON[sound.weather] || ''}{note}</p>{/if}

      <div class="mt-2.5 grid gap-0.5 border-t border-line pt-2">
        <label class={check}><input class="m-0 size-4 accent-[#7fae5e]" type="checkbox" checked={sound.follow} onchange={e => setFollow(e.currentTarget.checked)}> Follow the garden's weather</label>
        <label class={check}><input class="m-0 size-4 accent-[#7fae5e]" type="checkbox" checked={sound.ui} onchange={e => { setUiSounds(e.currentTarget.checked); sfx.click(); }}> Gentle sounds when you tend</label>
      </div>
    </div>
  {/if}
</div>

{#snippet ico(svg, lit)}
  <span class={['svg-fill block size-6 transition-[opacity,filter] duration-[.4s]', lit ? 'opacity-100' : 'opacity-45 grayscale-[.7]']}>{@html svg}</span>
{/snippet}
