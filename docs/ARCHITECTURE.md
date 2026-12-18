# Architecture

Lumiwild is a Vite browser app with optional Supabase Auth and PostgreSQL. All game state is serializable and guest saves use local storage. Signed-in saves synchronize via owner-only RLS and a revision-checked update. Existing schema-1 saves remain supported, including older unfinished expeditions.

- engine.js owns pet needs, level, XP, inventory and wallet.
- game/adventure.js provides pure state functions for trail, memory, timing and lane games. Input, elapsed time, score, life count and rewards are separate from rendering.
- Weather is opt-in. The app rounds client coordinates to a 0.05-degree grid for weather requests and does not store actual coordinates. The device timezone is the default; an explicit location lookup can supply the location timezone.
- Nearby discovery is opt-in. A 0.2-degree grid is used to match coarse areas, not calculate an exact distance. Only a pet's nickname, kind, level and invitation handle are exposed in that area. Presence expires after five minutes; invitations require an acceptance and are rate-limited. No physical meetup, address or realtime GPS sharing is implemented.
- SQL functions enforce authentication and active same-area membership. Private tables deny direct client reads. No anonymous player directory.
- Current game economy and XP are evaluated client-side; not suitable for competitive rankings or real-money transactions without server-side validation. Future synchronized multiplayer and server-authoritative rewards need additional work.

## Roadmap

Weather-specific quests, co-operative expeditions, greater pet personality diversity, accessibility and localization, cosmetics, and server-validated progression. Review provider limits, privacy, moderation, and abuse prevention before public multiplayer growth.
