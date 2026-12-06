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
  const tabCls = on => `min-h-11 p-2 font-hand text-[22px] leading-[normal] font-bold focus-visible:outline-[2.5px] focus-visible:-outline-offset-5 focus-visible:outline-ink focus-visible:outline-dashed ${on ? 'bg-sun bg-sheen text-on' : 'text-ink'}`;
</script>

<form class="card-paper mx-auto my-[clamp(10px,5vw,70px)] grid max-w-[460px] gap-3 [&_label]:grid [&_label]:gap-1" onsubmit={submit}>
  <h1>{mode === 'login' ? 'Welcome back' : 'Join the garden'}</h1>
  <p class="mb-1 max-w-[60ch] text-soft">
    {mode === 'login' ? 'Log in with your username to water your flower.' : 'Pick a username your friends will see next to your flower.'}
  </p>

  <div class="grid grid-cols-2 overflow-hidden rounded-xl border-[1.5px] border-line2 bg-paper-solid/60" role="tablist">
    <button type="button" role="tab" aria-selected={mode === 'login'} class={tabCls(mode === 'login')} onclick={() => switchTo('login')}>Log in</button>
    <button type="button" role="tab" aria-selected={mode === 'signup'} class={[tabCls(mode === 'signup'), 'border-l-[1.5px] border-line2']} onclick={() => switchTo('signup')}>Sign up</button>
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
    {#if mode === 'signup'}<small class="-mt-1.5 text-[15px] text-soft">{USERNAME_HINT}</small>{/if}
    <label for="lPass">Password
      <input id="lPass" type="password" bind:value={password} autocomplete={mode === 'login' ? 'current-password' : 'new-password'} minlength="6" required>
    </label>
    {#if mode === 'signup'}
      <label for="lPass2">Password again
        <input id="lPass2" type="password" bind:value={password2} autocomplete="new-password" minlength="6" required>
      </label>
    {/if}

    {#if error}<p class="msg msg-err" role="alert">{error}</p>{/if}

    <button class="btn btn-big" type="submit" disabled={busy}>
      {busy ? 'One moment…' : mode === 'login' ? 'Log in' : 'Create account'}
    </button>
    {#if mode === 'login'}
      <p class="text-center text-[15px] text-soft">Forgot your password? Ask the garden keeper to reset it.</p>
    {/if}
  {/if}
</form>
