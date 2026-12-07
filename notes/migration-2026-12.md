# agentkit migration, 2026-12

blog moved from a hand-written devcontainer to one rendered by `agentkit`
from `agentkit.toml`, per control's brief-2026-12-06-migrate-hand-moved
(wave 2, repo 2 of 5). Commits `ff9132d` (toml) and `fc3c1a6` (render),
merged as PR #9. `agentkit audit` reported `managed`, clean (jef, host).

## In-container checks (2026-12-07, after the rebuild)

| Check | Result |
|---|---|
| umask | `022`; new file 0644, new directory 0755 |
| wiki | `~/wiki/index.md` reads; `touch ~/wiki/.probe` fails, read-only file system |
| instructions, skills | `~/.claude/CLAUDE.md` and `~/.pi/agent/AGENTS.md` resolve; 7 worker skills for each agent |
| git | `GIT_SSH_COMMAND=/bin/false`, `GIT_ASKPASS=/workspace/.devcontainer/git-askpass.sh`; a dry-run push authenticates over HTTPS; no `ssh`, `scp`, `sftp`, `ssh-agent`, `rsync` |
| outbox, notify-jef, spend.py | `~/outbox` writable (`test -w`, nothing written); `notify-jef --help` runs; `~/tools/spend.py` reads |
| Claude | `claude auth status`: logged in (the `blog-claude-config` volume survived) |
| zola | `zola --version` 0.23.6 (from `.devcontainer/Dockerfile.local`); `zola build --output-dir <tmp>` succeeds |
| repo tests | `REQUIRE_NODE=1 scripts/check` exits 0 (54 + 18 + 15 + 34 tests) |

## Findings

- **Login shell.** `$SHELL` is `/usr/bin/zsh`, but `/etc/passwd` still
  gives vscode `/bin/bash`. Sessions get zsh, so decision 6 holds in
  practice; worth knowing if another repo relies on the passwd entry.
- **uv environment.** agent-base sets `UV_LINK_MODE=copy` and
  `UV_COMPILE_BYTECODE=1` (so dropping them from `remoteEnv` was right),
  and also `UV_PROJECT_ENVIRONMENT=/workspace/.venv`. Nothing here makes a
  `.venv` (the scripts are PEP 723), but one would not be gitignored.
- **Versions now come from agent-base:** uv 0.13.13 (was pinned 0.13.10),
  node 22.23.5, ripgrep 14.1.0 (also in `apt`), ddgr. Only zola is pinned
  by this repo.
- **`main` requires a pull request** for every change (a repository rule),
  besides rejecting force-pushes and deletion. The brief's "lands on
  `main`" became a push to `agent/agentkit-render` and PR #9.
- **Preview port gone.** See below; the preview now runs on the host
  (`notes/post-workflow.md`).

## For agent-kit: port publishing

blog needs `127.0.0.1:1111:1111` for the `zola serve` preview (Zola 0.23
serves live-reload on the same port). No `agentkit.toml` field publishes a
port, so the rendered container has none and the preview has moved to the
host. The ask: a `ports = ["127.0.0.1:1111:1111"]` field, loopback-only,
rendered into `runArgs`. When it exists, blog adds the line and restores
the in-container preview (`backlog.md`).
