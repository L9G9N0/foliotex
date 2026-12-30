# FolioTeX plan
- [x] 1. Core: LaTeX escaping, template insertion, ranking, unit tests
- [x] 2. Guest mode: Vite + React + Tailwind/shadcn, IndexedDB project library, JSON backup
- [~] 3. Builder done; application tracker and syntax highlighting pending
- [~] 4. Schema, RLS, OAuth, guest project migration; cloud sync of versions/templates pending; untested on real Supabase
- [~] 5. Evaluations, e2e, CI, docs done; application tracker pending

## Dependencies
Phases 2-3 need no account. Phase 4 needs your Supabase project and GitHub OAuth app. Deploy needs your GitHub repo.

## Known limits (phase 1)
Comment detection does not understand verbatim blocks. The skill list is small. Projects heading must be literally "Projects".
