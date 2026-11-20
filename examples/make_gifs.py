#!/usr/bin/env python3
"""Generate lightweight looping GIF demos from MIT-licensed example assets.

    python examples/make_gifs.py
    npm run gifs

Outputs:
    examples/renders/presets-loop.gif   10 signature presets cycling on one photo
    examples/renders/studio-loop.gif    Review Studio modes captured live via Playwright
"""
import json
import os
import shutil
import subprocess
import sys
import tempfile

try:
    from PIL import Image, ImageDraw, ImageFont
except ImportError:
    sys.exit("Pillow is required: pip install -r skills/tiktok-photo-carousel/requirements.txt")

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
SKILL = os.path.join(ROOT, "skills", "tiktok-photo-carousel", "scripts")
RENDERS = os.path.join(HERE, "renders")
DECKS = os.path.join(HERE, "decks")
NODE = shutil.which("node") or "node"


def load_font(size):
    candidates = [
        "C:/Windows/Fonts/segoeui.ttf",
        "C:/Windows/Fonts/arial.ttf",
        "/System/Library/Fonts/Helvetica.ttc",
        "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
    ]
    for p in candidates:
        if os.path.exists(p):
            try:
                return ImageFont.truetype(p, size)
            except Exception:
                pass
    return ImageFont.load_default()


def quantize_frames(rgb_frames, colors=128):
    return [im.convert("P", palette=Image.Palette.ADAPTIVE, colors=colors) for im in rgb_frames]


def make_presets_gif():
    deck = json.load(open(os.path.join(DECKS, "presets.json"), encoding="utf-8"))
    by_name = {
        s["preset"]: os.path.join(RENDERS, "presets", "%02d.jpg" % (i + 1))
        for i, s in enumerate(deck["slides"]) if s.get("preset")
    }
    order = [
        "atlas", "contour", "riso", "fieldnotes", "blueprint",
        "sunlit", "together", "harvest", "washi", "photodump",
    ]
    chosen = [p for p in order if p in by_name and os.path.exists(by_name[p])]
    w, h = 400, 710
    card_w, card_h = 368, 654
    x0, y0 = (w - card_w) // 2, 34
    font = load_font(14)

    frames = []
    for idx, name in enumerate(chosen):
        canvas = Image.new("RGB", (w, h), (16, 16, 19))
        draw = ImageDraw.Draw(canvas)
        slide = Image.open(by_name[name]).convert("RGB").resize((card_w, card_h), Image.LANCZOS)
        canvas.paste(slide, (x0, y0))
        draw.rectangle((x0 - 1, y0 - 1, x0 + card_w, y0 + card_h), outline=(44, 44, 52), width=1)

        label = "PRESET  ·  " + name.upper()
        tw = draw.textlength(label, font=font) if hasattr(draw, "textlength") else len(label) * 8
        pw = int(tw) + 22
        px = (w - pw) // 2
        draw.rounded_rectangle((px, 6, px + pw, 29), radius=11, fill=(27, 27, 32), outline=(61, 125, 255), width=1)
        draw.text((px + 11, 10), label, fill=(235, 233, 228), font=font)

        bar_y, bar_w = h - 12, card_w
        draw.rounded_rectangle((x0, bar_y, x0 + bar_w, bar_y + 4), radius=2, fill=(38, 38, 46))
        fill_w = max(12, int(bar_w * (idx + 1) / len(chosen)))
        draw.rounded_rectangle((x0, bar_y, x0 + fill_w, bar_y + 4), radius=2, fill=(61, 125, 255))
        frames.append(canvas)

    out_gif = os.path.join(RENDERS, "presets-loop.gif")
    q = quantize_frames(frames, colors=128)
    q[0].save(out_gif, save_all=True, append_images=q[1:], duration=1050, loop=0, optimize=True)
    kb = os.path.getsize(out_gif) / 1024.0
    print("  presets-loop.gif  (%d frames, %.1f KB)" % (len(q), kb))
    return out_gif


def make_studio_gif():
    tmp = tempfile.mkdtemp(prefix="gifs_studio_")
    try:
        html_path = os.path.join(tmp, "studio.html")
        deck_path = os.path.join(DECKS, "templates-3.json")
        r1 = subprocess.run(
            [NODE, os.path.join(SKILL, "build.js"), "--deck", deck_path, "--out", html_path,
             "--analysis", os.path.join(DECKS, "analysis.json")],
            capture_output=True, text=True, encoding="utf-8", errors="replace",
        )
        if r1.returncode != 0:
            sys.exit("build.js failed:\n" + (r1.stderr or r1.stdout))

        pw_path = os.path.join(ROOT, "node_modules", "playwright").replace("\\", "/")
        shots_dir = tmp.replace("\\", "/")
        html_url = "file:///" + html_path.replace("\\", "/")
        capture_js = f"""
const {{ chromium }} = require({json.dumps(pw_path)});
(async () => {{
  const b = await chromium.launch();
  const p = await b.newPage({{ viewport: {{ width: 1280, height: 780 }} }});
  await p.goto({json.dumps(html_url)});
  await p.waitForSelector('body[data-ready="1"]');
  await p.waitForFunction(() => window.CAROUSEL && window.CAROUSEL.toggle);
  const shoot = async (name) => {{
    await p.waitForTimeout(260);
    await p.screenshot({{ path: {json.dumps(shots_dir)} + "/" + name }});
  }};
  await shoot("01.png");
  await p.evaluate(() => window.CAROUSEL.toggle("strip"));
  await shoot("02.png");
  await p.evaluate(() => {{
    window.CAROUSEL.toggle("crop");
    window.CAROUSEL.setSlideTune(0, {{ zoom: 1.16, grade: "kodak-warm" }});
  }});
  await shoot("03.png");
  await p.evaluate(() => {{
    window.CAROUSEL.toggle("crop");
    window.CAROUSEL.toggle("chrome");
  }});
  await shoot("04.png");
  await p.evaluate(() => window.CAROUSEL.toggle("chrome"));
  await shoot("05.png");
  await p.evaluate(() => window.CAROUSEL.toggle("chrome"));
  await p.keyboard.press("p");
  await p.waitForSelector(".play .play-slot .slide", {{ timeout: 5000 }});
  await p.keyboard.press(" ");
  await shoot("06.png");
  await b.close();
}})().catch((e) => {{ console.error(e); process.exit(1); }});
"""
        r2 = subprocess.run([NODE, "-e", capture_js], capture_output=True, text=True, encoding="utf-8", errors="replace")
        if r2.returncode != 0:
            sys.exit("playwright capture failed:\n" + (r2.stderr or r2.stdout))

        steps = [
            ("01.png", "Grid overview"),
            ("02.png", "Swipe Strip [W]"),
            ("03.png", "Crop & Tune [F]"),
            ("04.png", "TikTok UI [C]"),
            ("05.png", "Instagram UI [C]"),
            ("06.png", "Play Mode [P]"),
        ]
        tw, th = 960, 585
        font = load_font(16)
        frames = []
        for fname, label in steps:
            im = Image.open(os.path.join(tmp, fname)).convert("RGB").resize((tw, th), Image.LANCZOS)
            draw = ImageDraw.Draw(im)
            txt_w = draw.textlength(label, font=font) if hasattr(draw, "textlength") else len(label) * 9
            bw, bh = int(txt_w) + 28, 34
            bx, by = 18, th - bh - 16
            draw.rounded_rectangle((bx, by, bx + bw, by + bh), radius=10, fill=(16, 16, 20), outline=(61, 125, 255), width=2)
            draw.text((bx + 14, by + 7), label, fill=(242, 240, 236), font=font)
            frames.append(im)

        out_gif = os.path.join(RENDERS, "studio-loop.gif")
        q = quantize_frames(frames, colors=128)
        q[0].save(out_gif, save_all=True, append_images=q[1:], duration=1400, loop=0, optimize=True)
        kb = os.path.getsize(out_gif) / 1024.0
        print("  studio-loop.gif   (%d frames, %.1f KB)" % (len(q), kb))
        return out_gif
    finally:
        shutil.rmtree(tmp, ignore_errors=True)


def main():
    os.makedirs(RENDERS, exist_ok=True)
    print("gifs")
    make_presets_gif()
    make_studio_gif()
    print("done")


if __name__ == "__main__":
    main()
