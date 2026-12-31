# Upgrade an existing deployment
1. Signed in on the live site, use Library > Export backup first.
2. Supabase SQL Editor: run only supabase/migrations/0002_sync.sql, once. Do not rerun 0001.
3. In your clone: `git checkout -b v2`, copy the ZIP contents over it (your .git and .env.local stay).
4. `npm ci && npm test && npm run build`, then `git add -A`, check `git status` shows no .env.local, commit, push.
5. Open a pull request (CI runs, nothing deploys), merge to main to deploy.

Rollback: revert the merge. 0002 only adds things, so the old app keeps working.
