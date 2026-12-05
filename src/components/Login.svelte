<script>
  import { S, login, register, authMessage } from '../lib/store.svelte.js';
  import { USERNAME_HINT } from '../lib/username.js';

  let mode = $state('login');
  let username = $state('');
  let password = $state('');
  let password2 = $state('');
  let error = $state('');
  let busy = $state(false);

  const canSignup = $derived(S.config.signupOpen);

  async function submit(e) {
    e.preventDefault();
    error = '';
    if (mode === 'signup' && password !== password2) { error = "The two passwords don't match."; return; }
    busy = true;
    try {
      if (mode === 'login') await login(username, password);
      else await register(username, password);
    } catch (err) {
      error = authMessage(err);
    }
    busy = false;
  }

  function switchTo(m) { mode = m; error = ''; }
</script>

<form class="login card-paper" onsubmit={submit}>
  <h1>{mode === 'login' ? 'Welcome back' : 'Join the garden'}</h1>
  <p class="lead">
    {mode === 'login' ? 'Log in with your username to water your flower.' : 'Pick a username your friends will see next to your flower.'}
  </p>

  <div class="tabs" role="tablist">
    <button type="button" role="tab" aria-selected={mode === 'login'} class:on={mode === 'login'} onclick={() => switchTo('login')}>Log in</button>
    <button type="button" role="tab" aria-selected={mode === 'signup'} class:on={mode === 'signup'} onclick={() => switchTo('signup')}>Sign up</button>
  </div>

  {#if mode === 'signup' && !canSignup}
    <p class="msg">
      {S.config.missing
        ? "The garden isn't set up yet. Its owner needs to run the seed script first (see README)."
        : 'Sign-up is closed right now. Ask the garden keeper to make you an account.'}
    </p>
  {:else}
    <label for="lUser">Username
      <input id="lUser" bind:value={username} autocomplete="username" autocapitalize="none" spellcheck="false" maxlength="16" required>
    </label>
    {#if mode === 'signup'}<small class="hint">{USERNAME_HINT}</small>{/if}
    <label for="lPass">Password
      <input id="lPass" type="password" bind:value={password} autocomplete={mode === 'login' ? 'current-password' : 'new-password'} minlength="6" required>
    </label>
    {#if mode === 'signup'}
      <label for="lPass2">Password again
        <input id="lPass2" type="password" bind:value={password2} autocomplete="new-password" minlength="6" required>
      </label>
    {/if}

    {#if error}<p class="msg err" role="alert">{error}</p>{/if}

    <button class="btn big" type="submit" disabled={busy}>
      {busy ? 'One moment…' : mode === 'login' ? 'Log in' : 'Create account'}
    </button>
    {#if mode === 'login'}
      <p class="hint center">Forgot your password? Ask the garden keeper to reset it.</p>
    {/if}
  {/if}
</form>
