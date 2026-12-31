# Upgrade an existing deployment to V3 (same repository, same Supabase project)
1. On the live site: Library > Export backup. Copy your LaTeX template somewhere safe too.
2. In your clone: `git checkout -b v3` (from main), then `unzip -o foliotex-final-v3.zip -d .`
3. `npm ci && npm test && npm run build && git add -A`. Check `git status` shows no .env.local. Commit, push, open a pull request.
4. Wait for green GitHub Actions.
5. Supabase SQL Editor: run supabase/migrations/0002_sync.sql. Safe even if you ran the V2 copy. Never rerun 0001.
6. Merge into main. This deploys.
7. Verify with two accounts: sync, isolation, template switching, export and restore.

Template note: the old single browser template is treated as the guest template. Signed-in users without an
account template start from the default; paste yours and click "Save template to account".
Rollback: revert the merge. 0002 only adds, so the old app keeps working.
