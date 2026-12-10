# Roadmap

What is verified, what is not yet, and what might come next. Ideas and
evidence welcome - [open an issue](https://github.com/RobTar97/tiktok-photo-carousel/issues/new/choose).

## Verified

- Safe zones on a real phone (iPhone 16e) - every reservation clears what
  TikTok draws. → [Quality and testing](quality.md)
- Multi-platform HTML engine export across `tiktok-9x16` (`1080x1920`),
  `ig-4x5` (`1080x1350`), `ig-3x4` (`1080x1440`), `square-1x1` (`1080x1080`),
  and `editorial-clean`.
- Per-slide crop panning (`focus` / `secondFocus` / `insetFocus`), annotation
  dragging, zoom/scrim/film grade controls, and slide reordering in the studio.
- Every template (54), preset (20) and generator (21) renders, fits and clears
  contrast on CI across Linux, macOS and Windows.
- Scene-diverse frame extraction & `--around` ±0.3 s captures from SDR and HDR (HLG) clips.

## Not yet measured

| | Why it matters | How to settle it |
|---|---|---|
| **Profile grid crop** | Published sources disagree between 1:1 and 3:4; studio now toggles both via `G` | A screenshot of a profile grid with a published post |
| **Caption collapse** | How much of the first line shows before "more" | A screenshot of a post with a long caption |
| **Other phones** | Interface placement varies with screen shape | Screenshots from an Android phone and an older iPhone |
| **Compression of fine art** | Riso halftone, ASCII and contour lines are the most fragile under TikTok's recompression | One private post of a stress-test deck |
| **Real phone clips** | Verified on generated SDR/HDR test clips plus real desktop/phone exports | More handheld HDR clips across devices |

If you can provide any of these, please open an issue with the screenshots.

## Ideas

| Idea | Notes |
|---|---|
| A stress-test deck | the most compression-sensitive presets and the tightest positions, ready to post privately |
| More presets | drop-in Style-DNA presets extracted from real user carousels |
| A narrated video export | out of scope for photo mode, but the decks already describe a sequence |

## Out of scope

- Generating or extending images with AI.
- Posting on the user's behalf.
- Stock imagery.
