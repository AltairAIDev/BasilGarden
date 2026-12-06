<script>
  import { S, isAdmin, logout } from '../lib/store.svelte.js';
  import { sfx } from '../lib/sound.svelte.js';
  import { perf, setSmooth } from '../lib/perf.svelte.js';

  // Everything about "you" in one small menu: who's signed in, smooth mode, the keeper's page, credits, log out.
  let { route } = $props();
  let open = $state(false);
  const name = $derived(S.profile?.username || '');
  const initial = $derived((name[0] || '·').toUpperCase());
  function toggle() { open = !open; sfx.click(); }
  const close = () => { open = false; };
  // a row of the menu; the page you're on is lit
  const item = (on = false, display = 'block') => `${display} w-full rounded-xl px-3 py-2 text-left text-[17px] text-ink no-underline transition-colors duration-200 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ink focus-visible:outline-dashed ${on ? 'bg-sun/40' : 'hover:bg-ink/7'}`;
</script>

<svelte:window onclick={e => { if (open && !e.target.closest?.('.me-wrap')) open = false; }} onkeydown={e => { if (e.key === 'Escape') open = false; }} />

<!-- (.me-wrap: clicks outside it close the menu) -->
<div class="me-wrap relative max-lg:static">
  <!-- your avatar: your first letter on a warm circle -->
  <button class="tool relative w-[42px] border-white/50 bg-linear-[140deg,#f6d27a,#e9a49c] p-0 font-hand text-[22px] leading-none font-bold text-on hover:bg-linear-[140deg,#f8da8c,#eeb0a8] max-sm:w-10 max-sm:text-[20px]"
    type="button" aria-expanded={open} aria-haspopup="menu" onclick={toggle} aria-label="Your account{name ? `: ${name}` : ''}" title={name}>
    <span aria-hidden="true">{initial}</span>
    {#if S.sync && !S.sync.startsWith('Saved')}<i class="pulse-ring absolute top-0.5 right-0.5 size-[9px] rounded-full bg-sky shadow-[0_0_0_2px_var(--color-glass-solid)] [--pulse:1.6s]" aria-hidden="true"></i>{/if}
  </button>
  {#if open}
    <div class="pop grid min-w-[200px] p-2" role="menu">
      <div class="mb-1 grid border-b border-line px-3 pt-2 pb-2.5">
        <b class="font-hand text-[22px] leading-[1.1] font-bold">{name || 'Gardener'}</b>
        {#if S.sync}<small class="text-sm text-soft">{S.sync}</small>{/if}
      </div>
      <button role="menuitemcheckbox" type="button" class="{item(false, 'flex')} group items-center justify-between gap-3" aria-checked={perf.lite} onclick={() => { setSmooth(!perf.lite); sfx.click(); }}
        title="Lighter effects for phones and slower devices: the same garden, less work">
        <span class="grid leading-[1.15]">Smooth mode<small class="text-[13px] text-soft">{perf.lite ? 'Lighter effects, on' : 'Full detail'}</small></span>
        <span class="toggle h-[23px] w-10 after:top-[2.5px] after:left-[3px] after:size-4 group-aria-checked:bg-mint group-aria-checked:after:translate-x-4 group-aria-checked:after:bg-cream" aria-hidden="true"></span>
      </button>
      {#if isAdmin()}<a role="menuitem" class={item(route === 'admin')} href="#/admin" onclick={close}>Keeper's shed</a>{/if}
      <a role="menuitem" class={item(route === 'credits')} href="#/credits" onclick={close}>Credits</a>
      <button role="menuitem" class={item()} type="button" onclick={() => { close(); logout(); }}>Log out</button>
    </div>
  {/if}
</div>
