<script>
  import { untrack } from 'svelte';
  import { S, lovesFor } from '../lib/store.svelte.js';
  import { drawCard, toBlob, shareText, fileName, SIZES } from '../lib/sharecard.js';
  import { ICON } from '../lib/icons.js';
  import { sfx } from '../lib/sound.svelte.js';
  import { BTN_ICO } from '../lib/ui.js';

  // A card picture of a flower to post on social media: pick a size, then share it, save it or copy it.
  let { p, onclose } = $props();

  const mine = $derived(p.id === S.uid);
  let size = $state('post');
  let url = $state('');
  let blob = $state(null);
  let busy = $state(true);
  let note = $state('');
  let closeBtn = $state();
  let made = 0;

  // The card is drawn once per size, from the flower as it is when the card is opened.
  const now = Date.now();
  const loves = untrack(() => lovesFor(p.id));
  const text = $derived(shareText(p, mine, now, loves));
  const canShare = typeof navigator !== 'undefined' && !!navigator.share;
  const canCopy = typeof window !== 'undefined' && !!window.ClipboardItem && !!navigator.clipboard?.write;

  $effect(() => {
    const sz = size, id = ++made;
    busy = true; note = '';
    untrack(() => drawCard(p, { now, loves, size: sz }))
      .then(toBlob)
      .then(b => {
        if (id !== made) return;
        if (url) URL.revokeObjectURL(url);
        blob = b; url = URL.createObjectURL(b); busy = false;
      })
      .catch(e => { if (id === made) { busy = false; note = e.message || 'The card could not be drawn.'; } });
  });
  $effect(() => () => { if (url) URL.revokeObjectURL(url); });
  $effect(() => { closeBtn?.focus(); });

  function file() { return new File([blob], fileName(p), { type: 'image/png' }); }
  function save() {
    const a = document.createElement('a');
    a.href = url; a.download = fileName(p);
    document.body.append(a); a.click(); a.remove();
    note = 'Saved to your downloads.';
  }
  async function share() {
    if (!blob) return;
    sfx.click();
    const data = { files: [file()], title: p.name, text };
    if (navigator.canShare?.(data)) {
      try { await navigator.share(data); note = ''; }
      catch (e) { if (e.name !== 'AbortError') note = 'Sharing didn\'t work here. Save the picture and post it yourself.'; }
    } else if (canShare) {
      // this browser can share words but not pictures: save the picture and share the words
      save();
      try { await navigator.share({ title: p.name, text }); } catch { /* closed */ }
    } else save();
  }
  async function copy() {
    if (!blob) return;
    try {
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
      note = 'Copied. Paste it into a post or a chat.';
    } catch { note = 'Copying pictures isn\'t allowed here. Save it instead.'; }
  }
  function onKey(e) { if (e.key === 'Escape') { e.preventDefault(); onclose(); } }
</script>

<svelte:window onkeydown={onKey} />

<div class="fixed inset-0 z-50 grid animate-pop-in place-items-center overflow-y-auto bg-[rgba(20,16,8,.55)] p-4 backdrop-blur-[3px]" role="presentation"
  onclick={e => { if (e.target === e.currentTarget) onclose(); }}>
  <div class="card-paper relative grid w-[min(100%,520px)] gap-3.5 bg-paper-solid!" role="dialog" aria-modal="true" aria-labelledby="shareTitle">
    <header class="flex items-center gap-2">
      <h2 id="shareTitle" class="text-[30px] leading-[1.1]">Share {p.name}</h2>
      <button bind:this={closeBtn} class="ml-auto grid size-10 place-items-center rounded-full text-[26px] leading-none text-soft transition-colors hover:bg-quiet hover:text-ink focus-dash" type="button" aria-label="Close" onclick={onclose}>×</button>
    </header>

    <!-- post or story: a soft pill slides under the one you've picked -->
    <div class="relative grid grid-cols-2 rounded-full bg-quiet p-1" role="radiogroup" aria-label="Card size" style="--i:{size === 'post' ? 0 : 1}">
      <span class="absolute inset-y-1 left-1 w-[calc((100%-8px)/2)] translate-x-[calc(var(--i)*100%)] rounded-full bg-ring-in shadow-[0_2px_8px_-3px_rgba(20,15,5,.3)] transition-[translate] duration-500 ease-calm" aria-hidden="true"></span>
      {#each Object.entries(SIZES) as [key, sz] (key)}
        <button class={['relative z-1 rounded-full px-2 py-2 text-base leading-none transition-colors focus-visible:outline-2 focus-visible:-outline-offset-3 focus-visible:outline-ink focus-visible:outline-dashed', size === key ? 'text-ink' : 'text-soft hover:text-ink']}
          type="button" role="radio" aria-checked={size === key} onclick={() => { size = key; sfx.click(); }}>
          {sz.name} <small class="text-sm text-soft">{sz.ratio}</small>
        </button>
      {/each}
    </div>

    <div class="grid min-h-[200px] place-items-center rounded-[18px] bg-quiet p-2.5">
      {#if url}
        <img class={['block max-h-[min(56dvh,560px)] w-auto max-w-full rounded-xl shadow-lift transition-opacity duration-300', busy && 'opacity-50']} src={url} alt="A card showing {p.name}, {text}">
      {:else}
        <p class="py-16 text-soft">{busy ? 'Painting the card…' : ''}</p>
      {/if}
    </div>

    <p class="text-[15px] leading-snug text-soft">{text}</p>

    <div class="flex flex-wrap gap-2.5">
      <button class="btn btn-sun flex-[1_1_160px]" type="button" disabled={busy || !blob} onclick={share}>
        <span class={BTN_ICO}>{@html ICON.share}</span> {canShare ? 'Share' : 'Save picture'}
      </button>
      {#if canShare}
        <button class="btn btn-quiet" type="button" disabled={busy || !blob} onclick={save}><span class={BTN_ICO}>{@html ICON.download}</span> Save</button>
      {/if}
      {#if canCopy}
        <button class="btn btn-quiet" type="button" disabled={busy || !blob} onclick={copy}><span class={BTN_ICO}>{@html ICON.copy}</span> Copy</button>
      {/if}
    </div>
    <p class="min-h-[1.4em] text-sm text-soft" role="status">{note}</p>
  </div>
</div>
