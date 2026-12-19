# Lumiwild 🌱

An original cozy virtual-pet adventure game. Care for a companion, explore four playable worlds, grow a garden, craft items, evolve your pet, and discover nearby companions.

**Play:** https://lumiwild.vercel.app

## Run locally

Requirements: Node.js 22.12+ (24 LTS recommended), npm and Git.

```bash
git clone https://github.com/TuanMudaPrayugo/Lumiwild.git
cd Lumiwild
npm ci
npm run dev
```

Open http://localhost:5173 (or the exact URL printed by Vite). Guest mode works without an external account, database, or API key. Guest saves stay in the browser.

### Optional cloud features

1. Create your own Supabase project. Run `supabase/schema.sql`, then `supabase/nearby.sql` once in its SQL Editor.
2. Copy `.env.example` to `.env.local`, fill in **your project URL and public publishable key**, and restart Vite.
3. Configure Google sign-in, email OTP and redirect URLs using [the Supabase setup guide](docs/SETUP_SUPABASE.md).

Never put service-role keys, database passwords, OAuth client secrets or SMTP credentials in Vite variables or commit them.

## Gameplay

| Expedition | Gameplay |
| --- | --- |
| Berry Trail | Move continuously through a forest, collect berries and avoid moving thorns. |
| Crystal Quest | Collect numbered crystals in sequence and dodge patrolling bats. |
| Moonlake Swim | Swim after moving fish while avoiding whirlpools. |
| Cloud Flight | Fly through the moving clouds and collect stars while avoiding storms. |

All four regular arena expeditions are playable from level 1, including at low energy or while sleeping (starting wakes your pet). Use WASD/arrows, hold the direction buttons, or touch/drag the arena; the timer waits until the first movement. Existing unfinished v2 expeditions can be switched to the new arena; higher levels unlock higher difficulty tiers. Finished expeditions reward XP, coins and materials according to score. Care, walking, talking, training, sleeping, gardening, crafting, quests, and pet evolution are also available.

Cloud sync is optional. Nearby encounters are opt-in coarse-area invitations and accepted virtual play dates, not live GPS tracking. The shared Rune Relay game supports turn-based two-player play with a short polling interval; solo mode also earns server-verified stars. No competitive leaderboard or validated local XP. Real-world weather uses Open-Meteo model estimates with permission; otherwise device time and a fictional sky are used.

## Version 3.2: Seedwind Courier

A separate original endless restoration runner. Enter from Habitat or Ekspedisi:
- Travel across three clearly defined routes through the original winding magical woodland; a single swipe switches one route. No chase.
- Gather three light seeds, then pass through a sanctuary ring while grounded to restore a garden. Each three restored gardens replenishes one protective heart (maximum three).
- Swipe left or right to switch paths, up to jump, down to slide under low branches. Desktop: arrows or WASD (Space also jumps), mouse swipes, or optional on-screen controls. Full viewport play immediately hides the surrounding site UI; the fullscreen icon optionally hides browser chrome.
- Difficulty increases across five distance bands. Speed rises, obstacle spacing shrinks, and advanced routes combine roots, low branches and thorn barriers while retaining a readable reward trail.
- Runs contain leaf coins, rare diamonds and shield pickups alongside light seeds. Collected coins and up to three diamonds are paid into the regular game economy when the run is claimed.
- Wind boosts, moving procedural scenery, four habitats revealed by restoration, speed that increases with distance, pause/resume, fullscreen, personal records, XP/coins/actual garden seeds awarded only after completion and claim.
- The regular economy remains part of the cloud save. Signed-in players can publish their weekly best score to a friend-only leaderboard. Scores are input-validated but originate from the client, so the leaderboard is social rather than an anti-cheat competitive ranking. Existing active runner sessions migrate without losing progress. No third-party game artwork, names, levels, audio or characters are used.
- Magnet flowers attract nearby lane rewards for eight seconds. A daily distance mission rotates between 300, 500 and 700 metres and awards coins, XP and one diamond.
- Achievement cosmetics include three original hoverboards and three accessory states. Local weather adds rain puddles or snowdrifts, while local day, sunset and night alter the trail atmosphere.

## Version 3: living world

- Weather or nighttime missions, distinct from daily quests.
- Personality, permanent branching evolution at level 6, evolution perks, and a collection of four rare creatures.
- Village encounters and cooperative/solo Rune Relay, with server-controlled rounds, answers, turns and idempotent star awards. Verified stars are separate from local XP/coins.

## Test and build

```bash
npm test
npm run build
npm run preview
```

For browser smoke tests, install Playwright Chromium (`npx playwright install chromium`), run the preview server, and in another shell run `npm run test:e2e`. Set BASE_URL for another server or CHROMIUM_PATH for a custom Chromium binary.

## Source layout

```text
src/
  main.js              Application views and actions
  engine.js            Pet simulation, inventory, progression
  game/adventure.js    Independent expedition game state\n  game/seedwind.js     Endless runner simulation and rewards\n  ui/seedwindView.js   Original procedural perspective renderer
  services/            Weather and nearby RPC integrations
  ui/                  Expedition and nearby views
  cloud.js             Optional Supabase browser client
  style.css            Responsive interface
public/                Static assets
supabase/              Database setup SQL
tests/                 Unit tests and browser smoke test
docs/                  Deployment and architecture guides
```

See [contributing](CONTRIBUTING.md) and [architecture](docs/ARCHITECTURE.md). Vercel deploys the linked main branch; preview builds may omit cloud variables to avoid using production player data.

## License

Source is visible for inspection; no open-source redistribution license has been selected by the owner yet. Obtain permission from the owner before redistribution. Contributions are welcome subject to maintainer review.

## Shared world interface and collection

All menus share the habitat frame, HUD and navigation. Use the menu button in the HUD to open rooms and daily activities. Petting, talking, walking and training show distinct animated reactions. Reduced-motion preferences are respected.

The shop includes food, care items, materials and decorations. Crafting consumes the displayed ingredients and, for some recipes, diamonds. New and existing saves receive five starter diamonds once. Claim a daily mission, win an expedition, or reach every third new level to earn one diamond. Winning expeditions also award a regional material. Diamonds are a gameplay currency with no payment integration. Currency and inventory are stored in the existing schema-1 save; the local economy is client-side and is not a verified competitive balance.

For the interface smoke test, run the dev server and then `node tests/world-ui.mjs` with Playwright Chromium installed. Set `CHROMIUM_PATH` or `BASE_URL` when needed.

## Interactive care

The room layout follows the supplied Lumiwild template. In the bathroom, select or drag soap, rub the pet until it foams, then select water and rinse. In the kitchen, select food and drag it to the pet or tap the feeding control three times. Play with the ball, stroke the pet, follow the training arrows, or swipe to walk. The garden supports selecting or dragging tools onto a plot. Keyboard controls are available alongside touch and mouse interactions.

Care progress is temporary and rewards are applied on completion. Existing saves and inventory remain compatible.

## Game Center and friends

Open **Game Center** from the habitat menu or navigation. **Adventure League** contains Seedwind Courier (the full-screen swipe runner), the four movement expeditions, Lantern Trail (a maze), and Bloom Rhythm (a memory sequence). The runner is also linked directly from Ekspedisi.

**UNO & Domino** offers computer opponents at easy, medium, and hard difficulty. UNO uses two-player color/number matching, action cards, wild colors, and a one-card declaration. Domino uses a double-six set, drawing from the stock when blocked and comparing remaining pips if both players pass. Online tables support random matchmaking and invitations to accepted friends. Each table is for two players. Online moves and private hands are handled by Supabase.

Open **Teman** to copy your friend ID, send or answer requests, and invite accepted friends to a table. In **Desa → Taman Teman**, opt in to approximate-area discovery and use **Tambah teman** on a nearby pet. Both players must enable nearby discovery and have a Lumiwild account. Precise coordinates and email addresses are not displayed.

For a new Supabase project, run `supabase/schema.sql`, `supabase/nearby.sql`, `supabase/relay.sql`, then `supabase/cards_social.sql` once in that order. Existing installations with the first three scripts only need the last script. See [setup](docs/SETUP_SUPABASE.md). Do not rerun these scripts on an existing database.

The shared Ekspedisi catalogue also opens Adventure League, UNO & Domino, and Teman. Card tables use a dedicated full-screen layout with colored UNO faces and pip-based domino tiles. For a new database, run `supabase/card_board_view.sql` after `supabase/cards_social.sql` to display the public domino chain.

### Friend invitations
Use Desa or the notification bell to open Teman. Send a friend request by ID or from Taman Teman. After acceptance, the friend appears in the saved list. Choose UNO or Domino, then Undang teman. The recipient can accept or decline from the notification bell. In-app notifications refresh while the app is open and visible.

### Multiplayer UNO
Invite up to five accepted friends to a room for 2–6 players. Invitees receive an in-app notification and join the waiting room. The host starts when at least two players have joined. Turn indicators and a victory celebration appear at the table. Turn vibration uses the browser's vibration API when supported and permitted. The Teman menu replaces Desa in navigation.

### UNO reconnect and timed rounds
Online UNO rooms restore after sign-in on the same browser. Hosts select a 30–120 second turn limit. When a turn expires, the server plays one turn for that seat on the next room poll. Players can vote for a rematch after a result. A new deal starts when everyone votes. Card actions and timeouts appear on the table.

### Public UNO matches

Open Game Center → UNO & Domino → UNO → Lawan pemain online. Choose Mudah, Sedang or Sulit to match with a real player searching at the same level. The levels give both players 90, 60 or 30 seconds per turn. Searching can be cancelled and expires after five minutes. Computer difficulty and friend invitations remain available separately. See `docs/SETUP_SUPABASE.md` for the migration.
