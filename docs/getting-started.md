# Getting started

From nothing to a carousel you can post, in about ten minutes.

## 1. Requirements

| | Version | For |
|---|---|---|
| An agent that runs skills | - | Claude Code, Cursor, Codex and others ([skills CLI](https://github.com/vercel-labs/skills)) |
| Node.js | 18+ | rendering and export |
| Python + Pillow | 3.9+ | photo analysis and the readability audit |
| ffmpeg | any recent | only if you use video clips |

A network connection is needed the first time a look is built, for its Google
Fonts. Everything else runs locally.

## 2. Install

```bash
npx skills add RobTar97/tiktok-photo-carousel
```

Useful flags: `--list` to see what is inside, `-a claude-code` for one agent,
`-g` to install globally. Without the CLI, copy `skills/tiktok-photo-carousel/`
into your agent's skills folder (`~/.claude/skills/` for Claude Code).

Then, from the installed skill folder:

```bash
npm install && npx playwright install chromium
pip install -r requirements.txt
```

For video, install ffmpeg:

| | |
|---|---|
| Windows | `winget install Gyan.FFmpeg` |
| macOS | `brew install ffmpeg` |
| Linux | `apt install ffmpeg` |

## 3. Check it works

```bash
node scripts/selftest.js
```

It renders every template, preset, gallery view and drawing generator across
TikTok `9:16` and Instagram `4:5` / `3:4`, audits contrast, drives the review
studio, and - if ffmpeg is present - extracts scenes and `--around` neighbor
beats from a clip. It ends with:

```
OK - 447 slides, 61 template cases, 19 presets, 21 generators
```

## 4. Make a carousel

Put your photos (and any clips) in a folder, and ask your agent:

> Make a carousel from `./osaka-trip` for TikTok and IG 4:5. Travel guide, goal is saves.

What happens next, and what it will ask you, is in [The workflow](workflow.md).
The short version:

1. One round of questions: platform (`tiktok-9x16`, `ig-4x5`, `ig-3x4`, `square-1x1`), niche, goal, language, number of slides.
2. It picks the best frames and photos (`--around` if you need tight video timing) and shows you three scored hooks.
3. A **concept board** opens in your browser - the same opening slides in
   three styles. You pick one (or browse all templates and presets locally with `npm run gallery`).
4. The **studio** opens with the full deck. Press **P** to watch it in motion,
   **W** for swipe strip, **F** to pan photo crops or pick film grades, **G**
   for `1:1`/`3:4` cover crop preview, **C** for TikTok/IG UI, **E** to edit
   copy, then **Approve deck**.
5. It exports, audits readability, fixes what it can, and hands you
   `upload/`.

### Choose one of the new reference-led styles

Name the style in your request, for example: “Use Weekender for my camping
photos, with a two-photo slide.”

| Style | Best fit | Signature |
|---|---|---|
| `sunlit` | Travel guides and food diaries | Cream serif, yellow ribbons and loose linework |
| `together` | Date ideas and activity lists | Butter italic titles, numbers and quiet captions |
| `harvest` | Markets, makers and products | Brush lettering, typewriter labels and offset photos |
| `weekender` | Candid trips and outdoor diaries | Small mono captions and stacked photos |
| `dew` | Routines and annotated product stories | Rounded white type and translucent labels |

Each family has three layouts. See the [style gallery](../README.md#templates),
[runnable decks](../examples/README.md) and
[reference breakdowns](../skills/tiktok-photo-carousel/references/reference-styles.md).

## 5. Post it

`upload/` holds the slides as numbered JPEGs. **Post them in that order** -
`01.jpg` is the cover. The caption is in `caption.md`.

Before a real post, consider one private test: post as **Only me**, look at it
on your phone, and delete it. See [Quality and testing](quality.md) for what
we measured doing exactly that.

## Without an agent

Every step is a script you can run yourself. From the skill folder:

```bash
python3 scripts/frames.py      --videos ./clips --out ./photos
python3 scripts/analyze.py     --photos ./photos --out work/analysis.json --resize work/photos
node    scripts/gallery.js     --photos work/photos --analysis work/analysis.json --out work/gallery.html
node    scripts/build.js       --deck work/deck.json --out work/carousel.html --format tiktok-9x16 --watch
node    scripts/apply-edits.js --deck work/deck.json --edits ~/Downloads/edits.json
node    scripts/export.js      --deck work/deck.json --formats tiktok-9x16,ig-4x5 --out ./out
python3 scripts/audit.py       --out ./out/tiktok-9x16 --fix work/deck.json
```

You write `deck.json` yourself - [the format](../skills/tiktok-photo-carousel/references/deck-format.md)
is short, and a preset makes it shorter:

```jsonc
{
  "photos": "./photos",
  "theme": { "preset": "contour" },
  "slides": [
    { "template": "cover", "photo": "a.jpg",
      "text": "This isn't a *render*", "sub": "it's a real building, and you can walk in" },
    { "template": "editorial-split", "photo": "b.jpg", "kicker": "look up",
      "text": "Seven floors in primary colours", "sub": "stacked to the roof" },
    { "template": "end-card", "text": "Save this for // your *Osaka* list", "cta": "save" }
  ]
}
```

## Next

- [Presets](../skills/tiktok-photo-carousel/references/presets.md) - pick a look
- [Hooks](../skills/tiktok-photo-carousel/references/hooks.md) - the copy that decides everything
- [Troubleshooting](troubleshooting.md) - if something did not work
