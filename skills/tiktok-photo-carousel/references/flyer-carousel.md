# Flyer Carousel

Use **Crumb House** for a numbered process, recipe or price breakdown. Use **Atarodo** for a character-led story, product launch or joke. Both start with editable type and original SVG scenes. The sample stories adapt Koladele Olaitan’s *AI Design Kit* examples. Replace the demo handles, offers and story details before posting.

| Style | Cover | Inside and close | Example |
|---|---|---|---|
| Crumb House | `cover-crumb-house` | `crumb-house` | [Eight slides](../examples/crumb-house.json) |
| Atarodo | `cover-atarodo` | `atarodo` | [Five slides](../examples/atarodo.json) |

## Make a deck

Copy an example into a work folder. Set `theme.preset` to the style name in lowercase with hyphens. With that preset, omitted template names resolve to a cover first and inside layouts after it. Use `handle` at deck or slide level. The footer shows the swipe cue on the cover and page numbers on following slides.

```json
{
  "title": "Morning bake",
  "format": "ig-4x5",
  "handle": "@yourbakery",
  "theme": { "preset": "crumb-house" },
  "slides": [
    { "role": "cover", "scene": "bus", "text": "Why the wait?", "sub": "Follow a loaf through the night." },
    { "role": "build", "scene": "cold", "variant": "split", "text": "A cold night.", "sub": "The dough rests in the fridge.", "bg": "#132259" },
    { "role": "cta", "variant": "close", "text": "Save a slice.", "sub": "Send us your pickup time.", "bg": "#F6C700" }
  ]
}
```

- Pick a `scene` from `bus`, `starter`, `flour`, `cold`, `loaf`, `compare`, `crumbs`, `wrestler`, `heat`, `hose`, `tea` or `bottle`. Both styles accept every scene. For a new subject, draw a matching SVG in `html/flyers.js` or supply your own transparent PNG in `photo`.
- Default slides put the art below the text. Use `variant: "split"` for a short headline beside a portrait. Use `variant: "close"` for a type-only ending. Keep the headline short and add deliberate line breaks with ` // `.
- Use `bg` for a solid hex ground. The renderer picks light or dark type. The cover keeps its headline and art in the profile crop. Check long handles, line breaks, icon overlays and the actual export before publishing.

## Preview and export

Run from the installed skill directory. Replace the example path with your working deck. Use a fresh output directory per revision to keep earlier slide files separate.

```sh
node scripts/build.js --deck examples/crumb-house.json --out work/preview.html --strict
node scripts/export.js --deck examples/crumb-house.json --formats ig-4x5,tiktok-9x16 --out work/bake --strict
python scripts/audit.py --out work/bake/ig-4x5 --strict
python scripts/audit.py --out work/bake/tiktok-9x16 --strict
```

Review `_report.json`, the cover crop and contact sheet. Use each format’s `upload/` JPEGs in numeric order. PNGs are also exported. Publishing is manual.

## Optional AI artwork

**AI warning.** Generating an illustration sends the written brief to the provider and may cost money. Platforms may label the post as AI-generated. Review the image and the platform’s disclosure settings before posting. Keep private photos and previews local.

Default builds and exports use code. Only generate an image when the user explicitly requests it. Show the warning first. Use the following command to prepare a text-only brief. Select `codex` for native Codex image generation or `antigravity` for native Nano Banana. The host agent passes the printed brief to its own image tool and saves the result locally.

```sh
node scripts/flyer-art.js --style atarodo --subject "a pepper juggling three limes" --provider codex
```

For Claude Code or another agent with an authenticated Codex CLI and image generation access, the explicit command below requests one PNG in a new folder. Omit `--generate` to print the brief only. If generation is unavailable, report that and use the original SVG scene.

```sh
node scripts/flyer-art.js --style atarodo --subject "a pepper juggling three limes" --provider codex-cli --generate --out work/pepper
```

Place the approved PNG in the deck’s photo folder and set both `"photo": "artwork.png"` and `"artworkSource": "ai"` on that slide. The source tag drives the Studio warning, export message and one-based `aiSlides` report. It is a manual declaration. Remove both fields to restore code art. Keep every headline, footer and call to action in the deck.
