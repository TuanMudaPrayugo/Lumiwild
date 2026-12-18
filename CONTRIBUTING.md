# Contributing to Lumiwild

1. Fork the repository or create a feature branch if you have write access.
2. Follow the local setup in README. Use guest mode or a separate Supabase project for testing.
3. Keep changes focused and update unit tests and relevant setup documentation.
4. Run `npm test` and `npm run build`; run browser tests when possible.
5. Commit and push your branch, then open a pull request to main with a description, screenshots for UI changes and test evidence.
6. Do not commit credentials, production saves, location coordinates, generated dist, or node_modules.

Database changes should be reviewed and deployed through new migration files, not by dropping or resetting a live database. Keep existing saves compatible. Do not reuse copyrighted commercial game assets.

Maintainers: push every verified change to GitHub and verify the corresponding Vercel build. Use a feature branch and PR for larger changes; avoid force-pushing main.
