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
</script>

<svelte:window onclick={e => { if (open && !e.target.closest?.('.me-wrap')) open = false; }} onkeydown={e => { if (e.key === 'Escape') open = false; }} />

<div class="me-wrap pop-wrap">
  <button class="tool avatar" type="button" aria-expanded={open} aria-haspopup="menu" onclick={toggle}
    aria-label="Your account{name ? `: ${name}` : ''}" title={name}>
    <span aria-hidden="true">{initial}</span>
    {#if S.sync && !S.sync.startsWith('Saved')}<i class="sync-dot" aria-hidden="true"></i>{/if}
  </button>
  {#if open}
    <div class="pop menu" role="menu">
      <div class="menu-who">
        <b>{name || 'Gardener'}</b>
        {#if S.sync}<small>{S.sync}</small>{/if}
      </div>
      <button role="menuitemcheckbox" type="button" class="menu-check" aria-checked={perf.lite} onclick={() => { setSmooth(!perf.lite); sfx.click(); }}
        title="Lighter effects for phones and slower devices: the same garden, less work">
        <span>Smooth mode<small>{perf.lite ? 'Lighter effects, on' : 'Full detail'}</small></span>
        <span class="track" aria-hidden="true"></span>
      </button>
      {#if isAdmin()}<a role="menuitem" href="#/admin" class:on={route === 'admin'} onclick={close}>Keeper's shed</a>{/if}
      <a role="menuitem" href="#/credits" class:on={route === 'credits'} onclick={close}>Credits</a>
      <button role="menuitem" type="button" onclick={() => { close(); logout(); }}>Log out</button>
    </div>
  {/if}
</div>
