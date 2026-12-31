# FolioTeX
Project library to job-specific LaTeX resumes. Guest mode needs no account.

    npm ci && npm run dev      # open /foliotex/
    npm test                   # unit and integration (LaTeX compile test needs pdflatex)
    bash supabase/tests/run.sh # RLS, needs local PostgreSQL 15+
    npm run e2e                # first: npx playwright install chromium

Try it with `demo/demo-backup.json` (fictional data) via Import backup.
Cloud sync: projects, versions, applications, template. Account deletion via migration 0002.
Not done: shadcn/ui. Upgrading: see docs/UPGRADE.md.
See docs/.
