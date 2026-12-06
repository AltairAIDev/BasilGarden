<script>
  import { logout } from '../lib/store.svelte.js';
  let { title, back = false, children } = $props();
</script>

<div class="card-paper mx-auto my-[clamp(10px,5vw,70px)] max-w-[620px]">
  <h1>{title}</h1>
  <p class="mt-2.5 max-w-[60ch] text-soft">{@render children()}</p>
  <p class="mt-5 flex flex-wrap gap-3">
    {#if back}<a class="btn" href="#/">Back to the garden</a>{/if}
    <button class="btn btn-quiet" type="button" onclick={logout}>Log out</button>
  </p>
</div>
