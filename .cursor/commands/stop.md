# Safe Shutdown (End of Day)
When I type `/stop`, execute the following workflow to gracefully power down my local environment. Zero conversational filler, except for the explicit confirmation prompt in step 3.

1. Run `pnpm dlx supabase stop` in the terminal to safely halt the database containers. Wait for this process to complete to ensure no data is corrupted.
2. Safely stop the Next.js server by running this exact PowerShell command:
   `$p = Get-NetTCPConnection -LocalPort 3000 -ErrorAction SilentlyContinue; if ($p) { $proc = Get-Process -Id $p.OwningProcess; if ($proc.Name -match 'node') { Stop-Process -Id $p.OwningProcess -Force; Write-Host 'Next.js safely terminated.' } else { Write-Host 'Warning: Port 3000 is used by a non-Node application. Left intact.' } }`
3. **STOP AND ASK ME:** "Do you want me to terminate Docker Desktop as well? (Yes/No)"
   *You must halt execution here and wait for my reply before proceeding to step 4 or 5.*
4. If I reply **Yes**: 
   Run `Stop-Process -Name "Docker Desktop" -Force -ErrorAction SilentlyContinue` in the terminal to close the Docker application.
   Then output exactly: "🛑 Environment and Docker safely powered down. Great work today, go get some rest!"
5. If I reply **No** (or anything else):
   Output exactly: "🛑 Environment safely powered down. Docker has been left running. Great work today, go get some rest!"