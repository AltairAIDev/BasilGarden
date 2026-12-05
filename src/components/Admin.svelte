<script>
  import {
    S, lovesFor, authMessage, adminCreateUser, adminSetUser, adminSetSignup, adminRemoveUser,
    adminEditPlot, adminWater, adminClearPlot, adminStartEvent, adminStopEvent
  } from '../lib/store.svelte.js';
  import { EVENTS, KEEPER_EVENT_MIN, mins } from '../lib/events.js';
  import { ICON } from '../lib/icons.js';
  let evMsg = $state({ text: '', err: false });
  async function evRun(fn, done) {
    try { await fn(); evMsg = { text: done, err: false }; }
    catch (e) { console.error(e); evMsg = { text: authMessage(e), err: true }; }
  }
  import { KINDS, STAGE, growthAt, stageOf, hydrated } from '../lib/game.js';
  import { art } from '../lib/art.js';
  import { USERNAME_HINT } from '../lib/username.js';

  let search = $state('');
  let nu = $state({ username: '', password: '', role: 'player' });
  let createMsg = $state({ text: '', err: false });
  let creating = $state(false);
  let openId = $state(null);
  let edit = $state({ name: '', g: 0, petals: 0 });
  let confirmId = $state(null);
  let rowMsg = $state({});

  const people = $derived.by(() => {
    const now = S.slow;
    const q = search.trim().toLowerCase();
    return Object.entries(S.users)
      .map(([uid, u]) => {
        const raw = uid === S.uid ? S.me : S.plots[uid];
        const p = raw && !raw.gone ? raw : null;
        const g = p ? growthAt(p, now, lovesFor(uid)) : 0;
        return { uid, u, p, g, s: stageOf(g), dry: p ? !hydrated(p, now) : false, self: uid === S.uid };
      })
      .filter(x => !q || x.u.username?.includes(q) || x.p?.name.toLowerCase().includes(q))
      .sort((a, b) => (b.u.role === 'admin') - (a.u.role === 'admin') || String(a.u.username).localeCompare(String(b.u.username)));
  });
  const counts = $derived({
    all: Object.keys(S.users).length,
    blocked: Object.values(S.users).filter(u => u.blocked).length,
    flowers: people.filter(x => x.p).length
  });

  async function run(uid, fn, done) {
    rowMsg = { ...rowMsg, [uid]: { text: 'Working…', err: false } };
    try { await fn(); rowMsg = { ...rowMsg, [uid]: { text: done, err: false } }; }
    catch (e) { console.error(e); rowMsg = { ...rowMsg, [uid]: { text: authMessage(e), err: true } }; }
  }

  async function create(e) {
    e.preventDefault();
    creating = true; createMsg = { text: '', err: false };
    try {
      await adminCreateUser(nu.username, nu.password, nu.role);
      createMsg = { text: `Account "${nu.username.trim().toLowerCase()}" is ready. Share the username and password with them.`, err: false };
      nu = { username: '', password: '', role: 'player' };
    } catch (err) {
      createMsg = { text: authMessage(err), err: true };
    }
    creating = false;
  }

  function openEdit(x) {
    if (openId === x.uid) { openId = null; return; }
    openId = x.uid;
    edit = { name: x.p.name, g: Math.floor(x.g), petals: Math.floor(x.p.petals) };
  }
  function saveEdit(e, x) {
    e.preventDefault();
    const g = Math.max(0, Number(edit.g) || 0), petals = Math.max(0, Number(edit.petals) || 0);
    const name = String(edit.name).trim().slice(0, 20) || x.p.name;
    run(x.uid, () => adminEditPlot(x.uid, { name, g, petals }), 'Flower updated.');
    openId = null;
  }
</script>

<div class="admin">
  <div class="card-paper admin-head">
    <div>
      <h1>Garden keeper</h1>
      <p class="lead">Look after everyone's accounts and flowers. Changes reach their screens within a few seconds.</p>
    </div>
    <dl class="mini three">
      <div><dt>People</dt><dd>{counts.all}</dd></div>
      <div><dt>Flowers</dt><dd>{counts.flowers}</dd></div>
      <div><dt>Paused</dt><dd>{counts.blocked}</dd></div>
    </dl>
  </div>

  <div class="admin-grid">
    <section class="card-paper">
      <h2 class="h3 first">Sign-up</h2>
      <label class="switch">
        <input type="checkbox" checked={S.config.signupOpen} onchange={e => adminSetSignup(e.currentTarget.checked)}>
        <span class="track" aria-hidden="true"></span>
        <span>{S.config.signupOpen ? 'Open: anyone with the link can make an account' : 'Closed: only you can make accounts'}</span>
      </label>
      <p class="sub">Close it once your friends have joined to keep strangers out.</p>
    </section>

    <section class="card-paper events-card">
      <h2 class="h3 first">Garden events</h2>
      <p class="sub">Events also happen by themselves through the day. Start one now and everyone sees it at once for {KEEPER_EVENT_MIN} minutes.</p>
      <div class="ev-buttons">
        {#each Object.entries(EVENTS) as [type, e] (type)}
          <button class="btn tiny quiet" type="button" onclick={() => evRun(() => adminStartEvent(type), `${e.name} has started for everyone.`)}>
            <span class="mini-ico">{@html ICON[type]}</span> {e.name}
          </button>
        {/each}
      </div>
      {#if S.config.event && S.config.event.end > S.now}
        <p class="sub">Running now: {EVENTS[S.config.event.type].name}, {mins(S.config.event.end - S.now)} left.
          <button class="link" type="button" onclick={() => evRun(adminStopEvent, 'Stopped.')}>Stop it</button></p>
      {/if}
      {#if evMsg.text}<p class="msg small" class:err={evMsg.err}>{evMsg.text}</p>{/if}
    </section>

    <form class="card-paper" onsubmit={create}>
      <h2 class="h3 first">Make an account</h2>
      <div class="fields tight">
        <label for="nUser">Username<input id="nUser" bind:value={nu.username} autocapitalize="none" spellcheck="false" maxlength="16" required></label>
        <label for="nPass">Password<input id="nPass" bind:value={nu.password} minlength="6" required autocomplete="new-password"></label>
        <label for="nRole">Role
          <select id="nRole" bind:value={nu.role}><option value="player">Player</option><option value="admin">Keeper (admin)</option></select>
        </label>
      </div>
      <small class="hint">{USERNAME_HINT}. Passwords need at least 6 characters.</small>
      {#if createMsg.text}<p class="msg" class:err={createMsg.err}>{createMsg.text}</p>{/if}
      <button class="btn" type="submit" disabled={creating}>{creating ? 'Making it…' : 'Make account'}</button>
    </form>
  </div>

  <section class="card-paper">
    <div class="people-head">
      <h2 class="h3 first">People</h2>
      <label class="search" for="aSearch">Search<input id="aSearch" bind:value={search} placeholder="username or flower"></label>
    </div>

    {#if !people.length}
      <p class="sub">{counts.all ? 'Nobody matches that search.' : 'No accounts yet.'}</p>
    {/if}

    <ul class="people">
      {#each people as x (x.uid)}
        <li class="person" class:paused={x.u.blocked}>
          <div class="mini-art">{@html x.p ? art(x.p, S.slow, 0, true) : ''}</div>
          <div class="pinfo">
            <p class="pname">
              <b>{x.u.username}</b>
              {#if x.u.role === 'admin'}<span class="badge keeper">Keeper</span>{/if}
              {#if x.u.blocked}<span class="badge off">Paused</span>{/if}
              {#if x.self}<span class="badge">You</span>{/if}
            </p>
            <p class="sub">
              {#if x.p}
                {x.p.name}, a {KINDS[x.p.kind].label.toLowerCase()}: {STAGE[x.s].toLowerCase()}, {Math.floor(x.g).toLocaleString()} growth{x.dry ? ', thirsty' : ''}
              {:else}
                No flower planted
              {/if}
            </p>
            {#if rowMsg[x.uid]}<p class="msg small" class:err={rowMsg[x.uid].err}>{rowMsg[x.uid].text}</p>{/if}
          </div>

          <div class="pactions">
            {#if x.p}
              <button class="btn tiny" type="button" onclick={() => openEdit(x)}>{openId === x.uid ? 'Close' : 'Edit flower'}</button>
              <button class="btn tiny sky" type="button" onclick={() => run(x.uid, () => adminWater(x.uid), 'Watered.')}>Water</button>
            {/if}
            {#if !x.self}
              <button class="btn tiny quiet" type="button" onclick={() => run(x.uid, () => adminSetUser(x.uid, { blocked: !x.u.blocked }), x.u.blocked ? 'Unpaused.' : 'Paused.')}>{x.u.blocked ? 'Unpause' : 'Pause'}</button>
              <button class="btn tiny quiet" type="button" onclick={() => run(x.uid, () => adminSetUser(x.uid, { role: x.u.role === 'admin' ? 'player' : 'admin' }), 'Role changed.')}>{x.u.role === 'admin' ? 'Make player' : 'Make keeper'}</button>
              {#if confirmId === x.uid}
                <span class="confirm">
                  Remove {x.u.username}?
                  <button class="btn tiny danger" type="button" onclick={() => { confirmId = null; run(x.uid, () => adminRemoveUser(x.uid), 'Removed.'); }}>Yes, remove</button>
                  <button class="btn tiny quiet" type="button" onclick={() => { confirmId = null; }}>Keep</button>
                </span>
              {:else}
                <button class="btn tiny quiet" type="button" onclick={() => { confirmId = x.uid; }}>Remove</button>
              {/if}
            {/if}
          </div>

          {#if openId === x.uid && x.p}
            <form class="pedit" onsubmit={e => saveEdit(e, x)}>
              <label for="eName-{x.uid}">Flower name<input id="eName-{x.uid}" bind:value={edit.name} maxlength="20"></label>
              <label for="eG-{x.uid}" title="Hours of watered growth. Sprout 6, seedling 30, bud 84, bloom 156, full bloom 240, then a blossom every 72.">Growth (hours)<input id="eG-{x.uid}" type="number" min="0" step="1" bind:value={edit.g}></label>
              <label for="eP-{x.uid}">Petals<input id="eP-{x.uid}" type="number" min="0" step="1" bind:value={edit.petals}></label>
              <span class="pair">
                <button class="btn tiny" type="submit">Save</button>
                <button class="btn tiny danger" type="button" onclick={() => { openId = null; run(x.uid, () => adminClearPlot(x.uid), 'Flower cleared. They can plant a new seed.'); }}>Clear flower</button>
              </span>
            </form>
          {/if}
        </li>
      {/each}
    </ul>

    <p class="sub foot-note">Removing someone deletes their flower and garden record, so they can no longer play. To reset a password or delete a login completely, use the admin script on your computer: <code>npm run admin -- reset-password &lt;username&gt; &lt;new-password&gt;</code> (see README).</p>
  </section>
</div>
