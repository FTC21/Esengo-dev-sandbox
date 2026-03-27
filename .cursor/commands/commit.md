# Auto-Commit & Push (End of Task)
Execute the following workflow to safely push code for validation:
1. Run `git status` and `git diff` to analyze exactly what code I just changed.
2. Generate a concise, professional commit message based on the diff (Format: 'feat/fix/chore: description'). Do not execute the commit yet.
3. Show me the proposed commit message and ask for my approval.
4. Upon my approval, run: `git add .`, then `git commit -m "[Generated Message]"`, then `git push -u origin HEAD`.
5. Finally, output the GitHub URL to open a Pull Request.