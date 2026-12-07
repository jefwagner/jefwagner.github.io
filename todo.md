# todo

Session goal: migrate blog to an agentkit-rendered devcontainer, per
`notes/from-control/brief-2026-12-06-migrate-hand-moved.md` (wave 2,
repo 2 of 5). All commits land on `main`; confirm each push in its turn.

- [x] Settle `agentkit.toml` against the brief's decision 1 (project;
      pi + claude; unsupervised; no extras; common limits), so jef can
      run `agentkit render --adopt-existing`. The commit message gives
      each of import's not-mapped items a reason:
      - `apt ripgrep`: covered by the base, or added to `apt`;
      - the 13 Dockerfile lines: zola goes to `Dockerfile.local`
        (item 2); uv, node, pi/claude and the config dirs come from the
        base;
      - `SHELL=/bin/bash`: dropped (decision 6, zsh);
      - `UV_COMPILE_BYTECODE` / `UV_LINK_MODE`: base, or dropped;
      - `--memory=4g` / `--cpus=2`: dropped for common's 8g / 4
        (decision 2);
      - `-p 127.0.0.1:1111:1111`: dropped, a known gap until agent-kit
        can publish ports;
      - the placeholder-PAT `touch` in `initializeCommand`: rendered, or
        dropped with a reason.
- [x] Commit the rendered `.devcontainer/`, reviewed with jef against
      Outcome 2, so blog is `managed` and clean in `agentkit audit`. The
      same commit:
      - `Dockerfile.local` with the pinned zola (same version and sha256
        as CI);
      - the root `git-askpass.sh` deleted;
      - `.pi-sessions/` in `.gitignore`;
      - `AGENTS.md` layout and Containment updated (`.devcontainer/` is
        generated, askpass path, 8g/4, zsh, no published port);
      - **preview moves to the host:** `notes/post-workflow.md` and
        `AGENTS.md`'s build commands say jef runs `zola serve` on the
        host, outside the container, until agent-kit can publish ports;
      - the backlog's agent-kit item reduced to what's still open (port
        publishing).

      Push with `GIT_ASKPASS=/workspace/.devcontainer/git-askpass.sh`.
- [ ] After jef's rebuild, run the brief's Outcome 4 checks from inside
      (umask, wiki read-only, links, git over HTTPS only, outbox and
      notify-jef, spend.py, Claude signed in, `zola --version` is
      0.23.6, `zola build --output-dir <tmpdir>`,
      `REQUIRE_NODE=1 scripts/check`). Record them in
      `notes/migration-2026-12.md`, with wording jef can pass to
      agent-kit about port publishing.
- [ ] Close with `close-chunk`: a changelog entry naming the brief,
      `notes/from-control/` deleted in the same commit, and the Status
      line refreshed. Then push.
