#!/usr/bin/env python3
"""Pull the best still frames out of video clips - no AI, just ffmpeg.

For each clip it samples a few frames a second, detects scene cuts and
motion-blurred transitions, drops near-duplicates, spreads the picks across
scenes and time, then extracts the winners at full resolution. Phone HDR
(HLG / PQ) is tone-mapped to SDR, so frames do not come out washed-out grey.
Use --around <sec> to extract tight neighbor beats (+/-0.3s) around a moment.

Usage:
    python scripts/frames.py --video clip.mov --out ./photos
    python scripts/frames.py --videos ./clips --out ./photos --count 8
    python scripts/frames.py --video clip.mov --around 4.2 --span 0.6 --step 0.3 --out ./photos

Then run analyze.py on --out like any other photo folder.

Options:
    --count N      frames to keep per clip (default 8)
    --min-gap S    minimum seconds between picks (default: spread evenly)
    --max PX       long edge of the extracted frames (default 2160)
    --format       jpg | png (default jpg)
    --around S     extract dense neighbor frames around timestamp S (repeatable)
    --span S       half-window in seconds for --around (default 0.6)
    --step S       step in seconds for --around (default 0.3)

Needs ffmpeg and ffprobe on PATH:
    Windows: winget install Gyan.FFmpeg     macOS: brew install ffmpeg
    Linux:   apt install ffmpeg
"""
import argparse
import html as html_lib
import json
import os
import shutil
import subprocess
import sys
import tempfile

try:
    from PIL import Image, ImageFilter, ImageOps, ImageStat
except ImportError:
    sys.exit("Pillow is required: pip install -r requirements.txt")

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    sys.stderr.reconfigure(encoding="utf-8", errors="replace")

VIDEO_EXT = (".mp4", ".mov", ".m4v", ".mkv", ".webm", ".avi", ".mts", ".3gp")
LAPLACE = ImageFilter.Kernel((3, 3), [0, 1, 0, 1, -4, 1, 0, 1, 0], scale=1, offset=128)


def need(tool):
    if not shutil.which(tool):
        sys.exit("%s not found. Install ffmpeg:\n"
                 "  Windows: winget install Gyan.FFmpeg\n"
                 "  macOS:   brew install ffmpeg\n"
                 "  Linux:   apt install ffmpeg" % tool)


def probe(path):
    """Duration and whether the stream is HDR."""
    out = subprocess.run(
        ["ffprobe", "-v", "error", "-select_streams", "v:0",
         "-show_entries", "stream=color_transfer,color_primaries,width,height:format=duration",
         "-of", "json", path],
        capture_output=True, text=True, encoding="utf-8", errors="replace")
    if out.returncode != 0:
        raise RuntimeError(out.stderr.strip() or "ffprobe failed")
    info = json.loads(out.stdout or "{}")
    st = (info.get("streams") or [{}])[0]
    dur = float((info.get("format") or {}).get("duration") or 0)
    hdr = st.get("color_transfer") in ("arib-std-b67", "smpte2084")
    return dur, hdr


def tonemap_chain(hdr):
    """HLG/PQ -> SDR BT.709. Without it a phone's HDR clip extracts as flat
    grey, because the PNG/JPEG has no way to say 'this is HDR'."""
    if not hdr:
        return ""
    return ("zscale=t=linear:npl=100,format=gbrpf32le,zscale=p=bt709,"
            "tonemap=tonemap=hable:desat=0,zscale=t=bt709:m=bt709:r=tv,format=yuv420p,")


def score(img):
    """Sharpness (Laplacian spread) scaled by how well exposed the frame is."""
    g = img.convert("L")
    sharp = ImageStat.Stat(g.filter(LAPLACE)).stddev[0]
    st = ImageStat.Stat(g)
    mean, spread = st.mean[0], st.stddev[0]
    exposure = 1.0
    if mean < 45:
        exposure = max(0.15, mean / 45)                  # crushed shadows
    elif mean > 215:
        exposure = max(0.15, (255 - mean) / 40)          # blown highlights
    flat = min(1.0, spread / 38)                         # fog, a lens cap, a wall
    return sharp * exposure * (0.4 + 0.6 * flat), sharp, mean


def dhash(img):
    g = img.convert("L").resize((9, 8), Image.LANCZOS)
    px = list(g.tobytes())
    bits = 0
    for y in range(8):
        for x in range(8):
            bits = (bits << 1) | (px[y * 9 + x] > px[y * 9 + x + 1])
    return bits


def hamming(a, b):
    return bin(a ^ b).count("1")


def fmt_ts(sec):
    mins = int(sec // 60)
    rem = sec - mins * 60
    return "%02d:%04.1f" % (mins, rem)


def orient_of(w, h):
    if h > w * 1.05:
        return "portrait"
    if w > h * 1.05:
        return "landscape"
    return "square"


def extract_frame(video, t, dest, max_px, fmt, hdr):
    vf = tonemap_chain(hdr) + ("scale='if(gt(iw,ih),min(%d,iw),-2)':'if(gt(iw,ih),-2,min(%d,ih))'" % (max_px, max_px))
    cmd = ["ffmpeg", "-v", "error", "-y", "-ss", "%.3f" % t, "-i", video, "-frames:v", "1", "-vf", vf]
    cmd += (["-q:v", "2"] if fmt == "jpg" else [])
    cmd.append(dest)
    r = subprocess.run(cmd, capture_output=True, text=True, encoding="utf-8", errors="replace")
    return r.returncode == 0 and os.path.exists(dest)


def pick(video, out_dir, count, min_gap, max_px, fmt):
    dur, hdr = probe(video)
    if dur <= 0:
        print("  SKIP %s (no duration)" % os.path.basename(video))
        return []
    stem = os.path.splitext(os.path.basename(video))[0]
    # A few candidates a second, capped so a long clip stays quick.
    rate = min(4.0, 360.0 / dur)
    tmp = tempfile.mkdtemp(prefix="frames_")
    try:
        cmd = ["ffmpeg", "-v", "error", "-i", video, "-vf",
               tonemap_chain(hdr) + "fps=%.4f,scale=360:-2" % rate,
               "-q:v", "4", os.path.join(tmp, "c_%05d.jpg")]
        r = subprocess.run(cmd, capture_output=True, text=True, encoding="utf-8", errors="replace")
        if r.returncode != 0:
            print("  SKIP %s (%s)" % (os.path.basename(video), r.stderr.strip()[:200]))
            return []
        cands = []
        for f in sorted(os.listdir(tmp)):
            n = int(f[2:7])
            t = (n - 1) / rate + 0.5 / rate
            with Image.open(os.path.join(tmp, f)) as im:
                im.load()
                sc, sharp, mean = score(im)
                cands.append({"t": round(min(t, max(0.05, dur - 0.05)), 2), "score": sc,
                              "sharp": sharp, "luma": mean, "hash": dhash(im)})
    finally:
        shutil.rmtree(tmp, ignore_errors=True)

    if not cands:
        return []
    cands.sort(key=lambda c: c["t"])
    scene = 1
    for idx, c in enumerate(cands):
        if idx > 0 and hamming(cands[idx - 1]["hash"], c["hash"]) >= 18:
            scene += 1
        c["scene"] = scene
    for idx, c in enumerate(cands):
        nbrs = [cands[j]["sharp"] for j in (idx - 1, idx + 1)
                if 0 <= j < len(cands) and cands[j]["scene"] == c["scene"]]
        c["eff_score"] = c["score"] * 0.65 if (nbrs and c["sharp"] < 0.70 * max(nbrs)) else c["score"]

    gap = min_gap if min_gap is not None else max(0.6, dur / (count * 1.6))
    best = sorted(cands, key=lambda c: -c["eff_score"])
    floor = best[0]["eff_score"] * 0.25          # never keep a frame 4x worse than the best
    chosen = []

    def accept(c):
        if len(chosen) >= count or c["eff_score"] < floor:
            return False
        if any(abs(c["t"] - k["t"]) < gap for k in chosen):
            return False
        if any(hamming(c["hash"], k["hash"]) < 10 for k in chosen):
            return False
        chosen.append(c)
        return True

    # Pass 1: pull the sharpest clean frame from distinct scenes first.
    seen_scenes = {}
    for c in best:
        if c["scene"] not in seen_scenes:
            seen_scenes[c["scene"]] = c
    for c in seen_scenes.values():
        if len(chosen) >= count:
            break
        accept(c)
    # Pass 2: fill remaining budget with the highest overall frames.
    for c in best:
        if len(chosen) >= count:
            break
        if c not in chosen:
            accept(c)
    chosen.sort(key=lambda c: c["t"])

    saved = []
    for c in chosen:
        name = "%s_t%06.2f.%s" % (stem, c["t"], fmt)
        dest = os.path.join(out_dir, name)
        if extract_frame(video, c["t"], dest, max_px, fmt, hdr):
            with Image.open(dest) as ex:
                ew, eh = ex.size
            saved.append({"file": name, "video": os.path.basename(video), "t": c["t"],
                          "scene": c["scene"], "orient": orient_of(ew, eh),
                          "score": round(c["eff_score"], 1), "sharpness": round(c["sharp"], 1),
                          "luma": round(c["luma"], 1), "hdr": hdr})
    print("  %-40s %5.1fs  %s%d candidates -> %d scenes -> %d frames" %
          (os.path.basename(video)[:40], dur, "HDR->SDR  " if hdr else "", len(cands), scene, len(saved)))
    return saved


def pick_around(video, out_dir, around_times, span, step, max_px, fmt):
    dur, hdr = probe(video)
    if dur <= 0:
        print("  SKIP %s (no duration)" % os.path.basename(video))
        return []
    stem = os.path.splitext(os.path.basename(video))[0]
    step = max(0.05, step)
    stamps = set()
    for center in around_times:
        t = center - span
        while t <= center + span + 1e-6:
            stamps.add(round(max(0.05, min(max(0.05, dur - 0.05), t)), 2))
            t += step
    saved = []
    for t in sorted(stamps):
        name = "%s_around_t%06.2f.%s" % (stem, t, fmt)
        dest = os.path.join(out_dir, name)
        if extract_frame(video, t, dest, max_px, fmt, hdr):
            with Image.open(dest) as ex:
                sc, sharp, mean = score(ex)
                ew, eh = ex.size
            saved.append({"file": name, "video": os.path.basename(video), "t": t,
                          "scene": 0, "orient": orient_of(ew, eh),
                          "score": round(sc, 1), "sharpness": round(sharp, 1),
                          "luma": round(mean, 1), "hdr": hdr})
    print("  %-40s %5.1fs  %saround %s -> %d neighbor frame(s)" %
          (os.path.basename(video)[:40], dur, "HDR->SDR  " if hdr else "",
           ",".join("%.2f" % x for x in around_times), len(saved)))
    return saved


def contact(out_dir, rows):
    if not rows:
        return
    from PIL import ImageDraw
    cols, cw, ch = 4, 270, 480
    n = len(rows)
    sheet = Image.new("RGB", (cols * cw, ((n + cols - 1) // cols) * (ch + 28)), (14, 14, 16))
    d = ImageDraw.Draw(sheet)
    for i, r in enumerate(rows):
        with Image.open(os.path.join(out_dir, r["file"])) as im:
            im = ImageOps.contain(im.convert("RGB"), (cw - 10, ch - 10), Image.LANCZOS)
            x, y = (i % cols) * cw, (i // cols) * (ch + 28)
            d.rectangle((x + 4, y + 4, x + cw - 5, y + ch - 5), fill=(24, 24, 28))
            sheet.paste(im, (x + 5 + (cw - 10 - im.width) // 2, y + 5 + (ch - 10 - im.height) // 2))
            sc_tag = "S%d" % r["scene"] if r.get("scene") else "ADJ"
            ori = {"portrait": "9:16", "landscape": "16:9", "square": "1:1"}.get(r.get("orient", ""), "")
            label = "%s %s %s s%d" % (fmt_ts(r["t"]), sc_tag, ori, r["sharpness"])
            d.text((x + 8, y + ch + 7), label[:34], fill=(225, 225, 225))
    sheet.save(os.path.join(out_dir, "_frames.png"))


def picker_html(out_dir, rows):
    if not rows:
        return
    cards = []
    for r in rows:
        cmd = 'python scripts/frames.py --video "%s" --around %.2f --out "%s"' % (
            r["video"], r["t"], os.path.basename(os.path.abspath(out_dir)) or "photos")
        sc_badge = ("Scene " + str(r["scene"])) if r.get("scene") else "Neighbor"
        cards.append(
            '<article class="card">'
            '<div class="thumb"><img src="' + html_lib.escape(r["file"]) + '" alt=""></div>'
            '<div class="meta">'
            '<div class="top"><b>' + html_lib.escape(fmt_ts(r["t"])) + '</b>'
            '<span>' + html_lib.escape(sc_badge) + ' · ' + html_lib.escape(r.get("orient", "")) + '</span></div>'
            '<div class="sub">' + html_lib.escape(r["file"]) + '</div>'
            '<div class="stats">sharp ' + str(r["sharpness"]) + ' · luma ' + str(r["luma"]) + '</div>'
            '<button type="button" data-cmd="' + html_lib.escape(cmd) + '">Copy --around cmd</button>'
            '</div></article>'
        )
    doc = (
        "<!DOCTYPE html><html><head><meta charset='utf-8'>"
        "<title>Extracted Video Frames</title><style>"
        "*{box-sizing:border-box}body{margin:0;background:#101013;color:#eae8e3;"
        "font:13.5px/1.45 ui-sans-serif,system-ui,sans-serif;padding:24px}"
        "header{display:flex;align-items:baseline;gap:12px;margin-bottom:20px}"
        "h1{margin:0;font-size:18px}header span{color:#8e8b85}"
        ".grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:18px}"
        ".card{background:#18181d;border:1px solid #2a2a32;border-radius:12px;overflow:hidden;display:flex;flex-direction:column}"
        ".thumb{aspect-ratio:3/4;background:#0c0c0f;display:grid;place-items:center;overflow:hidden}"
        ".thumb img{width:100%;height:100%;object-fit:contain}"
        ".meta{padding:10px 12px;display:flex;flex-direction:column;gap:5px}"
        ".top{display:flex;justify-content:space-between;align-items:center}.top span{font-size:11.5px;color:#9a9790}"
        ".sub{font-size:11px;color:#8e8b85;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}"
        ".stats{font-size:11.5px;color:#c9c5bc}"
        "button{margin-top:4px;font:inherit;font-size:11.5px;padding:6px 8px;border-radius:7px;"
        "border:1px solid #32323c;background:#23232a;color:#eae8e3;cursor:pointer}"
        "button:hover{background:#30303a}"
        "</style></head><body><header><h1>Video Frame Picker</h1>"
        "<span>" + str(len(rows)) + " frame(s) · copy --around command to grab ±0.3s beats</span></header>"
        "<div class='grid'>" + "".join(cards) + "</div><script>"
        "document.querySelectorAll('[data-cmd]').forEach(function(b){b.onclick=function(){"
        "if(navigator.clipboard)navigator.clipboard.writeText(b.dataset.cmd);"
        "b.textContent='Copied!';setTimeout(function(){b.textContent='Copy --around cmd';},1400);};});"
        "</script></body></html>"
    )
    with open(os.path.join(out_dir, "_frames.html"), "w", encoding="utf-8") as fh:
        fh.write(doc)


def main():
    ap = argparse.ArgumentParser(description=__doc__,
                                 formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--video", action="append", default=[], help="a clip (repeatable)")
    ap.add_argument("--videos", help="a folder of clips")
    ap.add_argument("--out", required=True, help="where the frames go - usually the photos folder")
    ap.add_argument("--count", type=int, default=8)
    ap.add_argument("--min-gap", type=float, default=None)
    ap.add_argument("--max", type=int, default=2160)
    ap.add_argument("--format", choices=["jpg", "png"], default="jpg")
    ap.add_argument("--around", type=float, action="append", default=[], help="grab neighbor frames around timestamp (s)")
    ap.add_argument("--span", type=float, default=0.6, help="half-window in seconds for --around")
    ap.add_argument("--step", type=float, default=0.3, help="step in seconds for --around")
    a = ap.parse_args()

    need("ffmpeg"); need("ffprobe")
    clips = list(a.video)
    if a.videos:
        if not os.path.isdir(a.videos):
            sys.exit("No such folder: " + a.videos)
        clips += [os.path.join(a.videos, f) for f in sorted(os.listdir(a.videos))
                  if f.lower().endswith(VIDEO_EXT)]
    if not clips:
        sys.exit("No clips given. Use --video FILE or --videos FOLDER.")
    os.makedirs(a.out, exist_ok=True)

    rows = []
    for c in clips:
        try:
            if a.around:
                rows += pick_around(c, a.out, a.around, a.span, a.step, a.max, a.format)
            else:
                rows += pick(c, a.out, a.count, a.min_gap, a.max, a.format)
        except Exception as e:                       # one bad clip must not stop the rest
            print("  SKIP %s (%s)" % (os.path.basename(c), e))

    log = os.path.join(a.out, "_frames.json")
    with open(log, "w", encoding="utf-8") as fh:
        json.dump(rows, fh, indent=1, ensure_ascii=False)
    contact(a.out, rows)
    picker_html(a.out, rows)
    print("\n%d frame(s) -> %s" % (len(rows), a.out))
    if rows:
        print("contact sheet: %s" % os.path.join(a.out, "_frames.png"))
        print("frame picker:  %s" % os.path.join(a.out, "_frames.html"))
        print("next: python scripts/analyze.py --photos %s --out <work>/analysis.json --resize <work>/photos" % a.out)


if __name__ == "__main__":
    main()
