# Start Daily Environment (Morning Routine)
When I type `/start`, execute the following terminal workflow to safely boot my environment. **Do not skip the Docker check.**

1. **Check Docker:** Run `docker info`. 
   - If it succeeds, proceed to step 2.
   - If it throws an error (daemon not running), run: `Start-Process "C:\Program Files\Docker\Docker\Docker Desktop.exe"`. Then, pause and repeatedly check `docker info` every 5 seconds until it succeeds before moving on.
2. Run `git checkout main` to ensure I am on the correct base branch.
3. Run `git pull origin main` to pull the latest code.
4. Run `pnpm install` to ensure dependencies are up to date.
5. Run `pnpm dlx supabase start --ignore-health-check` to boot up the local database containers.
6. Open a *second* terminal tab and run `pnpm dev` to start the Next.js frontend.
7. Output exactly: "🚀 Good morning! Docker is awake, code is synced, Supabase is running, and Next.js is on localhost:3000. What feature are we building today? (I will create your branch)."