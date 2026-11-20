# Design system

What separates a carousel that looks designed from one that looks generated.
The presets ([presets.md](presets.md)) already follow everything here -
read this to judge them, adjust them, or build your own.

## 1. Colour comes from the photographs

Do not open with a palette in mind. `analyze.py` pulls five dominant colours
per photo, dark to light, and `build.js` seeds `theme.palette` from slide 1.
Build the accent out of that set, or out of something genuinely present in the
photos, and the deck sits in the same world as the images.

A yellow highlight on a red building is a decision. A yellow highlight because
yellow was the default is not.

Rules:

- **`palette[0]` is the background.** It is the darkest swatch, so flat slides
  and colour blocks sit in the photos' shadow colour.
- **Accent is for one job per slide** — a highlighted word, a kicker, a rule,
  or the end card. Not all four at once.
- **Check the accent against what sits on it.** The engine picks black or
  white for `--on-accent` by real WCAG contrast (a luminance threshold got
  orange wrong - white on `#F25C2A` is 3.0:1, black is 7:1), so an end card on a pale accent
  gets dark type automatically. Do not hand-set that colour.
- Dominant colour plus one sharp accent beats four colours sharing the frame.

## 2. Type

Two faces, three at most: a display for headlines, a text face for sub lines
and quiet templates, plus mono for kickers. Handwriting is a fourth, used by
exactly two templates.

**Avoid**: Inter, Roboto, Arial, Open Sans, Montserrat, Poppins, and system
stacks. Also avoid Space Grotesk — it is the font every generator reaches for.

Pairings that hold up at 130px over a photo:

| Direction | Display | Text | Mono |
|---|---|---|---|
| Modern editorial | Bricolage Grotesque | Instrument Sans | Space Mono |
| Travel magazine | Fraunces | Public Sans | IBM Plex Mono |
| Loud / poster | Anton, Archivo Expanded | Archivo | JetBrains Mono |
| Soft / dreamcore | Fredoka, Outfit | Lora | Space Mono |
| Zine / raw | Redaction, Syne | Work Sans | Courier Prime |

### Japanese

JP is a first-class path here, not a fallback font flag.

| Use | Face |
|---|---|
| Display, modern | Zen Kaku Gothic New (700/900) |
| Display, editorial | Shippori Mincho B1 |
| Text | Zen Kaku Gothic New, Noto Sans JP |
| Warm / rounded | Zen Maru Gothic, M PLUS Rounded 1c |

- Set `theme.text` to a JP face even on a bilingual deck — Latin inside a JP
  face is better than JP falling back mid-sentence.
- JP needs looser leading than Latin: `1.3`–`1.5`, not `1.06`.
- Break lines yourself with ` // `. Browsers break CJK anywhere, which puts
  particles at the start of a line and reads badly.
- `"vertical": true` turns on vertical type (`writing-mode: vertical-rl`).
  Use it on one slide for effect, not on a whole deck, and only with a short
  line.

## 3. Texture

Flatness is what makes a render look machine-made. Every slide gets three
cheap layers:

| Layer | Default | Raise it when |
|---|---|---|
| `grain` | 0.06 | Film or nostalgia direction (0.10–0.14) |
| `vignette` | 0.35 | The subject is central and the edges are busy |
| `aberration` | off | VHS / dreamcore / liminal |
| `scanlines` | off | Same, for a harder read |

Grain at 0.06 is invisible if you look for it and obvious if you remove it.
That is the right amount.

## 4. Legibility is a floor, not a preference

TikTok's own numbers on a 1080x1920 canvas: **48px for a headline, 32px for
body text**. The stylesheet enforces the body floor absolutely - `.sub`,
`.kicker`, `.cta` and the small labels never render below 32px however far
the headline shrinks - and `scripts/audit.py` fails anything under either.

Two consequences worth knowing before you design:

- **A highlight has to carry its word.** An accent band with the text left
  white measured 2.1:1 - the highlighted word came out the hardest one on the
  slide to read. `marker` and `box` now flip the word to whichever of black or
  white reads on the accent. If you invent a highlight treatment, do the same.
- **Long copy does not shrink its way to safety.** Once the headline hits the
  floor the slide is carrying two ideas. Split it.

## 5. Contrast is measured, not guessed

Three rules the engine enforces on its own, each learned from a measured
failure:

- **Kickers over photos are labels.** Accent text set straight onto a photo is
  a gamble on the photo - red on red steel measured 1.0:1. Over a photo the
  kicker becomes a solid accent tag.
- **A highlight band is exactly the word.** Inline backgrounds paint the
  font's whole content area, which for a tall display face reaches into the
  line above. `box` and `marker` marks are inline-blocks one line tall.
- **Coloured-text highlights are checked against what they sit on.** Over a
  photo a plain highlight takes a lifted tint of the accent (brass on a bright
  window measured 1.8:1 at any scrim); on paper it takes the accent only where
  the accent holds 4.5:1, ink otherwise.
- **Grounds taken from a photo are deepened.** A palette swatch can land
  mid-grey, where nothing reads well; derived `bg` and `block` are pulled
  down until text holds.


The old renderer picked a shadow and hoped. This one measures:

- `analyze.py` reads the mean luminance and the busyness of the strip each
  text position actually sits on, and sets the scrim from both.
- `fitScrim()` in the engine points the gradient's end past the last line of
  copy, whatever size the autofit settled on.
- The sub line gets a tighter, denser shadow than the headline, because it is
  smaller and thinner and goes unreadable first.

If a slide still reads badly, the fix is the photo or the position, not more
black. A scrim above about 0.7 means the photo is fighting the copy — move the
text with `pos`, or use `frosted-card` and let the photo be atmosphere.

## 6. The cover is designed twice

On a photo post the first image is the cover, and it is seen in two shapes:
full 9:16 in the feed, and centre-cropped to 1:1 on the profile grid. The
`cover` template puts the title in the square that survives both and the swipe
cue in the band only the feed shows.

This is the one place where centring is correct - the crop is centred, so the
title has to be. Everywhere else, prefer asymmetry.

## 7. Hierarchy per slide

One idea. One emphasis. The sizes are already proportional (`sub` is 0.38 of
the headline, `kicker` is 0.20), so hierarchy is about **what you leave out**.

- A kicker and a sub and a highlight on the same slide is two too many.
- If the headline needs a comma, it probably needs to be two slides.
- The hook slide carries no kicker and no CTA. Only the hook.

## 8. Motion

The export is still images, so motion is not part of the output. The studio
animates nothing on purpose: you are judging what a viewer sees in one second,
and an entrance animation flatters a slide that will not earn that second.

## 9. Multi-platform canvases, scale modes, and photo grades

- **Five canvas profiles** (`build.js --format` / `export.js --formats`):
  `tiktok-9x16` (`1080x1920`), `ig-4x5` (`1080x1350`), `ig-3x4` (`1080x1440`),
  `square-1x1` (`1080x1080`), and `editorial-clean` (`1080x1350`, no UI chrome).
- **Smooth photo-tinted scrims**: `build.js` + `engine.js` compute `--scrim-rgb`
  from the darkened photo palette shadow colour and ease gradient stops over 7
  points so readability holds without harsh black bars.
- **Typography scale modes** (`scaleMode`): `poster` (132px ceiling),
  `editorial` (96px), `native` (68px), and `whisper` (64px) keep secondary and
  editorial slides visually balanced beside bold cover hooks.
- **Inline `_italic_` & highlights**: wrap words in `_underscores_` to render
  in `theme.serif` italic (loaded automatically with italic weights), alongside
  `highlight` modes (`plain`, `box`, `underline`, `marker`, `italic`, `pill`,
  `glass`). Latin copy also runs an automatic orphan-word guard (`\u00a0`).
- **Seven non-destructive SVG photo grades**: `natural`, `kodak-warm`,
  `fuji-matte`, `cafe-amber`, `editorial-muted`, `disposable-flash`, and
  `silver-bw` (plus `none`), applied purely via SVG filter defs in `shell.html`
  without re-encoding source images.
