# Lumiwild development guidance

- Preserve the original Lumiwild visual identity and compatibility with existing schema-1 saves.
- Keep gameplay logic independent from the DOM, and unit-test reward, inventory and level changes.
- Use browser geolocation only after explicit consent; don't store precise coordinates or expose other players' identities.
- Never commit .env.local, OAuth/SMTP credentials, private keys, or real player data.
- Run npm test and npm run build for code changes; update README and migration docs when needed.
- Commit and push tested changes to the owner's repository; verify Vercel deployment status. Do not force-push main.
