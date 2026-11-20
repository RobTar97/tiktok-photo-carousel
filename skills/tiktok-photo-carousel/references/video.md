# Frames from video

Most phone camera rolls are half video. `scripts/frames.py` pulls the best
stills out of clips - no AI, just ffmpeg and a scoring pass - so a clip is as
usable as a photo.

```bash
python3 scripts/frames.py --video IMG_2231.MOV --out ./photos
python3 scripts/frames.py --videos ./clips --out ./photos --count 8
```

Then analyse the folder like any other:

```bash
python3 scripts/analyze.py --photos ./photos --out work/analysis.json --resize work/photos
```

## What it does

1. Samples several frames a second at low resolution (capped, so long clips stay
   quick).
2. Detects **scene cuts** (perceptual dhash jump) and penalises **motion-blurred**
   frames whose sharpness drops sharply next to adjacent frames.
3. Evaluates **sharpness** (Laplacian spread) and **exposure** (penalising
   crushed shadows, blown highlights and flat frames), picking distinct scenes
   first before filling up to `--count`.
4. Extracts winners at full resolution (`--max`, default 2160) with HDR-to-SDR
   tone mapping.

Frames are named `<clip>_t<seconds>.jpg`. `frames.py` writes `_frames.json`
(with `scene`, `orient`, `sharpness`, `luma`), `_frames.png`, and a self-contained
`_frames.html` browser where each frame includes a copyable `--around` command
to pull dense neighbor beats (`±0.3s` around an almost-right expression):

```bash
python3 scripts/frames.py --video clip.mov --around 4.2 --span 0.6 --step 0.3 --out ./photos
```

## HDR

iPhones and most recent Android phones shoot HDR video (HLG or PQ) by default.
A naive frame grab from HDR comes out flat and grey, because a JPEG cannot say
"this is HDR". `frames.py` reads the transfer function with ffprobe and
tone-maps HDR to SDR (BT.709) before extracting. The log line says
`HDR->SDR` when it did.

## Options

| | Default | |
|---|---|---|
| `--count` | 8 | frames to keep per clip |
| `--min-gap` | spread evenly | minimum seconds between picks |
| `--max` | 2160 | long edge in pixels |
| `--format` | jpg | or png |
| `--around` | - | timestamp in seconds for dense neighbor capture (repeatable) |
| `--span` | 0.6 | half-window around `--around` |
| `--step` | 0.3 | interval in seconds inside `--around` window |

## Installing ffmpeg

| | |
|---|---|
| Windows | `winget install Gyan.FFmpeg` |
| macOS | `brew install ffmpeg` |
| Linux | `apt install ffmpeg` |

## Choosing among frames

The script picks sharp, well-exposed, distinct frames. It cannot tell you
which one is the *moment*. Look at `_frames.png` and judge as you would any
photo: one clear subject, a frame that makes the hook believable for the
cover, and variety across the deck. A frame of something moving often makes
a stronger cover than any still, because it looks caught rather than posed.
