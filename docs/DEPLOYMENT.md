1. Push to a GitHub repo named foliotex (branch main). Settings > Pages > Source: GitHub Actions.
2. Settings > Secrets and variables > Actions > Variables: VITE_SUPABASE_URL, VITE_SUPABASE_PUBLISHABLE_KEY (optional).
3. Supabase: run the migration, enable GitHub provider, add https://USERNAME.github.io/foliotex/ to redirect URLs.
Never add a service-role key or OAuth secret to the repo or frontend.

Upgrading an existing deployment (includes migration 0002): see UPGRADE.md.
