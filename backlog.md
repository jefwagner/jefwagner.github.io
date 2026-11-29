# Backlog

- Thermo post leftovers (optional review points from
  `~/lab/archive/thermo/notes/basics-comments.md`, now applying to
  `content/posts/thermo/index.md`): drop "(up to a sign)" in the Legendre
  section; name $1/T$ in the reservoir result. jef's prose to write.
- Scrollytelling page template (sticky graphic panel + steps).
- RSS/Atom feed and favicon.
- Single source for vendored versions: KaTeX and Plotly versions are in both
  `templates/base.html` paths and `static/vendor/` dir names; move them to
  `config.toml [extra]` so an upgrade is one edit.
- Styled 404 page (currently Zola's bare default).
- Manual light/dark theme toggle (currently follows the browser). Note:
  Giallo writes `color-scheme: light dark` inline on every `<pre>`, so code
  blocks would ignore a toggle; set `add_color_scheme = false` under
  `[markdown.highlighting]` and drive `color-scheme` from the toggle.
- Publish-readiness check for posts: fail when a non-draft post still has
  a `TODO` title/description/body (found in the go-live dry run: an
  un-drafted scaffold passes every check), and warn when a PR to `main`
  still contains `draft = true` posts (harmless, since drafts aren't built,
  but easy to forget to flip).
- Hero `background-position: center bottom` so very wide screens keep the
  banner's bottom activity strip (or-img-gen finding; cropped at 2560px).
- Per-post hero banners via `from_post` with a fixed setting (or-img-gen).
- agent-kit gaps to raise upstream (not fixable here; found 2026-11-28
  bringing the devcontainer to the agent-kit pattern): S3's key allowlist
  lacks `postStartCommand`, and no profile/`agentkit.toml` field publishes
  a port (blog's 1111). Waits for the agentkit render, as do moving
  `git-askpass.sh`, 8g/4 CPUs and `agentkit.toml`.
