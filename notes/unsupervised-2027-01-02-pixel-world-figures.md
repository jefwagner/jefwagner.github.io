# Unsupervised run: pixel-world post figures and review

2027-01-02, branch `agent/2027-01-02-pixel-world-figures`, from
`post/pixel-world`. Goal: `notes/goal-2027-01-02-pixel-world-figures.md`.
Status: **done**, with browser checks left for jef.

## Result

All six figures are in the post, and the review is in
`content/posts/pixel-world/index-comments.md`.

**One sentence in the draft doesn't match its figure.** The text says that 18x10
shows a stripe of pixels "from the other side block". With the demo's geometry it
doesn't: no face between two blocks is ever visible. 18x10 only adds a column of
bare wall at each outer side. Your conclusion, that 20x9 suits the walls better,
still holds.

## For jef to do

1. **Look at the post in a real browser** (`zola serve --drafts` on the host). The
   container has none, so these are unchecked:
   - the demo: that it starts, that the arrow keys work at once without scrolling
     the post, and that its picture and help line fit without scrollbars, on a wide
     and a narrow window;
   - the demo in a browser without WebGPU: the picture should stay, with a message;
   - dragging the diamond by mouse and touch. On a phone, a touch that starts on the
     diamond figure drags it and doesn't scroll the page;
   - buttons, sliders and play/pause in all three drawn widgets, and how smooth the
     ball looks at slow and fast speeds;
   - the size table on a phone, where it should scroll sideways;
   - light and dark mode, including the diagram.
2. **Write the six captions** (`TODO: jef writes this`).
3. **Work through `index-comments.md`**, starting with "Needs fixing".
4. **Check the short wording I supplied:** button labels, the two alt texts, the
   link "Open the demo on its own page", and the WebGPU message.
5. **Review the typo fixes**, which are in a commit of their own.

There is no pull request: `gh` is not installed. Merge this branch into
`post/pixel-world`, not `main`.

## Definition of done

| Item | Result |
|---|---|
| Six figures placed; drawn ones looked at, light/dark, desktop/phone | yes, drawings only, not the controls |
| Demo camera values, and table against its script | yes, 8 rows |
| Diamond shapes, 100 pixels each, floor covered once | yes |
| One block: whole tops with 20x9, two bare columns with 18x10 | yes, in all four diagonal views |
| Ball exactly at x, world shift from 0 to under 1 | yes |
| Widgets mount; nothing remote before the click | yes, on a stand-in for the browser page |
| `index-comments.md` written and checked | yes |
| `REQUIRE_NODE=1 scripts/check`, drafts build | all seven suites pass (142 tests); build succeeds |
| `AGENTS.md` lists the new files | yes |
| Branch pushed | yes, no PR |

## Choices made

- The four blocks have a color each, with a shade per face. With one color for all,
  the turning couldn't be seen.
- The size table is wrapped in a figure, so that it gets a caption and can scroll.
- These widgets set their own height, which avoids empty space on a phone.

## Learned

- Drawing the real faces with a depth test, instead of pasting tile pictures, is
  what showed that the stripe isn't there.
- The old `even_q.gif` does show slivers between blocks, but at other sizes.

## Next steps

Browser checks and captions, then the two unfinished sections.

## Spend

$0 on OpenRouter: a Claude Code run on jef's plan, with no paid command.
`spend.py` has no session to read here and exits with an error.

## For the catalog

- pixel-world: its notes say the 18x10 diamond "doesn't tile cleanly". Its floor
  does; only the walls differ from 20x9.
- pixel-world: the short diagonal `q` must be even, or neighboring rows of diamonds
  are half a pixel apart and need two shapes.
- blog has a small block rasterizer in plain JS, with a depth test and the
  top-left rule, in the pixel-world post.
