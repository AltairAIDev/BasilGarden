<script>
  import { logout } from '../lib/store.svelte.js';
  let { title, back = false, children } = $props();
</script>

<div class="card-paper notice">
  <h1>{title}</h1>
  <p class="lead">{@render children()}</p>
  <p class="actions">
    {#if back}<a class="btn" href="#/">Back to the garden</a>{/if}
    <button class="btn quiet" type="button" onclick={logout}>Log out</button>
  </p>
</div>
