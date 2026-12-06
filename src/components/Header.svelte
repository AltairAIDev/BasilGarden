<script>
  import { S, isActive } from '../lib/store.svelte.js';
  import EventPill from './EventPill.svelte';
  import SoundMenu from './SoundMenu.svelte';
  import UserMenu from './UserMenu.svelte';
  import { sfx } from '../lib/sound.svelte.js';
  import { stageIcon } from '../lib/icons.js';

  let { route } = $props();
  // The sliding highlight sits under the current tab; on other pages it fades away.
  const tab = $derived(route === 'home' ? 0 : route === 'garden' ? 1 : -1);
</script>

<!-- one calm, frosted bar: the brand on the left, two tabs in the middle, and a small cluster on the right (the weather,
     the soundscape, and you). On a phone the tabs drop to a second row. -->
<header class="relative z-30 grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-x-4 gap-y-2.5 px-[max(4vw,16px)] pt-3.5 pb-1.5
  max-lg:grid-cols-[minmax(0,1fr)_auto] max-lg:pt-3 max-sm:gap-2 max-sm:px-3">
  <a class="glass inline-flex h-[46px] items-center gap-2 justify-self-start rounded-full pr-[18px] pl-3 font-hand text-[28px] leading-none font-bold tracking-[.5px] text-ink no-underline transition-colors duration-300
    hover:bg-glass-solid focus-visible:rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-current focus-visible:outline-dashed
    max-lg:h-[42px] max-lg:max-w-full max-lg:overflow-hidden max-lg:pr-3.5 max-lg:pl-2.5 max-lg:text-[24px] max-lg:whitespace-nowrap
    max-sm:h-10 max-sm:gap-1.5 max-sm:pr-3 max-sm:pl-2 max-sm:text-[21px] max-sm:tracking-[.2px] max-2xs:px-[9px]"
    href="#/" aria-label="Basil Garden">
    <span class="svg-fill block size-[30px] origin-[50%_90%] animate-breathe drop-shadow-[0_2px_4px_rgba(0,0,0,.2)] max-lg:size-6 max-sm:size-[22px]" aria-hidden="true">{@html stageIcon(4, '#f2c45c')}</span>
    <span class="max-lg:overflow-hidden max-lg:text-clip max-2xs:hidden">Basil Garden</span>
  </a>

  {#if isActive()}
    <!-- the two tabs: a soft pill slides under the one you're on -->
    <nav class="glass relative col-start-2 grid grid-cols-2 rounded-full p-1 max-lg:col-span-full max-lg:row-start-2 max-lg:w-[min(100%,360px)] max-lg:justify-self-center" aria-label="Main" style="--i:{Math.max(0, tab)}">
      <span class={['absolute inset-y-1 left-1 z-0 w-[calc(50%-4px)] translate-x-[calc(var(--i)*100%)] rounded-full bg-sun bg-sheen shadow-[0_4px_14px_-6px_rgba(150,100,10,.7)] transition-[translate,opacity] duration-[.55s,.3s] ease-calm',
        tab < 0 && 'opacity-0']} aria-hidden="true"></span>
      {#each [['#/', 'My flower'], ['#/garden', 'The garden']] as [href, label], i (href)}
        <a class={['relative z-1 rounded-full px-5 py-[9px] text-center text-[18px] leading-none whitespace-nowrap no-underline transition-colors duration-[.4s] ease-calm focus-visible:outline-2 focus-visible:-outline-offset-3 focus-visible:outline-ink focus-visible:outline-dashed',
          tab === i ? 'text-on' : 'text-soft hover:text-ink']}
          {href} aria-current={tab === i ? 'page' : undefined} onclick={() => sfx.click()}>{label}</a>
      {/each}
    </nav>
  {/if}

  <div class="col-start-3 flex items-center gap-2 justify-self-end max-lg:relative max-lg:col-start-2 max-lg:row-start-1 max-sm:gap-1.5">
    <EventPill />
    <SoundMenu />
    {#if S.uid}
      <UserMenu {route} />
    {:else}
      <a class="tool px-4" href="#/credits">Credits</a>
    {/if}
  </div>
</header>
