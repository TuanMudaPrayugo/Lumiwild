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
| Berry Trail | Navigate a grid, collect berries and avoid thorns (keyboard or touch). |
| Crystal Echo | Remember and repeat a pattern of crystals. |
| Moonlake Fishing | Time the cast within the green target. |
| Cloud Run | Choose star-filled flight lanes and avoid storm clouds. |

All four are playable from level 1; higher levels unlock higher difficulty tiers. Finished expeditions reward XP, coins and materials according to score. Care, walking, talking, training, sleeping, gardening, crafting, quests, and pet evolution are also available.

Cloud sync is optional. Nearby encounters are opt-in coarse-area invitations and accepted virtual play dates, not live GPS tracking or realtime shared-world multiplayer. Real-world weather uses Open-Meteo model estimates with permission; otherwise device time and a fictional sky are used.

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
  game/adventure.js    Independent expedition game state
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
