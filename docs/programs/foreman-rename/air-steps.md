# MacBook Air steps for the 3.0.3 rename

Run these in a Claude Code session on the MacBook Air, in a folder other than the kit. Close every other session that runs in `~/mithtech-kit` first.

1. The kit lives only in the coding folder (owner, 2026-12-20). Move it there, with no copy or link left in the home folder:
   `mv ~/mithtech-kit <coding folder>/foreman`. If the coding folder already holds a clone, keep one: check that the other has nothing unpushed or unsaved, then move it to the Trash.
2. Point the remotes at the new names. Run `git -C <coding folder>/foreman remote -v` first, then for each remote:
   `git -C <coding folder>/foreman remote set-url origin https://git.po5.in/mithtech/foreman.git`
   A GitHub remote becomes `https://github.com/Mithtech-Bengaluru/foreman.git` or `https://github.com/suparikoli/foreman.git`.
3. Update and install: `git -C <coding folder>/foreman pull --ff-only`, then `node <coding folder>/foreman/kit/install.mjs`. Check with `--doctor`.
4. The GitHub sync job runs `~/.local/bin/kit-github-sync`, a copy of `maint/github-sync.sh`. Copy the new script over it:
   `cp <coding folder>/foreman/maint/github-sync.sh ~/.local/bin/kit-github-sync`
   Its defaults now name `mithtech/foreman` and `Mithtech-Bengaluru/foreman`. The old addresses redirect, so the job keeps working until this step.
5. Any other folder of the kit on the Air (for example a coding-folder clone): repeat steps 1 and 2 for it.
6. In the Claude app, Settings > Your Claude > Instructions: change `mithtech/mithtech-claude-kit` to `mithtech/foreman` and the folder to `<coding folder>/foreman`. This page is shared by all computers, so do it once.
