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
  // a card's heading, a quiet line of help under it, and a little label by a name
  const h3 = 'mb-2 text-[26px]';
  const sub = 'mt-1 text-base text-soft';
  const badge = 'rounded-full border border-line2 px-2 text-sm';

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

<div class="mx-auto grid max-w-[1180px] gap-[22px]">
  <div class="card-paper flex flex-wrap items-center justify-between gap-4">
    <div>
      <h1>Garden keeper</h1>
      <p class="mt-1.5 max-w-[60ch] text-soft">Look after everyone's accounts and flowers. Changes reach their screens within a few seconds.</p>
    </div>
    <dl class="grid grid-cols-[repeat(3,minmax(84px,1fr))] gap-2.5">
      {#each [['People', counts.all], ['Flowers', counts.flowers], ['Paused', counts.blocked]] as [label, n] (label)}
        <div class="rounded-hand border-[1.5px] border-line bg-paper-solid/60 px-2.5 py-1.5 text-center">
          <dt class="text-[15px] text-soft">{label}</dt><dd class="text-[26px] leading-[1.1] font-bold whitespace-nowrap">{n}</dd>
        </div>
      {/each}
    </dl>
  </div>

  <div class="grid grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] items-start gap-[22px] max-xl:grid-cols-1">
    <section class="card-paper">
      <h2 class={h3}>Sign-up</h2>
      <label class="relative mt-1.5 mb-2.5 flex cursor-pointer items-center gap-3">
        <input class="peer absolute m-0 h-8 w-14 cursor-pointer opacity-0" type="checkbox" checked={S.config.signupOpen} onchange={e => adminSetSignup(e.currentTarget.checked)}>
        <span class="toggle" aria-hidden="true"></span>
        <span>{S.config.signupOpen ? 'Open: anyone with the link can make an account' : 'Closed: only you can make accounts'}</span>
      </label>
      <p class={sub}>Close it once your friends have joined to keep strangers out.</p>
    </section>

    <section class="card-paper">
      <h2 class={h3}>Garden events</h2>
      <p class={sub}>Events also happen by themselves through the day. Start one now and everyone sees it at once for {KEEPER_EVENT_MIN} minutes.</p>
      <div class="my-2.5 flex flex-wrap gap-2">
        {#each Object.entries(EVENTS) as [type, e] (type)}
          <button class="btn btn-tiny btn-quiet" type="button" onclick={() => evRun(() => adminStartEvent(type), `${e.name} has started for everyone.`)}>
            <span class="svg-fill inline-block size-[22px] flex-none align-[-5px]">{@html ICON[type]}</span> {e.name}
          </button>
        {/each}
      </div>
      {#if S.config.event && S.config.event.end > S.now}
        <p class={sub}>Running now: {EVENTS[S.config.event.type].name}, {mins(S.config.event.end - S.now)} left.
          <button class="min-h-9 rounded-md px-2 py-1.5 underline underline-offset-3 focus-dash [--ring:2px]" type="button" onclick={() => evRun(adminStopEvent, 'Stopped.')}>Stop it</button></p>
      {/if}
      {#if evMsg.text}<p class={['msg msg-small', evMsg.err && 'msg-err']}>{evMsg.text}</p>{/if}
    </section>

    <form class="card-paper" onsubmit={create}>
      <h2 class={h3}>Make an account</h2>
      <div class="mt-2.5 mb-1.5 grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] items-end gap-3.5 [&>label]:grid [&>label]:gap-1">
        <label for="nUser">Username<input id="nUser" bind:value={nu.username} autocapitalize="none" spellcheck="false" maxlength="16" required></label>
        <label for="nPass">Password<input id="nPass" bind:value={nu.password} minlength="6" required autocomplete="new-password"></label>
        <label for="nRole">Role
          <select id="nRole" bind:value={nu.role}><option value="player">Player</option><option value="admin">Keeper (admin)</option></select>
        </label>
      </div>
      <small class="text-[15px] text-soft">{USERNAME_HINT}. Passwords need at least 6 characters.</small>
      {#if createMsg.text}<p class={['msg', createMsg.err && 'msg-err']}>{createMsg.text}</p>{/if}
      <button class="btn" type="submit" disabled={creating}>{creating ? 'Making it…' : 'Make account'}</button>
    </form>
  </div>

  <section class="card-paper">
    <div class="mb-3 flex flex-wrap items-end justify-between gap-3">
      <h2 class={h3}>People</h2>
      <label class="grid min-w-[min(260px,100%)] gap-0.5 text-base" for="aSearch">Search<input id="aSearch" bind:value={search} placeholder="username or flower"></label>
    </div>

    {#if !people.length}
      <p class={sub}>{counts.all ? 'Nobody matches that search.' : 'No accounts yet.'}</p>
    {/if}

    <ul class="grid gap-3">
      {#each people as x (x.uid)}
        <li class={['grid grid-cols-[64px_minmax(0,1fr)_auto] items-center gap-x-3.5 gap-y-1.5 rounded-hand border-[1.5px] border-line bg-paper-solid/50 px-3.5 py-2.5 max-xl:grid-cols-[56px_minmax(0,1fr)]',
          x.u.blocked && 'border-dashed opacity-80']}>
          <div class="svg-fill aspect-[200/172] w-16 rounded-[10px] bg-[radial-gradient(ellipse_at_50%_30%,#7a5636,#4a3020)] text-[#2f2a20] max-xl:w-14">{@html x.p ? art(x.p, S.slow, 0, true) : ''}</div>
          <div>
            <p class="flex flex-wrap items-center gap-1.5">
              <b class="font-hand text-[24px] leading-[1.1] font-bold">{x.u.username}</b>
              {#if x.u.role === 'admin'}<span class="{badge} bg-lav text-on">Keeper</span>{/if}
              {#if x.u.blocked}<span class="{badge} bg-sky text-on">Paused</span>{/if}
              {#if x.self}<span class="{badge} bg-paper-solid">You</span>{/if}
            </p>
            <p class={sub}>
              {#if x.p}
                {x.p.name}, a {KINDS[x.p.kind].label.toLowerCase()}: {STAGE[x.s].toLowerCase()}, {Math.floor(x.g).toLocaleString()} growth{x.dry ? ', thirsty' : ''}
              {:else}
                No flower planted
              {/if}
            </p>
            {#if rowMsg[x.uid]}<p class={['msg msg-small', rowMsg[x.uid].err && 'msg-err']}>{rowMsg[x.uid].text}</p>{/if}
          </div>

          <div class="flex flex-wrap justify-end gap-2 max-xl:col-span-full max-xl:justify-start">
            {#if x.p}
              <button class="btn btn-tiny" type="button" onclick={() => openEdit(x)}>{openId === x.uid ? 'Close' : 'Edit flower'}</button>
              <button class="btn btn-tiny btn-sky" type="button" onclick={() => run(x.uid, () => adminWater(x.uid), 'Watered.')}>Water</button>
            {/if}
            {#if !x.self}
              <button class="btn btn-tiny btn-quiet" type="button" onclick={() => run(x.uid, () => adminSetUser(x.uid, { blocked: !x.u.blocked }), x.u.blocked ? 'Unpaused.' : 'Paused.')}>{x.u.blocked ? 'Unpause' : 'Pause'}</button>
              <button class="btn btn-tiny btn-quiet" type="button" onclick={() => run(x.uid, () => adminSetUser(x.uid, { role: x.u.role === 'admin' ? 'player' : 'admin' }), 'Role changed.')}>{x.u.role === 'admin' ? 'Make player' : 'Make keeper'}</button>
              {#if confirmId === x.uid}
                <span class="flex flex-wrap items-center gap-2 text-base">
                  Remove {x.u.username}?
                  <button class="btn btn-tiny btn-danger" type="button" onclick={() => { confirmId = null; run(x.uid, () => adminRemoveUser(x.uid), 'Removed.'); }}>Yes, remove</button>
                  <button class="btn btn-tiny btn-quiet" type="button" onclick={() => { confirmId = null; }}>Keep</button>
                </span>
              {:else}
                <button class="btn btn-tiny btn-quiet" type="button" onclick={() => { confirmId = x.uid; }}>Remove</button>
              {/if}
            {/if}
          </div>

          {#if openId === x.uid && x.p}
            <form class="col-span-full mt-1 grid grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,1fr)_auto] items-end gap-2.5 border-t-[1.5px] border-dashed border-line2 pt-3
              max-xl:grid-cols-2 [&>label]:grid [&>label]:gap-0.5 [&>label]:text-base max-xl:[&>label:first-child]:col-span-full" onsubmit={e => saveEdit(e, x)}>
              <label for="eName-{x.uid}">Flower name<input id="eName-{x.uid}" bind:value={edit.name} maxlength="20"></label>
              <label for="eG-{x.uid}" title="Hours of watered growth. Sprout 6, seedling 30, bud 84, bloom 156, full bloom 240, then a blossom every 72.">Growth (hours)<input id="eG-{x.uid}" type="number" min="0" step="1" bind:value={edit.g}></label>
              <label for="eP-{x.uid}">Petals<input id="eP-{x.uid}" type="number" min="0" step="1" bind:value={edit.petals}></label>
              <span class="flex flex-wrap gap-2.5">
                <button class="btn btn-tiny" type="submit">Save</button>
                <button class="btn btn-tiny btn-danger" type="button" onclick={() => { openId = null; run(x.uid, () => adminClearPlot(x.uid), 'Flower cleared. They can plant a new seed.'); }}>Clear flower</button>
              </span>
            </form>
          {/if}
        </li>
      {/each}
    </ul>

    <p class="{sub} mt-[18px]!">Removing someone deletes their flower and garden record, so they can no longer play. To reset a password or delete a login completely, use the admin script on your computer: <code>npm run admin -- reset-password &lt;username&gt; &lt;new-password&gt;</code> (see README).</p>
  </section>
</div>
