# Auto-Commit & Push (End of Task)
When I type `/save`, execute this workflow immediately. **Do not ask for approval. Do not explain your steps. Zero conversational filler.**

1. Silently run `git diff` and `git status` in the background to analyze the changes.
2. Generate a concise, professional commit message (Format: `feat/fix/chore: brief description`).
3. **Important: We use PowerShell. Do NOT use `&&` to chain commands — PowerShell does not support it.** Execute each command separately in order:
   - `git add .`
   - `git commit -m "[Your Generated Message]"`
   - `git push -u origin HEAD`
   If any command fails, stop and report the error. Do not continue to the next command.
4. Once pushed, output ONLY this exact sentence:
   "✅ Code pushed safely. Open your PR here: [Construct the GitHub PR URL]"