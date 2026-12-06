<script>
  import { onMount } from 'svelte';
  import { S, boot, isActive, isAdmin } from './lib/store.svelte.js';
  import Scene from './components/Scene.svelte';
  import { initSound, setWeather } from './lib/sound.svelte.js';
  import { watchFrames } from './lib/perf.svelte.js';
  import Header from './components/Header.svelte';
  import Login from './components/Login.svelte';
  import PlantForm from './components/PlantForm.svelte';
  import MyFlower from './components/MyFlower.svelte';
  import Garden from './components/Garden.svelte';
  import Admin from './components/Admin.svelte';
  import Credits from './components/Credits.svelte';
  import Notice from './components/Notice.svelte';
  import Weather from './components/Weather.svelte';
  import FriendFlower from './components/FriendFlower.svelte';

  boot();
  initSound();
  // a few seconds in, check the page keeps up; if it stutters, switch to smooth mode (see perf.svelte.js)
  watchFrames();
  // The soundscape follows the garden's weather (rain brings rain sounds, and so on).
  $effect(() => setWeather(S.event?.type || ''));

  const ROUTES = { '#/admin': 'admin', '#/credits': 'credits', '#/garden': 'garden' };
  const parse = () => ROUTES[location.hash] || 'home';
  let route = $state(parse());
  onMount(() => {
    const onHash = () => { route = parse(); if (route !== 'home') S.visit = null; window.scrollTo(0, 0); };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  });
</script>

<!-- .world: the painted backdrop is measured against it (see MyFlower, Garden). --reserve is the height the flower
     screen keeps free round the pot, more with a banner showing. -->
<div class="world relative isolate" style="--reserve:{S.banner ? 340 : 270}px{S.horizon ? `;--horizon:${S.horizon}px` : ''}">
  <Scene />
  <Weather />
  <Header {route} />
  {#if S.banner}<div class="border-y border-[rgba(90,60,10,.25)] bg-sun/88 px-[max(5vw,16px)] py-2.5 text-[17px] text-on shadow-[0_8px_20px_-14px_rgba(30,20,0,.6)]">{S.banner}</div>{/if}

  {#if route === 'credits'}
    <main class="band"><Credits /></main>
  {:else if !S.authReady}
    <main class="band"><p class="paper mx-auto my-20 text-soft">Opening the garden gate…</p></main>
  {:else if !S.uid}
    <main class="band"><Login /></main>
  {:else if S.profile === undefined || S.creating}
    <main class="band"><p class="paper mx-auto my-20 text-soft">Finding your spot in the garden…</p></main>
  {:else if S.profile === null}
    <main class="band">
      <Notice title="No garden record">This login isn't part of the garden. It may have been removed by the garden keeper. Log out and sign up again, or ask the keeper for help.</Notice>
    </main>
  {:else if S.profile.blocked}
    <main class="band">
      <Notice title="Your garden is resting">The garden keeper has paused your account for now. Your flower is safe. Ask the keeper if you think this is a mistake.</Notice>
    </main>
  {:else if route === 'admin'}
    <main class="band">
      {#if isAdmin()}<Admin />{:else}<Notice title="Keepers only" back>Only the garden keeper can open this page.</Notice>{/if}
    </main>
  {:else if route === 'garden'}
    {#if S.meLoaded}<Garden />{:else}<main class="band"><p class="paper mx-auto my-20 text-soft">Finding your spot in the garden…</p></main>{/if}
  {:else}
    <section id="mine" class="px-[max(5vw,16px)] pt-[clamp(16px,3vw,40px)] pb-[clamp(28px,4vw,56px)] xl:py-[clamp(6px,2vh,24px)]">
      {#if !S.meLoaded}
        <p class="paper mx-auto my-20 text-soft">Finding your spot in the garden…</p>
      {:else if S.me}
        <MyFlower />
      {:else if S.visit && S.plots[S.visit] && !S.plots[S.visit].gone}
        <!-- no flower of your own yet, but you can still visit a friend's from the field -->
        {#key S.visit}<FriendFlower p={S.plots[S.visit]} pos={1} total={0} home={() => { S.visit = null; }} />{/key}
      {:else}
        <PlantForm />
      {/if}
    </section>
  {/if}
</div>

<footer class="band grid justify-items-center text-center text-[15px]">
  <p class="paper">Basil Garden is a fan-made garden for friends, inspired by the mood of OMORI. Not affiliated with OMOCAT. <a class="underline" href="#/credits">Credits</a></p>
</footer>
