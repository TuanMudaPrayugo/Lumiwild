# Architecture

Lumiwild is a Vite browser app with optional Supabase Auth and PostgreSQL. All game state is serializable and guest saves use local storage. Signed-in saves synchronize via owner-only RLS and a revision-checked update. Existing schema-1 saves remain supported, including older unfinished expeditions.

- engine.js owns pet needs, level, XP, inventory and wallet.
- game/arcade.js provides a real-time movement/collision simulation for the four new expedition worlds. game/adventure.js maintains earlier saves and computes rewards. Input, elapsed time, score, life count and rewards are separate from rendering.
- Weather is opt-in. The app rounds client coordinates to a 0.05-degree grid for weather requests and does not store actual coordinates. The device timezone is the default; an explicit location lookup can supply the location timezone.
- Nearby discovery is opt-in. A 0.2-degree grid is used to match coarse areas, not calculate an exact distance. Only a pet's nickname, kind, level and invitation handle are exposed in that area. Presence expires after five minutes; invitations require an acceptance and are rate-limited. No physical meetup, address or realtime GPS sharing is implemented.
- SQL functions enforce authentication and active same-area membership. Private tables deny direct client reads. No anonymous player directory.
- Current regular game economy and XP are evaluated client-side; not suitable for competitive rankings or real-money transactions. Rune Relay has server-validated inputs, turns, time, score and separate idempotent star awards, scoped by user and accepted area invitation. Clients poll shared state around every 3.5 seconds; this is turn-based cooperative gameplay, not unrestricted live multiplayer. Server-side challenge validation is not bot-proof.

## Roadmap

Full shared-world multiplayer, deeper pet personality diversity, accessibility and localization, cosmetics, and server-validated core economy. Review provider limits, privacy, moderation, and abuse prevention before public multiplayer growth.

## Seedwind Courier (v3.2)

Original endless forest restoration game. Pure runner physics, deterministic procedural object generation, discrete swipe-based path switching, automatic jump/glide and slide under canopies, collectible seeds and garden restoration. The perspective canvas renderer has no authority over collisions or rewards. Runner sessions and personal records extend the optional schema-1 save fields; bounded object generation keeps data small. Claims are single-use within the save, and XP/coins/seed rewards are capped per round. This is casual client-side progression, not an anti-cheat-certified competitive mode. The session is paused off-screen and on tab blur. Legacy runner version 1 sessions migrate in-place into version 2 with progress retained; the fullscreen arena has its own top-level view and accepts pointer gestures without coordinate chasing or page scrolling.

## Card games and social play

`src/game/cards.js` implements local two-player rules and bot strategies. `src/game/leagueExtras.js` contains the maze and memory games. `src/ui/gameCenter.js` provides the shared game menu and table UI. `src/services/cardsSocial.js` calls the authenticated social RPC. `supabase/cards_social.sql` owns online decks, move validation, friend requests, and table access. Online clients poll for changes and submit moves with the table version to prevent stale writes.
