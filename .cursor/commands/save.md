# Auto-Commit & Push (End of Task)
When I type `/commit`, execute this workflow immediately. **Do not ask for approval. Do not explain your steps. Zero conversational filler.**

1. Silently run `git diff` and `git status` in the background to analyze the changes.
2. Generate a concise, professional commit message (Format: `feat/fix/chore: brief description`).
3. Immediately execute this exact chain in the terminal: 
   `git add . && git commit -m "[Your Generated Message]" && git push -u origin HEAD`
4. Once pushed, output ONLY this exact sentence:
   "✅ Code pushed safely. Open your PR here: [Construct the GitHub PR URL]"