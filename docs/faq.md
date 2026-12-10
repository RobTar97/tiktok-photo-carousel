# FAQ

### Does it use AI to make images?

No. Every image is a photo you took, a frame from your own video, or a
drawing made by code from your photo - contour lines traced from its light,
halftone dots, ASCII characters, pixel tiles - or a decoration drawn by code
(pen marks, seals, grids). The agent writes copy and makes design decisions;
it never generates imagery, and it will not invent scenery.

### Then what does the agent actually do?

Judgment: which frames to keep, what order, the hook and the copy, which
look, which layout for each slide, and reading the checks. The measuring -
crop, contrast, type size, safe zones - is done by code.

### Does it post to TikTok for me?

No. It hands you `upload/` - the slides numbered in posting order - and a
caption. You post them.

### Why HTML instead of an image library?

Real layout, real typography, Japanese line breaking, SVG and blend modes,
then exact pixels via Playwright. The v1 image-library renderer could only
put text over a photo. See [How it works](how-it-works.md).

### Does it work offline?

After the first build of a look, mostly: fonts load from Google Fonts. Set
`theme.fontSource: "local"` and supply your own fonts to stay fully offline.
The legacy Pillow renderer (`scripts/carousel.py`) is offline by design.

### Japanese?

Yes, as a first-class path: Japanese fonts in the `washi` preset, looser
leading, line breaks only where you put them, vertical type, and Japanese hook
patterns in [Hooks](../skills/tiktok-photo-carousel/references/hooks.md).

### Instagram?

Yes. The HTML engine natively supports `tiktok-9x16` (`1080x1920`), `ig-4x5`
(`1080x1350`), `ig-3x4` (`1080x1440`), `square-1x1` (`1080x1080`), and
`editorial-clean` (`1080x1350`, chrome-free). Pass `--format` to `build.js` or
batch export multiple ratios in one run via `export.js --formats tiktok-9x16,ig-4x5`.

### Can I use my brand's fonts and colours?

Yes - a [brand kit](../skills/tiktok-photo-carousel/references/brand-kit.md)
layers over any preset: your fonts and colours, the preset's art.

### How many slides?

3 to 35 on TikTok, up to 20 on Instagram carousels. Swipe-through drops off
past about 10; the build warns above 12.

### What if I do not like any of the three directions?

Say so. Ask for a mix ("A's type with C's colours"), browse all templates and presets
combinations locally in `examples/gallery.html` (`npm run gallery`), or supply
your own reference slideshows to extract a custom preset via the
[Style-DNA schema](../skills/tiktok-photo-carousel/references/reference-styles.md#style-dna-reference-schema).

### Can I edit the text and crops myself?

Yes: press **E** in the studio to edit any text (including Dew's labels), press
**F** to pan photo crops (`focus`), drag annotations into place, adjust
zoom/scrim/film grade sliders, and use `←` / `→` to reorder slides. All edits
come back in `edits.json` and `apply-edits.js` merges them into `deck.json`.

### How do I know it is readable?

The audit measures it - contrast against the actual pixels, minimum sizes -
and fixes what it can. See [Quality and testing](quality.md).

### Is my data sent anywhere?

No. Scripts read only the files you point them at and write only where you
tell them. Originals are never modified. The one network request is the
Google Fonts stylesheet. See [SECURITY.md](../SECURITY.md).
