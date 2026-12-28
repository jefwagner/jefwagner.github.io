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
- agent-kit gap, to raise upstream: no `agentkit.toml` field publishes a
  port, so the rendered container has no 1111 and the preview runs on the
  host (`notes/post-workflow.md`). When agent-kit gains one, publish
  127.0.0.1:1111 again and restore the in-container preview.
- Color post leftovers: the optional review points in
  `content/posts/color/index-comments.md` (jef's prose to write), and
  comparing a few cone values with cvrl.org, which the container could not
  reach (`notes/color-data.md`).
- Share the widget page code: `weld-page.js` and `color-page.js` both carry
  theme reading and a resizing canvas. Move that to `static/` if a third post
  needs it.
- Install `gh` in the agent container, so agents can open the PRs that
  `main` requires (raise with agent-kit; the PAT would also need pull-request
  access).
