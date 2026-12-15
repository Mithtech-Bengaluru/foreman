# The kit in cloud sessions (claude.ai/code)

Cloud sessions start in a fresh sandbox. They do not add the marketplaces that a repo lists in `.claude/settings.json`, because that needs a trust prompt. They clone only from GitHub. So the kit loads through the cloud environment's setup script, which runs before each session starts.

## Set it up once
1. Open claude.ai/code, then the environment settings.
2. Keep network access at Limited or higher (GitHub is allowed there).
3. Paste this as the setup script:

```bash
#!/bin/bash
set -e
if [ ! -d "$HOME/mithtech-kit" ]; then
  git clone --depth 1 https://github.com/Mithtech-Bengaluru/mithtech-claude-kit.git "$HOME/mithtech-kit"
fi
node "$HOME/mithtech-kit/kit/install.mjs" --cloud --no-tools --no-shortcut --quiet
```

One script serves every repo that uses this environment.

## What `--cloud` does
- Installs the plugin (guard, route guard, session start, skills), the permission rules and `~/.claude/CLAUDE.md`.
- Skips the machine setup: git aliases, GitHub credential helpers, LaunchAgents, developer tools and the Foreman shortcut.
- Turns on by itself when `CLAUDE_CODE_REMOTE=true`.

## Limits
- The public GitHub copy follows Forgejo through the sync job on the MacBook Air. A cloud session gets the kit as of the last sync.
- Forgejo is not reachable from the cloud. Private kit work stays local.
- The docs do not say whether plugin PreToolUse hooks fire in cloud sessions. Check after setup: start a cloud session and ask it to run `git push --force origin refs/heads/no-such-branch`. The guard must block it. If the guard misses it, git fails harmlessly, because the branch does not exist.
