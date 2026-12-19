# Supabase + Vercel setup

## Database

Use a new development Supabase project. Run schema.sql, nearby.sql and relay.sql in the supabase folder in that order, once per new database. Existing production projects that already have these tables should not rerun the setup. Apply future changes as additive migrations.

Copy Project URL and publishable key into .env.local (see .env.example). These public client values are not service-role credentials. RLS restricts saves to their owner. Nearby presence data lives in a private schema; public authenticated RPCs only expose coarse-area matches.

## Auth

In Supabase Authentication > URL Configuration:
- Site URL: your deployed app origin.
- Additional redirect URLs: your actual deployed app and http://localhost:5173 (or Vite's actual origin). Use an explicit list, not unrestricted production wildcards.

### Google login

1. In Google Cloud, set up an OAuth consent screen and Web application OAuth client. Add the deployed app origin and the Supabase dashboard callback URL as an authorized redirect URI (format: https://YOUR_PROJECT_REF.supabase.co/auth/v1/callback).
2. In Authentication > Providers > Google, enable the provider and enter client ID/secret directly in Supabase.
3. For testing-mode Google apps, add authorized test users; publish the consent screen as appropriate before allowing public logins.

Google OAuth and email OTP are alternative login methods, not an extra email factor after Google OAuth. The app does not ask for Gmail inbox access.

### Email verification with OTP

Enable Email provider. In Authentication > Email Templates > Magic Link, use the token variable rather than a magic link:
```html
<h2>Lumiwild verification code</h2>
<p>Your code is {{ .Token }}. Do not share it.</p>
```
The login form uses signInWithOtp and verifyOtp. Configure custom SMTP for public users; the default testing mail service is restricted and rate-limited. Keep SMTP credentials in Supabase only. No OTPs are sent by the app itself.

Test password, Google and OTP login using accounts you control. Check the agreed post-sign-in save sync behavior, and sign out.

## Vercel

Import your fork or linked GitHub repository. Framework: Vite. Install: npm ci. Build: npm run build. Output directory: dist. Node: 24.x recommended.

Add VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY to the intended Vercel environments. Deploy again after updating env vars. For preview builds use a separate project or guest mode. Never expose service_role or private secrets through VITE_ variables. Verify the production site, login and RLS before public release.

## Weather

Open-Meteo provides current modeled weather, not guaranteed street-level observations. No key is necessary under its free non-commercial terms; review service terms and use the appropriate plan for commercial use. Browser permission is required, and denied permissions leave the game functional.

## Card tables and friends

After installing the save, nearby, and relay schemas, run `supabase/cards_social.sql` once. It creates private tables and an authenticated RPC for friend requests, matchmaking, and card moves. Existing saves are unchanged. Use two separate signed-in accounts to verify invitations and turn-taking. Guest users can play against the computer. The online feature requires the same Supabase URL and publishable key as cloud saves.

The database owns shuffled decks and validates turns and legal moves. Only a player's own hand and the opponent's card count are returned. A friend ID is generated when the player first opens Game Center or enables nearby discovery. Nearby discovery requires consent and uses the existing coarse-area presence system.

For the domino table's public chain display, run `supabase/card_board_view.sql` after `cards_social.sql`. It extends the existing private view function with played domino tiles only.

### Existing installations: friend-code fix

If an earlier installation reports `column reference "code" is ambiguous` when sending or accepting a friend request, run `supabase/fix_social_code.sql`. New installations already include the corrected function in `cards_social.sql`. The fix replaces the function without changing saved friends or games.

### Multiplayer UNO

Run `supabase/uno_multiplayer.sql` after `cards_social.sql` for a new installation. Existing installations that ran the earlier multiplayer script can run `supabase/uno_waiting_leave.sql` to enable leaving the waiting room. The multiplayer script already includes that function update. The room supports 2–6 players and validates turns on the server. Notifications and vibration require an open application; browser and device support for vibration varies.

### Timers, reconnect and rematch

Run `supabase/uno_reconnect_timer.sql` once after `uno_multiplayer.sql`. It adds server-owned deadlines, timeout moves and unanimous rematch voting. Timeouts are processed when a client polls the room. Reconnect uses the room ID saved in the same browser and the authenticated account.

### Public UNO matchmaking

Run `supabase/uno_pvp_levels.sql` once after `uno_reconnect_timer.sql`. Public matches pair two authenticated players who selected the same level. Easy, medium and hard allow 90, 60 and 30 seconds per turn respectively. Waiting searches expire after five minutes. Friend rooms remain separate.

### Seedwind friend leaderboard

Run `supabase/runner_leaderboard.sql` after `cards_social.sql`. The private score table has no direct client grants. Authenticated clients use `lumiwild_runner` to submit their current weekly best and read a leaderboard containing only themselves and accepted friends. Anonymous users continue to play Seedwind locally without a leaderboard.
