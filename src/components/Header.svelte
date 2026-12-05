<script>
  import { S, isActive } from '../lib/store.svelte.js';
  import EventPill from './EventPill.svelte';
  import SoundMenu from './SoundMenu.svelte';
  import UserMenu from './UserMenu.svelte';
  import LookAround from './LookAround.svelte';
  import { sfx } from '../lib/sound.svelte.js';
  import { stageIcon } from '../lib/icons.js';

  let { route } = $props();
  // The sliding highlight sits under the current tab; on other pages it fades away.
  const tab = $derived(route === 'home' ? 0 : route === 'garden' ? 1 : -1);
</script>

<header class="top">
  <a class="brand" href="#/" aria-label="Basil Garden"><span class="brand-ico" aria-hidden="true">{@html stageIcon(4, '#f2c45c')}</span><span class="brand-name">Basil Garden</span></a>

  {#if isActive()}
    <nav class="seg" aria-label="Main" style="--i:{Math.max(0, tab)}" class:none={tab < 0}>
      <span class="seg-glow" aria-hidden="true"></span>
      <a href="#/" class:on={tab === 0} aria-current={tab === 0 ? 'page' : undefined} onclick={() => sfx.click()}>My flower</a>
      <a href="#/garden" class:on={tab === 1} aria-current={tab === 1 ? 'page' : undefined} onclick={() => sfx.click()}>The garden</a>
    </nav>
  {/if}

  <div class="tools">
    <EventPill />
    <LookAround />
    <SoundMenu />
    {#if S.uid}
      <UserMenu {route} />
    {:else}
      <a class="tool tool-text" href="#/credits">Credits</a>
    {/if}
  </div>
</header>
