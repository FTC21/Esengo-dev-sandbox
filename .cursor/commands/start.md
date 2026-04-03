# Start Daily Environment (Morning Routine)
When I type `/start`, execute the following terminal workflow.

1. Run `git checkout main` to ensure I am on the correct base branch.
2. Run `git pull origin main` to pull the latest code.
3. Run `pnpm install` to ensure dependencies are up to date.
4. **Verify database connection:** Run `npx prisma validate`.
   - If it succeeds, proceed to step 5.
   - If it fails with a connection error, check that the `.env` file has the correct `DATABASE_URL` pointing to Supabase Cloud.
5. Open a *second* terminal tab and run `pnpm dev` to start the Next.js frontend.
6. Output exactly: "🚀 Good morning! Code is synced, database is connected, and Next.js is on localhost:3000. What feature are we building today? (I will create your branch)."

---