# Basil Garden

A little shared flower garden for you and your friends. Each person logs in with a username, plants one flower, waters it once a day and taps it to tend it. Every flower grows in real time, and the garden shows everyone's flowers together in one bed. One keeper (admin) account looks after everyone else.

Built with Svelte 5, Vite, Tailwind CSS 4 and Firebase (Authentication and Cloud Firestore).

## How it plays

- **Log in with a username and password.** No email is needed. Your flower follows you to any device you log in on.
- **Plant**: pick a flower and name it. Eleven are free from the start: sunflower, tulip, gardenia, lily, forget-me-not and daisy, plus the OMORI friends' flowers (white tulip, lily of the valley, gladiolus, rose and cactus). **Publish the updated [firestore.rules](firestore.rules)** (`npm run deploy`) before anyone plants one.
- **Flowers grow slowly, in real time.** A flower only grows while it's watered, about one step every hour. Clicking doesn't make it grow faster. Watered every day, a flower sprouts in 6 hours, becomes a seedling after about a day, a bud after 3 to 4 days, **blooms after about a week** and reaches full bloom after about 10 days. After that it grows an extra blossom every 3 days, up to 4.
- **Water once a day**: each watering keeps the flower growing for 30 hours and gives petals. Water on back-to-back days to build a streak for more petals. A flower that misses its water droops and stops growing until it's watered again. It never dies.
- **Tap to tend**: each tap earns petals. Spend them on upgrades, each with a level limit: a petal basket (more petals per tap), a sunny windowsill (10% faster growth per level, up to 50%) and humming while you water (water lasts 6 hours longer per level).
- **Happy taps**: a flower enjoys about 40 taps at a time, and one comes back every 5 minutes (full again in about 3 hours). Once they're used up the flower is content, and a tap brings just 1 petal until it misses you. Bees and garden events don't use them.
- **Press and replant**: once a flower reaches full bloom you can press it into your **herbarium**, an album of every flower you've grown that stays with you for good. Pressing gives **seeds**: 3 for full bloom, plus 1 for each extra blossom, 1 for every 2 traits, 2 for Prismatic, 2 for a kind you've never pressed before, and 1 for every 400 spare petals (up to 5). Petals and petal upgrades start over with each new flower, and replanting keeps your watering streak.
- **Seeds** buy perks that every later flower keeps: Deep roots (+10 happy taps), Seed purse (new flowers start with 60 more petals), Green thumb (new flowers start 12 hours grown) and Heirloom (carry one trait, or two, from the flower you just pressed). They also unlock two more flowers: lavender and moonflower. All of this is stored inside the flower's `up` field. The only rule change is the new kinds, so **publish the updated [firestore.rules](firestore.rules)** (`npm run deploy`) before anyone plants one.
- **The garden**: one open field with everyone's flowers planted in it, live. Click a flower to visit it (or yours to tend it). Send love to each friend once a day. Each bit of love makes their flower grow 10% faster that day, up to 50%.
- Even with every upgrade and lots of love, a flower still takes about 4 days to reach full bloom.

## Garden events

Weather comes often and doesn't last long: an event about every 23 minutes on average, most lasting 5 minutes. Everyone sees it at the same moment: the schedule is worked out from the clock, so no server is needed. The pill next to the title shows what's happening and how long is left, or what's coming next. The keeper can also start one for everyone from the Keeper page.

- **Spring rain**: flowers grow 4× as fast, even when thirsty.
- **Petal wind**: every tap brings double petals.
- **Butterfly visit**: a petal every 20 seconds.
- **Starfall** (rare, 3 min): each tap has a 1 in 5 chance of 5 bonus petals.
- **Moonlit night**: night dew adds an hour of water every minute.
- **Bee hum**: the bees give your flower a free tap every 6 seconds.
- **Snowfall**: tap quickly to roll a snowball. Each tap in a row (within 1.5 s) brings 1 more petal than the last, up to +8. Snow comes three times as often in December, January and February.
- **Rainbow** (rare, 3 min): your flower might catch *any* weather trait it's missing, not just the rainbow's own.
- **Northern lights** (rare, 4 min): every tap brings 1 extra petal for each mutation your flower has.

**Weather traits.** For each full minute you're here during an event, your flower (sprout or older) has a small chance to catch that event's trait for good. Stay for a whole event and that's about a 1 in 4 chance.

| Event | Trait | Looks like | Bonus |
|---|---|---|---|
| Spring rain | Dewy | beads of rain on its petals | water lasts 4 hours longer |
| Petal wind | Breezy | petals drifting on a breeze of their own | +1 petal per tap |
| Butterfly visit | Pollinated | golden pollen and a butterfly that stayed | grows 10% faster |
| Starfall | Starlit | a soft golden glow and a few stars | +2 petals per tap |
| Moonlit night | Moonlit | a pale crescent moon resting behind it | +8 petals each watering |
| Bee hum | Honeyed | drops of honey and a sleepy bee | 1 in 10 taps brings 5 extra |
| Snowfall | Snowy | a little cap of snow that never melts | +1 petal per tap, water lasts 2 hours longer |
| Rainbow | Iridescent | petals with a shifting rainbow sheen | 1 in 20 taps brings 12 extra |
| Northern lights | Auroral | ribbons of green and violet light | grows 15% faster |

A flower with the first six (the garden weather) turns **Prismatic**: a rainbow halo and double petals for every tap. The three rarer skies' traits are extra and Prismatic doesn't need them, so adding new weather never takes Prismatic away.

**Fusions.** A flower with both halves can fuse them during either half's event: Frosted (Dewy + Moonlit), Blossoming (Breezy + Pollinated), Celestial (Starlit + Moonlit), Gilded (Pollinated + Honeyed), Crystalline (Snowy + Starlit), Cosy (Snowy + Honeyed) and Radiant (Iridescent + Auroral).

**Rare mutations** need no event: Golden (1 in 3,000 on any tap) and Twilight (1 in 30 on each watering). Frostbloom turns the whole flower to pale blue ice, and only happens during Snowfall (1 in 250 taps).

Traits show next to your flower's name and on its name tag in the garden field. Replanting starts the collection over. Traits are stored inside the flower's `up` field, so they need no change to the security rules.

An event only helps a flower while its keeper has the garden open. Friends who are here get a green dot on their name tag, and their flowers show the event. This uses a small `presence` collection, so **publish the updated [firestore.rules](firestore.rules)** (`npm run deploy`, or paste them into the console). Until then everything else works, but friends never show as here.

## The keeper (admin)

The keeper sees a **Keeper** page with:

- **Sign-up switch**: open, so anyone with the link can make an account, or closed, so only the keeper can.
- **Make an account**: create a username and password for a friend, as a player or as another keeper.
- **People**: everyone's account and flower, with buttons to edit a flower (name, growth, petals), water it, clear it so they can replant, pause or unpause the account, make someone a keeper or a player, and remove someone from the garden.

Two jobs need full access to Firebase, so they run from the admin script on your computer instead of the website: **resetting a password** and **deleting a login completely**. See [Admin script](#admin-script).

## Run it on your computer

You need [Node.js](https://nodejs.org) 20 or newer.

```bash
npm install
npm run dev
```

Open the address it prints (usually <http://localhost:5173>).

With no Firebase keys, the site runs as a **local demo**: everything is saved in that browser only. It comes with sample accounts: `admin` / `garden` (the keeper) and `mika`, `ren`, `ana`, `jo`, each with the password `flower`. To start the demo over, clear the site's data in your browser.

## Set up Firebase (free, about 15 minutes)

1. **Create a project.** Go to <https://console.firebase.google.com>, click **Create a project** and finish the wizard. You can turn Analytics off.
2. **Turn on username login.** Go to **Build → Authentication → Get started → Sign-in method**, choose **Email/Password**, switch on the first toggle and click **Save**. The site turns each username into a hidden address like `mika@users.basilgarden.invalid`. No emails are ever sent.
3. **Create the database.** Go to **Build → Firestore Database → Create database**, pick a location and choose **Start in production mode**.
4. **Add your web keys.** In **Project settings → General → Your apps**, click the web icon `</>` and register an app. Copy `.env.example` to a new file called `.env` and fill in the values from the `firebaseConfig` block. These keys are meant to be public. The security rules are what protect the data.
5. **Get an admin key for the script.** In **Project settings → Service accounts**, click **Generate new private key** and save the file as `service-account.json` in this folder. **Keep this file private.** It's already in `.gitignore`, so never upload or share it.
6. **Publish the security rules.** Either paste [firestore.rules](firestore.rules) into **Firestore Database → Rules** and click **Publish**, or use the Firebase CLI (see step 8).
7. **Seed the garden** with your keeper account:

   ```bash
   npm run seed -- --admin yourname --password your-secret-password
   ```

   This creates the settings document (sign-up open) and your keeper account. Add `--samples` to also create four sample players with flowers. Their passwords are printed once, and you can delete them later. Add `--closed` to start with sign-up closed.
8. **Put it online.** Pick one:
   - **Firebase Hosting**, which deploys the site and the rules together: run `npm install -g firebase-tools`, then `firebase login` and `firebase use --add` (choose your project). After that, `npm run deploy` builds the site and uploads it with the rules.
   - **Netlify Drop**: run `npm run build`, then drag the `dist` folder onto <https://app.netlify.com/drop>.
   - Any static host works. Upload the contents of `dist` after `npm run build`.
9. **Share the link.** Friends sign up with a username, or, if sign-up is closed, you make their accounts on the Keeper page.

## Admin script

Run these from the project folder. They need `service-account.json` (step 5).

```bash
npm run seed  -- --admin <username> --password <password> [--samples] [--closed]
npm run admin -- create-user <username> <password> [--keeper]
npm run admin -- reset-password <username> <new-password>
npm run admin -- set-role <username> keeper|player
npm run admin -- pause <username>
npm run admin -- unpause <username>
npm run admin -- delete-user <username>     # login, flower and love, all gone
npm run admin -- signup open|closed
npm run admin -- list
```

## Good to know

- **Usernames** are 3 to 16 characters long and use lowercase letters, numbers or `_`. They can't be changed later, because they're tied to the login.
- **Forgotten passwords** can't be reset by email, because there are no emails. The keeper resets them with `reset-password`.
- **Paused accounts** can log in but see a resting message and can't play. Their flower stays in the database but is hidden from the garden while they're paused.
- **Removing someone** on the Keeper page deletes their flower and garden record. Their login still exists, but it can't do anything. Use `delete-user` to remove the login too.
- **Fair play**: the rules stop anyone from changing someone else's flower or making themselves a keeper. A determined player could still edit their own numbers. It's a garden, not a leaderboard.
- **The sky follows the clock**: the backdrop's sky follows each visitor's own local time through the whole day: a pink dawn, a blue noon, a golden hour, a sunset, a violet dusk, and a night with the Milky Way and the moon in its real phase. The sun and moon cross the sky, the clouds catch their light, and the garden below is tinted to match. Night lights (stars, fireflies) come out after dark by the clock. Cards and text still follow each device's light or dark setting.
- **Preview other hours**: add `?sky=18.5` to the address to hold the sky at that hour (here 6:30 in the evening), or `?sky=lapse` to watch a whole day pass in about a minute and a half. Put it before any `#/…`, for example `http://localhost:5173/?sky=lapse#/garden`.
- **If you change the username domain** in `src/lib/username.js`, change it in `firestore.rules` too.

## Project layout

```
index.html                 page shell (Vite entry)
src/main.js                starts the Svelte app
src/App.svelte             screens: login, plant, my flower, garden, keeper, credits
src/components/            Header, Login, PlantForm, MyFlower, Garden, Admin, Credits, Notice, Scene (the backdrop)
src/lib/store.svelte.js    shared state, saving, login and keeper actions
src/lib/game.js            growth rules, stages, upgrades
src/lib/art.js             painted flower drawings (SVG)
src/lib/scene.js           the backdrop, painted with brushstrokes on canvas: the sky through the day, the garden, the lawn tile
src/lib/username.js        username rules and the hidden-address mapping
src/lib/backend/           firebase.js (real) and demo.js (local demo)
src/app.css                Tailwind setup: theme tokens (colours, fonts, shadows, animations), base styles and a few shared classes (.card-paper, .btn, .tool, .pop)
src/lib/ui.js              Tailwind class lists shared by the flower screens
(styling)                  utility classes in each component's markup
scripts/admin.mjs          seeding and account jobs (firebase-admin)
firestore.rules            database security rules
firebase.json              Firebase Hosting and rules config
```

Basil Garden is a fan project inspired by the mood of OMORI. It isn't affiliated with OMOCAT and uses no assets from the game. See the Credits page in the site.
