# Check your work
- Install: `npm ci` (use npm; `bun.lockb` is not kept up to date)
- Before calling anything done: `npm run typecheck && npm run lint && npm run build`. There are no tests.
- Lint shows 7 "fast refresh" warnings in `src/components/ui/`. They are known; errors are not.
- For anything people will see, look at a screenshot at phone and computer width.

# Publishing
- Merging to `main` publishes the live site within minutes. Work on a branch, open a pull request, and wait for Steve's clear yes before merging. Each post needs its own yes.
- Automated checks of the live site can get a 403 page from Vercel's bot check. That is not a site bug.
- This repo is public. Keep private details about Steve and the people around Steve out of code, posts and commit messages.

# Decisions
- No em dashes in anything public, and no "--" in their place. Rewrite the sentence. The build checks posts; page text is up to you.
- Steve chose cream and near-black with no accent color. Don't add one.
