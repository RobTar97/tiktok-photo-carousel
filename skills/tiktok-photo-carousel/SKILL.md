---
name: tiktok-photo-carousel
description: Create TikTok and Instagram photo-mode carousels from the user's photos and video clips. Includes twenty-seven style presets, sixty-eight layouts, multi-platform canvases (9:16, 4:5, 3:4, 1:1), non-destructive film grades, interactive showcase gallery, frame extraction, code-drawn art, an upgraded review studio, and readability audits. Use for photo carousels, travel or tips slides, photo dumps, and text over real photography; includes Flyer Carousel for code-drawn brand stories with optional AI illustration on explicit request.
license: MIT
metadata:
  version: "3.2.0"
---

# TikTok & IG Photo Carousel

Turns the user's photos and clips into a finished carousel (`tiktok-9x16`,
`ig-4x5`, `ig-3x4`, `square-1x1`, or `editorial-clean`): designed, reviewed,
approved, exported, and checked.

**Use original photos, clips or code-drawn artwork by default.** For Flyer
Carousel, follow [the flyer guide](references/flyer-carousel.md). Start from
[Crumb House](examples/crumb-house.json) or [Atarodo](examples/atarodo.json).
For code-only flyers, skip photo collection and use the bundled SVG scenes.
Only request AI artwork when the user explicitly asks. Warn about possible
platform AI labels, provider costs and disclosure settings before generation.
Use the guide's native Codex, Codex CLI or Antigravity workflow. Mark every
generated slide with `artworkSource: "ai"`. Keep private photos local.

Your judgment goes into choosing frames, writing the hook, picking the style
and ordering the deck. Geometry, contrast and type fitting are measured by
code - trust the reports over your eye, then check the pictures with your eye.

**Requirements:** Node 18+ and Playwright (npm install, then npx playwright install chromium). Python 3.9+ and Pillow. ffmpeg for video frames. Works on Windows, macOS and Linux.

Run commands from this skill's directory. `python3` on macOS/Linux, `python`
on Windows. First run:

```bash
pip install -r requirements.txt
npm install && npx playwright install chromium
node scripts/selftest.js            # prints: OK
```

---

## Phase 0 - Brief

Ask what you do not already know, **in one AskUserQuestion call**: target
platform (`tiktok-9x16`, `ig-4x5`, `ig-3x4`, `square-1x1`), niche, goal,
language, slide count. Ask where the photos and clips are if it is not obvious.
Niches: [references/niches.md](references/niches.md).

Read any brand context the user has - a brand kit, guidelines, a design system
file. **Their rules beat every default here.**
([references/brand-kit.md](references/brand-kit.md))

## Phase 1 - Source

Clips first, if there are any:

```bash
python3 scripts/frames.py --videos <clips> --out <photos> --count 8
```

Scene-cut and motion-blur aware extraction with HDR tone-mapping, generating
`_frames.png` and an interactive `_frames.html` picker. Use `--around <sec>`
(`--span 0.6 --step 0.3`) to grab `+/-0.3s` neighbor beats around a strong
moment. Then analyse everything:

```bash
python3 scripts/analyze.py --photos <photos> \
        --out work/<name>/analysis.json --resize work/<name>/photos
```

`--resize` writes upright, web-sized copies (fixing EXIF rotation) and keeps
the studio fast. `analyze.py` outputs `orient`, `aspect`, `subjectBox`,
`faceHint`, `bestBand`, `recommendedTemplates`, and `suggestedGrade` alongside
the pixel luminance bands and code-art grids.

Then **look at every photo** on a contact sheet. Reject dim, cluttered and
duplicated frames. Choose the cover for how strongly it stops a thumb, not how
much it explains. Assign roles: cover, build, payoff, cta.
([references/video.md](references/video.md))

## Phase 2 - Hook and copy

Apply the [title, story and final review rules](references/writing.md) to every
deck, including user-selected templates. For Crumb House and Atarodo also use
the [Flyer Carousel layout rules](references/flyer-carousel.md). Keep the
user's supplied names, facts, spelling, accents and approved wording intact.

The hook decides everything. Follow [references/hooks.md](references/hooks.md):
write 8-10 candidates across four or more mechanisms, score them, and offer
the **top three** in AskUserQuestion with the mechanism and why it fits this
cover photo.

Then the rest: one idea per slide, **14 words or fewer** per slide (photo mode
moves on after 3-5 seconds), a payoff that answers the hook, **one** call to
action. Caption rules: [references/captions.md](references/captions.md).

Never invent facts - prices, rankings, counts, dates, measurements. Use what
the user or their notes provide, or what the photos plainly show.

## Reference-led styling & Style-DNA

When the user supplies visual references or real slideshow screenshots, read
[references/reference-styles.md](references/reference-styles.md). Extract their
Style-DNA tokens (canvas, palette, typography, photo treatment, layout geometry,
copy pattern, and template map) into a reusable preset instead of baking
reference screenshots into pixels. Use the built-in reference presets too:
`sunlit` (warm travel + yellow ribbons), `together` (butter-yellow italic serif
and numbered moments), `harvest` (brush capitals + offset collages), `weekender`
(small mono captions + diary stack), and `dew` (paired frames + movable labels).

An explicitly selected reference is already a style direction: build its
preview directly; offer alternatives only when useful or requested. Review
the resulting slides in the studio as usual.

## Phase 3 - Concept board (gate 1)

Pick three presets that suit the niche and the photos
([references/presets.md](references/presets.md)). Build one board: the same
cover and two slides, in each preset, side by side.

```jsonc
{ "board": true, "slides": [
  { "group": "A - Contour", "preset": "contour", "template": "cover", ... }, ... ] }
```

```bash
node scripts/build.js --deck work/<name>/board.json --out work/<name>/board.html
```

Open it, then ask which direction, offering "mix". Three rendered options
settle a design conversation twenty questions will not.

## Phase 4 - The deck (gate 2)

Write `deck.json` with `"theme": { "preset": "<chosen>" }` and a template per
slide chosen by its job ([references/templates.md](references/templates.md)).
**Slide 1 is a cover** - `cover`, `cover-word`, `cover-split`,
`cover-frame`, `cover-ribbon`, `cover-italic`, `cover-brush`, `cover-diary` or `cover-routine`: the first image is the cover, and the profile
grid crops it to 1:1. Vary the cover across a user's posts, or their grid becomes one layout.
Schema: [references/deck-format.md](references/deck-format.md).

```bash
node scripts/build.js --deck work/<name>/deck.json --out work/<name>/carousel.html --format tiktok-9x16
```

Pass `--format` (`tiktok-9x16`, `ig-4x5`, `ig-3x4`, `square-1x1`, or
`editorial-clean`) to target a platform. The build lints the copy - and
`caption.md`, once you have written it - against platform limits. Fix every
error it prints. While the user reviews, build with `--watch`: the studio
reloads itself on every change and keeps their verdicts and notes.
Then open `carousel.html` and tell the user:

- **P** plays the deck as a viewer sees it - phone frame, platform UI,
  auto-advancing. Judge pacing here.
- **W** toggles horizontal swipe-strip view; the **Zoom** slider adjusts
  preview size; **← / →** reorders slides.
- **G** cycles `1:1` / `3:4` profile grid crop masks on covers; **C** cycles
  Off / TikTok / Instagram UI overlays; **X** shows safe zones.
- **F** opens Crop & Tune mode to drag photo focus / annotation coordinates
  or adjust zoom, scrim, and film grades; **E** edits text in place.
- **Keep / Change** and note box under each slide; **Approve deck** downloads
  `edits.json`.

```bash
node scripts/apply-edits.js --deck work/<name>/deck.json --edits <edits.json>
```

It merges copy edits, `focus`/`secondFocus`/`insetFocus`, `zoom`, `scrim`,
`grade`, `annotationPos`, and slide `order`, and lists what the reviewer asked
for. Repeat until it prints APPROVED. ([references/review-loop.md](references/review-loop.md))

## Phase 5 - Export and audit

```bash
node scripts/export.js --deck work/<name>/deck.json --formats tiktok-9x16,ig-4x5 --out <out>
python3 scripts/audit.py --out <out>/tiktok-9x16 --fix work/<name>/deck.json
```

`export.js` checks the safe zones (pass `--html` for single-format export or
`--deck ... --formats ...` for multi-platform batches). `audit.py` measures real
contrast for every line against the pixels behind it and the 48px / 32px size
floors; `--fix` raises the scrim on slides that fall short. **Rebuild, export
and audit again until it reports clean.**

Then look: the contact sheet, `_cover_grid.png` (the cover as the profile grid
shows it), and any slide you doubt at full size. Copy must not sit on a face
or on the subject.

## Phase 6 - Deliver

Write `caption.md` (hook line with the search keyword first, context, one
CTA, 3-5 hashtags) and a pinned comment that continues the hook. Report:

- `upload/` - the files to post, in order. **Post them in this order**; 01 is
  the cover.
- What you changed from the brief, and anything the audit flagged that you
  chose to keep.

Do not post anything for the user.

---

## Files

| Path | What it is |
|---|---|
| `scripts/frames.py` | clips -> scene-diverse best frames (ffmpeg, HDR tone-mapped), `_frames.html` picker, `--around` beats |
| `scripts/analyze.py` | photos -> palette, focus, `subjectBox`, `faceHint`, `bestBand`, `recommendedTemplates`, `suggestedGrade`, grids; upright resized copies |
| `scripts/build.js` | deck.json -> self-contained carousel.html (`--format`, `pos: "auto"`, copy lint, `--watch` live reload) |
| `scripts/gallery.js` | interactive filterable showcase of all 68 templates and 27 presets on any photo folder |
| `scripts/apply-edits.js` | merges `edits.json` copy, visual tunes (`focus`, `zoom`, `scrim`, `grade`), annotation positions, and slide `order` into `deck.json` |
| `scripts/export.js` | single or multi-platform export (`--formats`), `upload/`, cover, contact sheet, safe-zone report |
| `scripts/audit.py` | format-aware contrast and size audit of the shipped pixels; `--fix` |
| `scripts/selftest.js` | renders every template, preset, gallery, video grab and generator and checks them |
| `html/templates.css` `engine.js` `art.js` `shell.html` | the engine and interactive review studio |
| `presets/*.json` | the twenty-seven ready-made looks |
| `brand/` | brand kits |
| `scripts/carousel.py` | legacy Pillow renderer - offline, text over photo only |

References: [templates](references/templates.md) ·
[presets](references/presets.md) · [art](references/art.md) ·
[hooks](references/hooks.md) · [deck-format](references/deck-format.md) ·
[review-loop](references/review-loop.md) · [design-system](references/design-system.md) ·
[safe-zones](references/safe-zones.md) · [video](references/video.md) ·
[captions](references/captions.md) · [niches](references/niches.md) ·
[brand-kit](references/brand-kit.md)

## Limits

Cannot remove objects, cut out subjects, extend backgrounds or invent scenery -
and will not, because that needs generative imagery. It composes, treats and
redraws what the user shot.

Fonts load from Google Fonts, so the first build of a new look needs a
connection. The legacy Pillow path (`carousel.py`, see
[styles-and-filters.md](references/styles-and-filters.md)) is fully offline.
