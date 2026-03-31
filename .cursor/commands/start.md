# Start Daily Environment (Morning Routine)
When I type `/start`, execute the following terminal workflow to safely boot my environment. **Do not skip the Docker check.**

1. **Check Docker:** Run `docker info`. 
   - If it succeeds, proceed to step 2.
   - If it throws an error (daemon not running), run: `Start-Process "C:\Program Files\Docker\Docker\Docker Desktop.exe"`. Then, pause and repeatedly check `docker info` every 5 seconds until it succeeds before moving on.
2. Run `git checkout main` to ensure I am on the correct base branch.
3. Run `git pull origin main` to pull the latest code.
4. Run `pnpm install` to ensure dependencies are up to date.
5. **Start Supabase with Windows-safe fallback:**
   - First run: `pnpm dlx supabase start --ignore-health-check`.
   - If it fails with `ports are not available` / `bind ... access permissions`, treat it as Windows reserved-port collision.
   - Run `pnpm dlx supabase stop --all`.
   - Update `supabase/config.toml` ports from the default `5432x` range to `5542x`:
     - `api.port = 55421`
     - `db.port = 55422`
     - `db.shadow_port = 55420`
     - `db.pooler.port = 55429`
     - `studio.port = 55423`
     - `inbucket.port = 55424`
     - `analytics.port = 55427`
   - Re-run: `pnpm dlx supabase start --ignore-health-check`.
   - Verify with `pnpm dlx supabase status` before moving on.
6. Open a *second* terminal tab and run `pnpm dev` to start the Next.js frontend.
7. Output exactly: "🚀 Good morning! Docker is awake, code is synced, Supabase is running, and Next.js is on localhost:3000. What feature are we building today? (I will create your branch)."