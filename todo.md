# todo

Chunk: bring the devcontainer up to the agent-kit/agentd/control pattern
(Claude Code alongside pi), and carry out control's brief
`notes/from-control/brief-2026-11-28-status-and-thermo-path.md`. Single
PR to `main` from branch `agent/devcontainer-claude`.

- [x] **Devcontainer: Claude Code alongside pi** (host session). Dockerfile
  installs Claude Code, pre-creates `~/.claude`, pins the uv image.
  devcontainer.json adds worker skills RO at `~/.claude/skills`, the
  `blog-claude-config` volume, `CLAUDE_CONFIG_DIR`,
  `DISABLE_AUTOUPDATER=1`, and the `~/.claude/CLAUDE.md` link. Adds
  `CLAUDE.md` (imports `AGENTS.md`). AGENTS.md Containment and Modes of
  work describe the Claude login and allow Claude in unsupervised runs.
- [ ] **Verify the rebuilt container** (container session). `which ssh`
  fails; `claude` starts and lists the worker skills; pi still starts;
  `REQUIRE_NODE=1 scripts/check` passes; `zola serve --drafts --interface
  0.0.0.0 -u 127.0.0.1` is reachable at `http://127.0.0.1:1111` on the host.
- [ ] **Brief edits** (container session). `backlog.md` thermo item points
  at `~/lab/archive/thermo/notes/basics-comments.md`. AGENTS.md Status
  refreshed with the `project-summary` skill: PRs #6 and #7 merged, Claude
  in the container, this PR.
- [ ] **close-chunk** (container session). Changelog entry naming
  `brief-2026-11-28-status-and-thermo-path.md` and the devcontainer
  update; the same commit deletes `notes/from-control/` and clears this
  file. Then push `agent/devcontainer-claude`; jef opens and merges the PR.

## Handoff

The host and the container share this checkout (`/workspace` is a bind
mount of `~/projects/blog`), so nothing needs pushing between sessions:
leave `agent/devcontainer-claude` checked out. Run one session at a time.
The branch has no upstream on purpose; push it with
`git push -u origin agent/devcontainer-claude`.

- **2026-11-28, host session (Claude Code, pair):** created the branch
  from `origin/main`; wrote this file; then the devcontainer item
  (ticked in the commit that lands it).
  Checked on the host, since the container can't see `~/lab`:
  `~/lab/thermo` is gone and `~/lab/archive/thermo/notes/basics-comments.md`
  exists, so the brief's path is right.
- **Next, jef on the host:** `devcontainer up --workspace-folder .
  --remove-existing-container`, then
  `devcontainer exec --workspace-folder . claude` once and sign in (the
  login is kept in the `blog-claude-config` volume).
- **Next, container session:** the verify, brief and close-chunk items,
  in that order. Not in scope: moving `git-askpass.sh`, 8g/4 CPUs,
  `agentkit.toml` (all wait for the agentkit render). Two agent-kit gaps
  to raise there, not here: S3's key allowlist lacks `postStartCommand`,
  and no profile/`agentkit.toml` field publishes a port (blog's 1111).
