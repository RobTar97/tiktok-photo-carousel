<div align="center">

# tiktok-photo-carousel

**Build TikTok and Instagram carousels with SVG illustrations, your photos or camera-roll clips.**<br>
Edit in your browser, check text against the rendered pixels and export numbered posting files. **Code-only artwork is the default.**

[![skills.sh](https://skills.sh/b/RobTar97/tiktok-photo-carousel)](https://skills.sh/RobTar97/tiktok-photo-carousel)
[![test](https://github.com/RobTar97/tiktok-photo-carousel/actions/workflows/test.yml/badge.svg)](https://github.com/RobTar97/tiktok-photo-carousel/actions/workflows/test.yml)
[![license: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
![Code first](https://img.shields.io/badge/artwork-code%20first-black)
![platforms](https://img.shields.io/badge/platforms-TikTok%209:16%20%C2%B7%20IG%204:5%20%C2%B7%203:4%20%C2%B7%201:1-3d7dff)

[Start in 60 seconds](#start-in-60-seconds) · [Presets & templates](#68-templates--27-presets) · [Interactive gallery](examples/gallery.html) · [Docs](docs/README.md) · [Changelog](CHANGELOG.md)

## Featured · Flyer Carousel

<img src="examples/renders/flyer-carousel.png" alt="Crumb House bread bus and starter jar alongside the Atarodo wrestling pepper and hot sauce bottle" width="100%">

</div>

Choose **Crumb House** for a process or **Atarodo** for a character-led product story.
Follow the [title and writing guide](skills/tiktok-photo-carousel/references/writing.md) for every style.
Both ship with editable copy, 12 hand-coded SVG scenes and bundled fonts.
The examples run offline with no photos, PDF, API key or image model.

| Style | Templates | Try it |
|---|---|---|
| **Crumb House** | `cover-crumb-house` · `crumb-house` | [Eight-slide bakery story](skills/tiktok-photo-carousel/examples/crumb-house.json) |
| **Atarodo** | `cover-atarodo` · `atarodo` | [Five-slide hot sauce story](skills/tiktok-photo-carousel/examples/atarodo.json) |

Ask your agent to **“Make a Flyer Carousel in Crumb House style, using code only.”**
After [setup](#start-in-60-seconds), run this from the repo root to export Instagram and TikTok versions.

```sh
node skills/tiktok-photo-carousel/scripts/export.js --deck skills/tiktok-photo-carousel/examples/crumb-house.json --formats ig-4x5,tiktok-9x16 --out work/bakery --strict
python skills/tiktok-photo-carousel/scripts/audit.py --out work/bakery/ig-4x5 --strict
python skills/tiktok-photo-carousel/scripts/audit.py --out work/bakery/tiktok-9x16 --strict
```

Review each format’s contact sheet. Post the numbered JPEGs in its `upload/` folder in order.

> **Optional AI artwork** requires an explicit request. Providers may charge for generation and platforms may apply an AI label. Review disclosure settings before posting. [Illustration options, source tags and posting guide](skills/tiktok-photo-carousel/references/flyer-carousel.md)

<div align="center">

<table>
<tr>
<td width="34%" align="center" valign="top">
<img src="examples/renders/presets-loop.gif" alt="15 presets cycling on the same demo photograph" width="280">
<br>
<sub><b>Same photo, one-word style change.</b><br>15 presets from editorial serif to Riso halftone and topographic contour lines.</sub>
</td>
<td width="66%" align="center" valign="top">
<img src="examples/renders/studio-loop.gif" alt="Browser review studio modes: swipe strip, crop and tune, TikTok and IG chrome, play mode" width="100%">
<br>
<sub><b>Interactive Studio before export.</b><br>Swipe strip (<code>W</code>), drag-to-crop &amp; film grades (<code>F</code>), TikTok/IG UI check (<code>C</code>), profile crop mask (<code>G</code>), auto-play preview (<code>P</code>).</sub>
</td>
</tr>
</table>

</div>

---

## Why creators and builders use this

Most carousel workflows force an awkward trade-off: **AI generators** invent plastic photos that look nothing like your brand, while **manual editors** bury text under TikTok's icon column or leave unreadable contrast over bright skies.

| | AI Carousel Generators | Manual Canva / Figma | `tiktok-photo-carousel` |
|---|---|---|---|
| **Photography source** | Synthetic / stock faces | Your photos | **Strictly yours** (photos, extracted video stills, code-drawn art from your frames) |
| **Safe-zone compliance** | Guessed | Manual guides per slide | **Verified per pixel** (TikTok specs checked on iPhone 16e + IG `4:5` / `3:4` / `1:1`) |
| **Contrast over bright photos** | Baked flat or muddy | Trial and error | **Measured WCAG ratio** on background plates + auto-tuned `--fix` scrims |
| **Review & revision speed** | Regenerate whole deck | Drag layers one by one | **Local browser studio**: edit inline (`E`), pan crops (`F`), preview chrome (`C`), re-export cleanly |
| **What it won't do** | — | — | **Honest boundary:** never invents scenery, removes objects, or auto-posts to your account |

---

## Start in 60 seconds

Install the skill once:

```bash
npx skills add RobTar97/tiktok-photo-carousel --skill tiktok-photo-carousel
```

Install dependencies inside `skills/tiktok-photo-carousel/`:

```bash
npm install && npx playwright install chromium   # browser rendering & export
pip install -r requirements.txt                  # photo analysis & pixel contrast audit
node scripts/selftest.js                         # verifies everything locally
```

Point your agent at any folder of real photos and phone clips:

> Make a carousel from `./osaka-trip` for TikTok and IG 4:5. Architecture walk guide, goal is saves.

Want to browse styles before making a deck? Generate and open the local interactive browser showcase:

```bash
npm run gallery   # opens examples/gallery.html (all 68 templates and 27 presets)
```

Full walkthrough: **[Getting started](docs/getting-started.md)** · **[Workflow](docs/workflow.md)**

---

## How one deck goes from camera roll to `upload/`

Two short review gates keep you in control of look and copy while scripts measure crop safety, typography floors (`48px` headline / `32px` body), and pixel contrast behind your text:

```mermaid
flowchart LR
    A["Brief + Clips/Photos<br><sub>frames.py · analyze.py</sub>"] --> B["3 Hooks + 3-Style Board<br><sub>Gate 1: pick direction</sub>"]
    B --> C{{"Browser Review Studio<br><sub>P play · W strip · F crop/grade · E edit</sub>"}}
    C -->|"edits.json"| C
    C -->|"Approved"| D["Multi-Format Export + Audit<br><sub>export.js · audit.py --fix</sub>"]
    D --> E(["upload/ + caption.md<br><sub>numbered in posting order</sub>"])
```

---

## 68 templates & 27 presets

<img src="examples/renders/presets.png" alt="Twenty-five style presets demonstrated on sample slides" width="100%">

<sub><b>27 presets</b> — one keyword sets display/body/italic serif fonts, colour tokens, grain, film grade, and seeded code-drawn art. Every preset stays scannable and adapts its contrast from the photo itself.</sub>

<br><br>

<img src="examples/renders/templates.png" alt="A selection of photo carousel layouts" width="100%">

<sub><b>68 layouts</b> — including <b>21 covers</b> built for profile-grid crops, video-frame <code>triptych-strip</code> &amp; <code>contact-sheet</code> grids, <code>native-caption</code> pills, <code>spec-card</code> facts, continuous <code>seamless-pan</code> swipes, and <code>photo-close</code> endings. → <a href="skills/tiktok-photo-carousel/references/templates.md">Full template catalogue</a></sub>

### Three fast ways to pick a look

1. **Pick a preset name** — e.g. `atlas` (editorial serif), `contour` (topographic photo lines), `riso` (two-ink halftone), `fieldnotes` (hand-circled callouts), or `washi` (Japanese vertical/mincho).
2. **Filter interactively** — open `examples/gallery.html` (`npm run gallery`), switch between **9:16 / 4:5 / 3:4 / 1:1**, preview film grades, and copy any template's JSON snippet in one click.
3. **Match your own screenshots (Style-DNA)** — supply real slideshow examples you like; the agent extracts typography, scrim, grade, and geometry via the [Style-DNA schema](skills/tiktok-photo-carousel/references/reference-styles.md#style-dna-reference-schema) into a reusable JSON preset without flattening screenshots into pixels.

<details>
<summary><b>Browse the 5 reference-led style families (Sunlit, Together, Harvest, Weekender, Dew)</b></summary>

<br>

- **Sunlit (travel & island guides)** — warm photos, cream serif headlines, yellow italic ribbon labels (`cover-ribbon`, `ribbon-destination`, `ribbon-tip`).
  [Demo deck](examples/decks/sunlit.json) · [Reference breakdown](skills/tiktok-photo-carousel/references/reference-styles.md#sunlit--camiguin-travel-reference)<br>
  <img src="examples/renders/sunlit.png" alt="Sunlit layouts on synthetic demo photos" width="540">

- **Together (date ideas & activity lists)** — muted frames, butter-yellow italic serif titles, numbered steps, quiet parenthetical closer (`cover-italic`, `numbered-moment`, `soft-close`).
  [Demo deck](examples/decks/together.json) · [Reference breakdown](skills/tiktok-photo-carousel/references/reference-styles.md#together--date-ideas-reference)<br>
  <img src="examples/renders/together.png" alt="Together layouts on synthetic demo photos" width="540">

- **Harvest (markets, food & makers)** — cream brush capitals, typewriter strips, offset photo collages (`cover-brush`, `collage-right`, `collage-foot`).
  [Demo deck](examples/decks/harvest.json) · [Reference breakdown](skills/tiktok-photo-carousel/references/reference-styles.md#harvest--bohol-market-reference)<br>
  <img src="examples/renders/harvest.png" alt="Harvest layouts on synthetic demo photos" width="540">

- **Weekender (candid photo diary)** — restrained mono captions, inline emoji, clean 50/50 split stacks (`cover-diary`, `diary-note`, `diary-stack`).
  [Demo deck](examples/decks/weekender.json) · [Reference breakdown](skills/tiktok-photo-carousel/references/reference-styles.md#weekender--outdoor-date-diary-reference)<br>
  <img src="examples/renders/weekender.png" alt="Weekender layouts on synthetic demo photos" width="540">

- **Dew (routines & annotated stories)** — stacked frames with rounded white sans type and repositionable translucent callout labels (`cover-routine`, `routine-pair`, `routine-note`).
  [Demo deck](examples/decks/dew.json) · [Reference breakdown](skills/tiktok-photo-carousel/references/reference-styles.md#dew--annotated-skincare-reference)<br>
  <img src="examples/renders/dew.png" alt="Dew layouts on synthetic demo photos" width="540">

</details>

---

## Built-in safety & quality checks

- **Video frame extraction (`frames.py`)** — detects scene cuts (`dhash`), penalizes motion-blurred transitions, tone-maps phone HDR (HLG/PQ) to SDR, and builds a clickable `_frames.html` picker with `--around` ±0.3 s neighbor grabs.
- **Saliency & orientation matching (`analyze.py`)** — measures `subjectBox`, light/skin region hints, calmest text band (`pos: "auto"`), recommended templates by aspect ratio, and photo-derived palettes.
- **Measured contrast & phone-verified safe zones** — TikTok 9:16 safe margins checked on an iPhone 16e draft post, plus Instagram `4:5`, `3:4`, and `1:1` profiles; every exported slide is audited against background plates before delivery.
- **Cross-OS CI suite (`selftest.js`)** — covers all layouts, 27 presets and 21 code-drawn art generators, drives Studio interactions, tests multi-platform export, video frame capture, and the interactive gallery on Linux, macOS, and Windows.

---

## Documentation

| Topic | Guides & Specs |
|---|---|
| **Start & use** | [Getting started](docs/getting-started.md) · [Workflow](docs/workflow.md) · [FAQ](docs/faq.md) · [Troubleshooting](docs/troubleshooting.md) |
| **Templates & style** | [Templates (68)](skills/tiktok-photo-carousel/references/templates.md) · [Presets (27)](skills/tiktok-photo-carousel/references/presets.md) · [Code-drawn art (21)](skills/tiktok-photo-carousel/references/art.md) · [Design system](skills/tiktok-photo-carousel/references/design-system.md) · [Style-DNA & references](skills/tiktok-photo-carousel/references/reference-styles.md) |
| **Copy & structure** | [Hooks](skills/tiktok-photo-carousel/references/hooks.md) · [Captions](skills/tiktok-photo-carousel/references/captions.md) · [Niches](skills/tiktok-photo-carousel/references/niches.md) · [Brand kits](skills/tiktok-photo-carousel/references/brand-kit.md) |
| **Architecture & QA** | [How it works](docs/how-it-works.md) · [deck.json format](skills/tiktok-photo-carousel/references/deck-format.md) · [Safe zones](skills/tiktok-photo-carousel/references/safe-zones.md) · [Review loop](skills/tiktok-photo-carousel/references/review-loop.md) · [Video extraction](skills/tiktok-photo-carousel/references/video.md) · [Quality & testing](docs/quality.md) |
| **Project** | [Docs index](docs/README.md) · [Examples](examples/README.md) · [Changelog](CHANGELOG.md) · [Roadmap](docs/roadmap.md) · [Contributing](CONTRIBUTING.md) |

## Repository layout

```text
skills/tiktok-photo-carousel/   the installable skill
  SKILL.md                      agent workflow (Phase 0 to Phase 6)
  html/                         templates, engine, seeded vector/photo art, studio shell
  presets/                      15 JSON style presets
  scripts/                      frames, analyze, build, gallery, apply-edits, export, audit, selftest
  references/                   agent specifications read on demand
docs/                           human guides, architecture and FAQ
examples/                       MIT-licensed demo photos, decks, renders, GIF loops and gallery.html
.github/                        CI across Linux, macOS and Windows
```

## Contributing & License

Presets, templates, art generators, and niche playbooks are welcome — `npm test` renders and audits every addition automatically. Start with **[CONTRIBUTING.md](CONTRIBUTING.md)**.

[MIT](LICENSE). Bundled fonts for the offline Pillow fallback are under the SIL Open Font License 1.1 (`skills/tiktok-photo-carousel/fonts/OFL-*.txt`). Demo photos in `examples/photos/` are generated by code and included under this repo's MIT license; private photos and reference screenshots are never bundled.
