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
</script>

<svelte:window onclick={e => { if (open && !e.target.closest?.('.snd-wrap')) open = false; }} onkeydown={e => { if (e.key === 'Escape') open = false; }} />

<div class="snd-wrap pop-wrap">
  <button class="tool snd-btn" class:live type="button" aria-expanded={open} aria-haspopup="dialog" onclick={toggle}
    title="Soundscape" aria-label="Soundscape: {live ? 'playing' : 'off'}">
    {#if live}
      <span class="eq" aria-hidden="true"><i></i><i></i><i></i></span>
    {:else}
      <span class="tool-ico">{@html ICON.speakerOff}</span>
    {/if}
  </button>

  {#if open}
    <div class="pop mixer" role="dialog" aria-label="Soundscape">
      <div class="pop-head">
        <p class="pop-title">Soundscape</p>
        <label class="switch small" title={sound.on ? 'Turn all sound off' : 'Turn sound on'}>
          <input type="checkbox" checked={sound.on} onchange={toggleSound} aria-label="Sound on">
          <span class="track"></span>
        </label>
      </div>

      <div class="moods" role="group" aria-label="Moods">
        {#each MOODS as m (m.id)}
          <button type="button" class="mood" class:on={sound.on && mood === m.id} aria-pressed={sound.on && mood === m.id} onclick={() => setMood(m.id)}>
            <span class="mood-ico">{@html ICON[m.icon]}</span>{m.name}
          </button>
        {/each}
      </div>

      <div class="faders" class:muted={!sound.on}>
        {#each layers as l (l.id)}
          {@const v = sound.mix[l.id]}
          {@const eff = levelOf(l.id)}
          <label class="fader">
            <span class="fader-ico" class:lit={sound.on && eff > 0.01}>{@html ICON[l.icon]}</span>
            <span class="fader-name">{l.name}{#if sound.on && eff > v + 0.01}<small> + weather</small>{/if}</span>
            <input type="range" min="0" max="1" step="0.01" value={v} style="--v:{v * 100}%"
              oninput={e => setLevel(l.id, e.currentTarget.value)} aria-label="{l.name} volume">
          </label>
        {/each}
        <label class="fader master">
          <span class="fader-ico lit">{@html ICON.speaker}</span>
          <span class="fader-name">Volume</span>
          <input type="range" min="0" max="1" step="0.01" value={sound.vol} style="--v:{sound.vol * 100}%"
            oninput={e => setVolume(e.currentTarget.value)} aria-label="Overall volume">
        </label>
      </div>

      {#if note}<p class="pop-note">{@html ICON[sound.weather] || ''}{note}</p>{/if}

      <div class="pop-opts">
        <label class="check"><input type="checkbox" checked={sound.follow} onchange={e => setFollow(e.currentTarget.checked)}> Follow the garden's weather</label>
        <label class="check"><input type="checkbox" checked={sound.ui} onchange={e => { setUiSounds(e.currentTarget.checked); sfx.click(); }}> Gentle sounds when you tend</label>
      </div>
    </div>
  {/if}
</div>
