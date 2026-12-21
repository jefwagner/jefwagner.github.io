"""Build checks for the Zola site.

Run from anywhere with:  python3 tests/check_site.py

Stdlib only. Builds into temporary directories, so the repo's public/ is
never touched, and fixture posts are never written into the repo.
"""

import hashlib
import os
import re
import shutil
import subprocess
import tempfile
import unittest
from pathlib import Path

REPO = Path(__file__).resolve().parent.parent
PLACEHOLDER = "TODO: jef writes this"


def find_zola():
    found = shutil.which("zola")
    if found:
        return found
    fallback = Path.home() / ".cargo" / "bin" / "zola"
    if fallback.exists():
        return str(fallback)
    raise RuntimeError("zola not found on PATH or in ~/.cargo/bin")


ZOLA = find_zola()


def build(site_dir, out_dir, drafts=False):
    """Run `zola build` for site_dir into out_dir; return the CompletedProcess."""
    cmd = [ZOLA, "--root", str(site_dir), "build", "--output-dir", str(out_dir),
           "--force"]
    if drafts:
        cmd.append("--drafts")
    return subprocess.run(cmd, capture_output=True, text=True)


def find_node():
    """Path to node, or None. Checks PATH, then nvm installs."""
    found = shutil.which("node")
    if found:
        return found
    nvm = sorted((Path.home() / ".nvm" / "versions" / "node").glob("*/bin/node"))
    return str(nvm[-1]) if nvm else None


NODE = find_node()
# Set REQUIRE_NODE=1 (as CI does) to make a missing node fail the run
# instead of skipping the KaTeX render check.
REQUIRE_NODE = os.environ.get("REQUIRE_NODE") == "1"


def katex_check_status(node, require):
    """None if the KaTeX check can run; else a reason string.
    Raises RuntimeError if node is missing but required."""
    if node:
        return None
    if require:
        raise RuntimeError("REQUIRE_NODE=1 but node was not found on PATH or "
                           "under ~/.nvm; the KaTeX render check cannot run")
    return "node not installed; KaTeX render check skipped"
KATEX_CHECK = REPO / "tests" / "katex_check.js"


def katex_js():
    """The vendored katex.min.js (found by glob so the version lives in one place)."""
    found = sorted((REPO / "static" / "vendor").glob("katex-*/katex.min.js"))
    if len(found) != 1:
        raise RuntimeError(f"expected one vendored katex.min.js, found {found}")
    return found[0]


def katex_check(html_files):
    """Run tests/katex_check.js on built HTML files."""
    return subprocess.run(
        [NODE, str(KATEX_CHECK), str(katex_js())] + [str(f) for f in html_files],
        capture_output=True, text=True)


def math_pages(out_dir):
    """Built pages that load katex.min.js (i.e. have [extra] math = true)."""
    return sorted(p for p in Path(out_dir).rglob("index.html")
                  if re.search(r'<script[^>]+src="[^"]*/katex\.min\.js"', read(p)))


FIXTURE_BAD_LATEX = """+++
title = "Bad LaTeX fixture"
date = 2026-03-01

[extra]
math = true
+++
Inline `$\\notacommand$` here.

```math
\\frac{a}{
```
"""


FIXTURE_SLUG = "fixture-math-widgets"
EXTRA_ASSETS = ["katex", "math.js", "plotly", "widgets.js"]


def script_and_link_refs(html):
    """All src/href values of <script> and <link> tags, in document order."""
    return re.findall(r'<(?:script|link)\b[^>]*?(?:src|href)="([^"]+)"', html)


def text_of(fragment):
    """Strip tags and decode the few entities Zola emits."""
    text = re.sub(r"<[^>]+>", "", fragment)
    for ent, ch in [("&lt;", "<"), ("&gt;", ">"), ("&quot;", '"'),
                    ("&#39;", "'"), ("&amp;", "&")]:
        text = text.replace(ent, ch)
    return text


def sha256(path):
    return hashlib.sha256(Path(path).read_bytes()).hexdigest()


def read(path):
    return Path(path).read_text(encoding="utf-8")


FIXTURE_OLDER = """+++
title = "Older fixture post"
date = 2026-01-01
description = "Fixture description for older"
+++
Fixture body.
"""

FIXTURE_NEWER = """+++
title = "Newer fixture post"
date = 2026-02-01
+++
Fixture body.
"""

FIXTURE_CODE = """+++
title = "Code fixture post"
date = 2025-12-01

[extra]
hero_image = "img/hero-test.png"
+++
Fixture body.

```rust
fn main() {
    let x: u32 = 42;
    println!("{x}");
}
```
"""

FIXTURE_BAD_LANG = """+++
title = "Bad language fixture"
date = 2026-03-01
+++
```notalang
nothing
```
"""

# --- CSS helpers -----------------------------------------------------------

COLOR_TOKENS = ["--bg", "--bg-raised", "--fg", "--fg-muted", "--accent",
                "--link", "--border", "--code-bg", "--hero-bg", "--hero-fg"]

CONTRAST_PAIRS = [("--fg", "--bg"), ("--fg-muted", "--bg"), ("--link", "--bg"),
                  ("--fg", "--code-bg"), ("--hero-fg", "--hero-bg")]

LIGHT_MEDIA = re.compile(
    r"@media\s*\(\s*prefers-color-scheme\s*:\s*light\s*\)\s*\{\s*:root\s*\{"
    r"(?P<body>[^}]*)\}\s*\}")
ROOT_BLOCK = re.compile(r"(?<![\w-]):root\s*\{(?P<body>[^}]*)\}")


def declarations(body):
    """Parse `--name: value;` / `prop: value;` declarations from a block body."""
    body = re.sub(r"/\*.*?\*/", "", body, flags=re.S)
    out = {}
    for decl in body.split(";"):
        if ":" in decl:
            name, value = decl.split(":", 1)
            out[name.strip()] = value.strip()
    return out


def css_modes(css):
    """Return (dark_decls, light_decls) from style.css.

    dark = the first top-level :root block (outside the light media query);
    light = the :root block inside @media (prefers-color-scheme: light).
    """
    light_match = LIGHT_MEDIA.search(css)
    light = declarations(light_match["body"]) if light_match else {}
    outside = LIGHT_MEDIA.sub("", css)
    root_match = ROOT_BLOCK.search(outside)
    dark = declarations(root_match["body"]) if root_match else {}
    return dark, light


def luminance(hex_color):
    h = hex_color.lstrip("#")
    if len(h) == 3:
        h = "".join(c * 2 for c in h)
    if not re.fullmatch(r"[0-9a-fA-F]{6}", h):
        raise ValueError(f"not a plain hex color: {hex_color!r}")
    channels = []
    for i in (0, 2, 4):
        c = int(h[i:i + 2], 16) / 255
        channels.append(c / 12.92 if c <= 0.03928 else ((c + 0.055) / 1.055) ** 2.4)
    r, g, b = channels
    return 0.2126 * r + 0.7152 * g + 0.0722 * b


def contrast(a, b):
    la, lb = sorted([luminance(a), luminance(b)], reverse=True)
    return (la + 0.05) / (lb + 0.05)


def make_fixture_site(root, posts):
    """Copy the repo to root/site, add {relative_path: text} under content/posts."""
    site = root / "site"
    shutil.copytree(REPO, site, ignore=shutil.ignore_patterns(".git", "public"))
    for rel, text in posts.items():
        path = site / "content" / "posts" / rel
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(text, encoding="utf-8")
    return site


def hero_tag(html):
    """The opening <header class="hero" ...> tag, or None."""
    m = re.search(r'<header class="hero"[^>]*>', html)
    return m.group(0) if m else None


def hero_vars(html):
    """{'--hero-img': url, '--hero-img-light': url} from the hero tag's style."""
    tag = hero_tag(html) or ""
    return dict(re.findall(r"(--hero-img(?:-light)?):\s*url\('([^']*)'\)", tag))


def hero_credit(html):
    """Text inside the footer's hero-credit span, or None."""
    footer = re.search(r'<footer class="site-footer">(.*?)</footer>', html, re.S)
    if not footer:
        return None
    m = re.search(r'<span class="hero-credit">(.*?)</span>', footer.group(1), re.S)
    return m.group(1) if m else None


HERO_KEYS = ("hero_image", "hero_image_light", "hero_credit")


def set_hero_config(site, **values):
    """Rewrite the hero_* lines of site/config.toml; a key without a line is
    added after hero_image. Values are TOML strings (empty means unset)."""
    config = site / "config.toml"
    text = read(config)
    if not re.search(r"^hero_image = .*$", text, re.M):
        raise RuntimeError("config.toml has no hero_image line")
    for key in HERO_KEYS:
        value = values.get(key, "")
        line = f'{key} = "{value}"'
        if re.search(rf"^{key} = .*$", text, re.M):
            text = re.sub(rf"^{key} = .*$", lambda _: line, text, flags=re.M)
        else:
            text = re.sub(r"^(hero_image = .*)$", lambda m: m.group(1) + "\n" + line,
                          text, count=1, flags=re.M)
    config.write_text(text, encoding="utf-8")


class RealSite(unittest.TestCase):
    """The site exactly as committed (no posts yet)."""

    @classmethod
    def setUpClass(cls):
        cls.tmp = tempfile.TemporaryDirectory()
        cls.out = Path(cls.tmp.name) / "public"
        cls.result = build(REPO, cls.out)

    @classmethod
    def tearDownClass(cls):
        cls.tmp.cleanup()

    def test_build_succeeds(self):
        self.assertEqual(self.result.returncode, 0, self.result.stderr)

    def test_routes_exist(self):
        for route in ["index.html", "posts/index.html", "about/index.html",
                      "ai-policy/index.html"]:
            self.assertTrue((self.out / route).is_file(), f"missing {route}")

    def test_as_you_like_it_identical(self):
        src = REPO / "static" / "as-you-like-it"
        files = [p for p in src.rglob("*")
                 if p.is_file() and not p.name.startswith(".")]
        self.assertTrue(files, "no as-you-like-it files found in static/")
        for f in files:
            rel = f.relative_to(REPO / "static")
            built = self.out / rel
            self.assertTrue(built.is_file(), f"missing {rel}")
            self.assertEqual(sha256(f), sha256(built), f"{rel} differs")

    def test_footer_links_policy(self):
        pages = [p for p in self.out.rglob("*.html")
                 if p.relative_to(self.out).parts[0] != "as-you-like-it"
                 and p.name != "404.html"]
        self.assertTrue(pages)
        for page in pages:
            rel = page.relative_to(self.out).as_posix()
            footer = re.search(r'<footer class="site-footer">(.*?)</footer>',
                               read(page), re.S)
            self.assertIsNotNone(footer, f"{rel} has no site footer")
            link = re.search(r'href="([^"]*/ai-policy/)"', footer.group(1))
            self.assertIsNotNone(link, f"{rel} footer has no /ai-policy/ link")
            self.assertTrue((self.out / "ai-policy" / "index.html").is_file())

    def test_hero_title_italic_f(self):
        for route in ["index.html", "about/index.html", "posts/thermo/index.html"]:
            html = read(self.out / route)
            self.assertRegex(html, r'<p class="site-title">\s*Jef with one <em>f</em>\s*</p>',
                             route)
        self.assertIn("<title>Jef Wagner</title>", read(self.out / "index.html"))

    def test_policy_moved_not_copied(self):
        policy = read(self.out / "ai-policy" / "index.html")
        self.assertIn("<h1>Personal AI policy</h1>", policy)
        self.assertIn("Acceptable with attribution", policy)
        self.assertNotIn("Acceptable with attribution",
                         read(self.out / "index.html"))

    def test_policy_not_listed_as_post(self):
        main = re.search(r"<main.*?</main>", read(self.out / "posts" / "index.html"),
                         re.S)
        self.assertIsNotNone(main)
        self.assertNotIn("/ai-policy/", main.group(0))  # the footer links it; the list mustn't

    # --- theme ---------------------------------------------------------

    def css(self):
        return read(self.out / "style.css")

    def test_stylesheet_linked(self):
        self.assertTrue((self.out / "style.css").is_file(), "missing style.css")
        for route in ["index.html", "posts/index.html", "about/index.html"]:
            html = read(self.out / route)
            self.assertRegex(html, r'<link[^>]+href="[^"]*/style\.css"', route)

    def test_dark_is_default(self):
        dark, light = css_modes(self.css())
        self.assertEqual(dark.get("color-scheme"), "dark")
        self.assertEqual(light.get("color-scheme"), "light")

    def test_tokens_defined_both_modes(self):
        dark, light = css_modes(self.css())
        for token in COLOR_TOKENS:
            self.assertIn(token, dark, f"{token} missing from :root")
            self.assertIn(token, light, f"{token} not overridden for light")

    def test_contrast_aa(self):
        dark, light = css_modes(self.css())
        for mode, decls in [("dark", dark), ("light", light)]:
            for fg, bg in CONTRAST_PAIRS:
                ratio = contrast(decls[fg], decls[bg])
                self.assertGreaterEqual(
                    ratio, 4.5,
                    f"{mode}: {fg} {decls[fg]} on {bg} {decls[bg]} = {ratio:.2f}")

    def test_system_fonts_only(self):
        sources = [self.css()] + [read(p) for p in (REPO / "templates").rglob("*.html")]
        for text in sources:
            self.assertNotIn("@font-face", text)
            self.assertNotRegex(text, r"fonts\.(googleapis|gstatic)\.com")

    def test_site_hero_pair_configured(self):
        v = hero_vars(read(self.out / "index.html"))
        self.assertTrue(v.get("--hero-img", "").endswith("/img/hero-moonbase-night.webp"))
        self.assertTrue(v.get("--hero-img-light", "").endswith("/img/hero-moonbase-day.webp"))
        for name in ["hero-moonbase-night.webp", "hero-moonbase-day.webp"]:
            self.assertTrue((REPO / "static" / "img" / name).is_file(), name)
            self.assertTrue((self.out / "img" / name).is_file(), name)

    def test_footer_hero_credit(self):
        self.assertIsNotNone(hero_credit(read(self.out / "index.html")),
                             "landing footer has no hero credit")

    def test_hero_css_modes(self):
        css = self.css()
        light = re.search(r"@media\s*\(\s*prefers-color-scheme\s*:\s*light\s*\)\s*\{"
                          r"\s*\.hero\s*\{(?P<body>[^}]*)\}\s*\}", css)
        self.assertIsNotNone(light, "no light-mode .hero rule")
        self.assertRegex(light["body"],
                         r"background-image:\s*var\(--hero-img-light,\s*none\)")
        outside = css.replace(light.group(0), "")
        self.assertRegex(outside, r"\.hero\s*\{[^}]*background-image:\s*"
                                  r"var\(--hero-img,\s*none\)")

    # --- math and widgets ------------------------------------------------

    def test_fixture_excluded(self):
        self.assertFalse((self.out / "posts" / FIXTURE_SLUG).exists(),
                         "draft fixture was published")
        self.assertNotIn(FIXTURE_SLUG, read(self.out / "index.html"))

    def test_no_extras_by_default(self):
        for route in ["index.html", "posts/index.html", "about/index.html"]:
            refs = " ".join(script_and_link_refs(read(self.out / route)))
            for asset in EXTRA_ASSETS:
                self.assertNotIn(asset, refs, f"{route} loads {asset}")

    def test_vendored_pinned(self):
        vendor = REPO / "static" / "vendor"
        katex = [d for d in vendor.glob("katex-*") if d.is_dir()]
        self.assertEqual(len(katex), 1, "expected one vendor/katex-<ver>/ dir")
        self.assertRegex(katex[0].name, r"^katex-\d+\.\d+\.\d+$")
        for name in ["katex.min.js", "katex.min.css"]:
            self.assertTrue((katex[0] / name).is_file(), f"missing {name}")
        self.assertTrue(any((katex[0] / "fonts").glob("*.woff2")),
                        "missing KaTeX fonts")
        plotly = list(vendor.glob("plotly-basic-*.min.js"))
        self.assertEqual(len(plotly), 1, "expected one plotly-basic-<ver>.min.js")
        self.assertRegex(plotly[0].name, r"^plotly-basic-\d+\.\d+\.\d+\.min\.js$")


class FixtureSite(unittest.TestCase):
    """A temp copy of the site with two fixture posts added."""

    @classmethod
    def setUpClass(cls):
        cls.tmp = tempfile.TemporaryDirectory()
        root = Path(cls.tmp.name)
        cls.site = make_fixture_site(root, {
            "older.md": FIXTURE_OLDER,
            "newer/index.md": FIXTURE_NEWER,
            "newer/asset.txt": "asset\n",
            "code.md": FIXTURE_CODE,
        })
        cls.out = root / "public"
        cls.result = build(cls.site, cls.out)
        if cls.result.returncode != 0:
            raise RuntimeError("fixture build failed:\n" + cls.result.stderr)

    @classmethod
    def tearDownClass(cls):
        cls.tmp.cleanup()

    def test_post_urls(self):
        for slug in ["older", "newer"]:
            self.assertTrue((self.out / "posts" / slug / "index.html").is_file(),
                            f"missing /posts/{slug}/")

    def test_bundle_asset_copied(self):
        self.assertTrue((self.out / "posts" / "newer" / "asset.txt").is_file())

    def test_landing_lists_posts_newest_first(self):
        html = read(self.out / "index.html")
        newer = html.find("/posts/newer/")
        older = html.find("/posts/older/")
        self.assertNotEqual(newer, -1, "landing does not link newer")
        self.assertNotEqual(older, -1, "landing does not link older")
        self.assertLess(newer, older, "posts not listed newest first")

    def test_posts_section_lists_posts(self):
        html = read(self.out / "posts" / "index.html")
        self.assertIn("/posts/newer/", html)
        self.assertIn("/posts/older/", html)

    def test_description_shown(self):
        self.assertIn("Fixture description for older",
                      read(self.out / "index.html"))

    def test_about_not_listed_as_post(self):
        html = read(self.out / "posts" / "index.html")
        self.assertNotIn("/about/", html.split("<main", 1)[-1]
                         if "<main" in html else html)

    def test_code_highlighted_dual(self):
        html = read(self.out / "posts" / "code" / "index.html")
        self.assertRegex(html, r'<pre[^>]*class="[^"]*giallo')
        self.assertIn("light-dark(", html)

    def test_hero_page_override(self):
        code = hero_tag(read(self.out / "posts" / "code" / "index.html"))
        self.assertIsNotNone(code, "code post has no hero header")
        self.assertRegex(code, r"--hero-img:\s*url\('[^']*hero-test\.png'\)")
        newer = hero_vars(read(self.out / "posts" / "newer" / "index.html"))
        self.assertTrue(newer.get("--hero-img", "").endswith("/img/hero-moonbase-night.webp"),
                        "a post without an override should get the site pair")


FIXTURE_HERO_PLAIN = """+++
title = "Plain hero fixture"
date = 2026-01-01
+++
Body.
"""

FIXTURE_HERO_DARK_ONLY = """+++
title = "Dark-only hero fixture"
date = 2026-01-02

[extra]
hero_image = "img/post-night.png"
+++
Body.
"""

FIXTURE_HERO_PAIR = """+++
title = "Pair hero fixture"
date = 2026-01-03

[extra]
hero_image = "img/post-night.png"
hero_image_light = "img/post-day.png"
hero_credit = "POST-CREDIT"
+++
Body.
"""


class HeroPairSite(unittest.TestCase):
    """A site-wide day/night hero pair, plus per-post overrides."""

    @classmethod
    def setUpClass(cls):
        cls.tmp = tempfile.TemporaryDirectory()
        root = Path(cls.tmp.name)
        site = make_fixture_site(root, {
            "plain.md": FIXTURE_HERO_PLAIN,
            "dark-only.md": FIXTURE_HERO_DARK_ONLY,
            "pair.md": FIXTURE_HERO_PAIR,
        })
        set_hero_config(site, hero_image="img/site-night.png",
                        hero_image_light="img/site-day.png",
                        hero_credit="SITE-CREDIT *x*")
        cls.out = root / "public"
        result = build(site, cls.out)
        if result.returncode != 0:
            raise RuntimeError("hero fixture build failed:\n" + result.stderr)

    @classmethod
    def tearDownClass(cls):
        cls.tmp.cleanup()

    def vars(self, route):
        return hero_vars(read(self.out / route))

    def test_site_pair_default(self):
        for route in ["index.html", "posts/plain/index.html"]:
            v = self.vars(route)
            self.assertTrue(v.get("--hero-img", "").endswith("/img/site-night.png"), route)
            self.assertTrue(v.get("--hero-img-light", "").endswith("/img/site-day.png"), route)

    def test_page_pair_overrides_both(self):
        v = self.vars("posts/pair/index.html")
        self.assertTrue(v.get("--hero-img", "").endswith("/img/post-night.png"))
        self.assertTrue(v.get("--hero-img-light", "").endswith("/img/post-day.png"))
        self.assertNotIn("site-day", read(self.out / "posts" / "pair" / "index.html"))

    def test_page_dark_only_no_site_light(self):
        v = self.vars("posts/dark-only/index.html")
        self.assertTrue(v.get("--hero-img", "").endswith("/img/post-night.png"))
        self.assertNotIn("--hero-img-light", v)

    def test_hero_urls_absolute(self):
        for route in ["index.html", "posts/plain/index.html",
                      "posts/pair/index.html", "posts/dark-only/index.html"]:
            v = self.vars(route)
            self.assertTrue(v, route)
            for name, url in v.items():
                self.assertTrue(url.startswith("http"), f"{route} {name}={url}")

    def credit(self, route):
        return hero_credit(read(self.out / route))

    def test_credit_follows_site_pair(self):
        self.assertIn("SITE-CREDIT", self.credit("posts/plain/index.html") or "")

    def test_page_credit_with_own_pair(self):
        credit = self.credit("posts/pair/index.html") or ""
        self.assertIn("POST-CREDIT", credit)
        self.assertNotIn("SITE-CREDIT", credit)

    def test_dark_only_no_site_credit(self):
        self.assertIsNone(self.credit("posts/dark-only/index.html"))

    def test_credit_inline_markdown(self):
        self.assertIn("<em>x</em>", self.credit("index.html") or "")

    def test_no_inline_background_image(self):
        for page in self.out.rglob("*.html"):
            tag = hero_tag(read(page))
            if tag:
                self.assertNotIn("background-image", tag, page)


class NoHeroSite(unittest.TestCase):
    """The site with every hero_* setting emptied: a solid colour block."""

    @classmethod
    def setUpClass(cls):
        cls.tmp = tempfile.TemporaryDirectory()
        root = Path(cls.tmp.name)
        site = make_fixture_site(root, {})
        set_hero_config(site)
        cls.out = root / "public"
        result = build(site, cls.out)
        if result.returncode != 0:
            raise RuntimeError("no-hero fixture build failed:\n" + result.stderr)

    @classmethod
    def tearDownClass(cls):
        cls.tmp.cleanup()

    def test_hero_default_solid(self):
        html = read(self.out / "index.html")
        hero = hero_tag(html)
        self.assertIsNotNone(hero, "landing has no hero header")
        self.assertNotIn("--hero-img", hero)
        self.assertNotIn("background-image", hero)
        self.assertIsNone(hero_credit(html))


class DraftsSite(unittest.TestCase):
    """The real repo built with --drafts, which includes the fixture post."""

    @classmethod
    def setUpClass(cls):
        cls.tmp = tempfile.TemporaryDirectory()
        cls.out = Path(cls.tmp.name) / "public"
        cls.result = build(REPO, cls.out, drafts=True)
        page = cls.out / "posts" / FIXTURE_SLUG / "index.html"
        cls.html = read(page) if page.is_file() else ""

    @classmethod
    def tearDownClass(cls):
        cls.tmp.cleanup()

    def test_drafts_build_succeeds(self):
        self.assertEqual(self.result.returncode, 0, self.result.stderr)
        self.assertTrue(self.html, "fixture page not built with --drafts")

    def test_math_assets_loaded(self):
        refs = script_and_link_refs(self.html)
        self.assertTrue(any(re.search(r"katex[^/]*/katex\.min\.css$", r) for r in refs))
        self.assertTrue(any(re.search(r"katex[^/]*/katex\.min\.js$", r) for r in refs))
        self.assertTrue(any(r.endswith("/math.js") for r in refs))

    def test_display_math_preserved(self):
        blocks = re.findall(r'<pre[^>]*>\s*<code[^>]*data-lang="math"[^>]*>(.*?)</code>',
                            self.html, flags=re.S)
        self.assertTrue(blocks, "no math code block found")
        text = text_of("".join(blocks))
        for exact in [r"\right|_{U_{\text{res}}", r"\,", r"\\"]:
            self.assertIn(exact, text, f"{exact!r} not preserved")

    def test_inline_math_preserved(self):
        self.assertIn(r"<code>$U_{\text{tot}}$</code>", self.html)

    def test_plotly_before_widgets(self):
        refs = script_and_link_refs(self.html)
        plotly = [i for i, r in enumerate(refs) if "plotly" in r]
        widgets = [i for i, r in enumerate(refs) if r.endswith("/widgets.js")]
        self.assertTrue(plotly, "plotly not loaded")
        self.assertTrue(widgets, "widgets.js not loaded")
        self.assertLess(plotly[0], widgets[0])

    def test_widget_markup(self):
        self.assertRegex(
            self.html,
            r'<div class="widget" data-src="sine\.js" style="height:\s*\d+px;?"')
        self.assertTrue((self.out / "posts" / FIXTURE_SLUG / "sine.js").is_file())

    def test_widget_contract(self):
        src = read(self.out / "posts" / FIXTURE_SLUG / "sine.js")
        self.assertIn("export default function", src)


class KatexCheckStatus(unittest.TestCase):

    def test_runs_when_node_found(self):
        self.assertIsNone(katex_check_status("/usr/bin/node", require=False))
        self.assertIsNone(katex_check_status("/usr/bin/node", require=True))

    def test_skips_when_node_missing_and_not_required(self):
        reason = katex_check_status(None, require=False)
        self.assertIn("node", reason)

    def test_fails_when_node_missing_and_required(self):
        with self.assertRaisesRegex(RuntimeError, "REQUIRE_NODE"):
            katex_check_status(None, require=True)


class KatexRender(unittest.TestCase):
    """Run every built post's math through the vendored KaTeX (throwOnError)."""

    @classmethod
    def setUpClass(cls):
        skip = katex_check_status(NODE, REQUIRE_NODE)
        if skip:
            raise unittest.SkipTest(skip)
        cls.tmp = tempfile.TemporaryDirectory()
        cls.out = Path(cls.tmp.name) / "public"
        result = build(REPO, cls.out, drafts=True)
        if result.returncode != 0:
            raise RuntimeError("drafts build failed:\n" + result.stderr)

    @classmethod
    def tearDownClass(cls):
        cls.tmp.cleanup()

    def test_math_pages_detected(self):
        pages = [p.relative_to(self.out).as_posix() for p in math_pages(self.out)]
        self.assertIn(f"posts/{FIXTURE_SLUG}/index.html", pages)
        for route in ["index.html", "posts/index.html", "about/index.html"]:
            self.assertNotIn(route, pages)

    def test_all_math_pages_render(self):
        pages = math_pages(self.out)
        result = katex_check(pages)
        self.assertEqual(result.returncode, 0, result.stdout + result.stderr)
        oks = [l for l in result.stdout.splitlines() if l.startswith("ok ")]
        self.assertEqual(len(oks), len(pages), result.stdout)

    def test_bad_latex_fails(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            site = make_fixture_site(root, {"bad-latex.md": FIXTURE_BAD_LATEX})
            built = build(site, root / "public")
            self.assertEqual(built.returncode, 0, built.stderr)
            page = root / "public" / "posts" / "bad-latex" / "index.html"
            result = katex_check([page])
        self.assertEqual(result.returncode, 1, result.stdout + result.stderr)
        fails = [l for l in result.stdout.splitlines() if l.startswith("FAIL ")]
        self.assertEqual(len(fails), 2, result.stdout)
        self.assertTrue(any(": display: " in l for l in fails), fails)
        self.assertTrue(any(": inline: " in l for l in fails), fails)

    def test_no_math_is_usage_error(self):
        result = katex_check([self.out / "about" / "index.html"])
        self.assertEqual(result.returncode, 2, result.stdout + result.stderr)


class TeraBracesSite(unittest.TestCase):
    """Zola 0.23 templates post content: a literal `{{` breaks the build."""

    MATH = "\\frac{1}{{a+b}}"

    def build_post(self, body):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            post = f'+++\ntitle = "braces"\ndate = 2026-01-01\n+++\n{body}\n'
            site = make_fixture_site(root, {"braces.md": post})
            return build(site, root / "public")

    def test_tera_braces_in_math_need_raw(self):
        bare = self.build_post(f"```math\n{self.MATH}\n```")
        self.assertNotEqual(bare.returncode, 0,
                            "`{{` in content should fail the build")
        raw = self.build_post(f"{{% raw %}}\n```math\n{self.MATH}\n```\n{{% endraw %}}")
        self.assertEqual(raw.returncode, 0, raw.stderr)


class BadLanguageSite(unittest.TestCase):
    """A separate temp copy whose only post uses an unknown code language."""

    def test_missing_language_fails(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            site = make_fixture_site(root, {"bad.md": FIXTURE_BAD_LANG})
            result = build(site, root / "public")
            self.assertNotEqual(result.returncode, 0,
                                "build with unknown language should fail")


class CommentsFileSite(unittest.TestCase):
    """Review comments (`*-comments.md`, no front matter) sit next to a post.

    config.toml's ignored_content must keep them out: otherwise Zola fails
    on the missing front matter, or would publish them.
    """

    MARKER = "review-comment-marker-7f3a"

    def test_comments_file_ignored(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            post = '+++\ntitle = "rc"\ndate = 2026-01-01\n+++\nBody.\n'
            site = make_fixture_site(root, {
                "rc/index.md": post,
                "rc/index-comments.md": f"# Review\n\n{self.MARKER}\n",
            })
            out = root / "public"
            result = build(site, out)
            self.assertEqual(result.returncode, 0, result.stderr)
            self.assertTrue((out / "posts" / "rc" / "index.html").exists())
            leaked = [p.relative_to(out) for p in out.rglob("*")
                      if p.is_file() and ("comments" in p.name
                          or self.MARKER.encode() in p.read_bytes())]
            self.assertEqual(leaked, [], "comments file reached the build")


WORKFLOW = REPO / ".github" / "workflows" / "site.yml"


class Workflow(unittest.TestCase):
    """Invariants of the CI workflow (text checks; no YAML parser in stdlib)."""

    def test_deploy_build_excludes_drafts(self):
        builds = [line for line in read(WORKFLOW).splitlines()
                  if "zola build" in line]
        self.assertTrue(builds, "workflow has no `zola build` step")
        for line in builds:
            self.assertNotIn("--drafts", line)

    def test_zola_version_matches_local(self):
        pinned = re.search(r"^\s*ZOLA_VERSION:\s*([\d.]+)\s*$", read(WORKFLOW),
                           re.MULTILINE)
        self.assertIsNotNone(pinned, "ZOLA_VERSION not found in workflow")
        local = subprocess.run([ZOLA, "--version"], capture_output=True,
                               text=True, check=True).stdout.split()[-1]
        self.assertEqual(pinned.group(1), local,
                         "bump ZOLA_VERSION and ZOLA_SHA256 in the workflow")


if __name__ == "__main__":
    unittest.main(verbosity=2)
