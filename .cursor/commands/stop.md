# Safe Shutdown (End of Day)
When I type `/stop`, execute the following workflow to gracefully power down my local environment. Zero conversational filler.

1. Safely stop the Next.js server by running this exact PowerShell command:
   `$p = Get-NetTCPConnection -LocalPort 3000 -ErrorAction SilentlyContinue; if ($p) { $proc = Get-Process -Id $p.OwningProcess; if ($proc.Name -match 'node') { Stop-Process -Id $p.OwningProcess -Force; Write-Host 'Next.js safely terminated.' } else { Write-Host 'Warning: Port 3000 is used by a non-Node application. Left intact.' } }`
2. Output exactly: "🛑 Next.js safely powered down. Database is on Supabase Cloud — no local shutdown needed. Great work today, go get some rest!"