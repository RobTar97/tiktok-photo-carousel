#!/usr/bin/env node
/**
 * export.js - carousel.html -> numbered slides at canvas dimensions, plus a
 * safe-zone report and a labelled contact sheet.
 *
 *   node scripts/export.js --html work/carousel.html --out ./out
 *   node scripts/export.js --deck work/deck.json --formats tiktok-9x16,ig-4x5 --out ./out
 *
 * Options:
 *   --html     the built carousel (required unless --deck + --formats is set)
 *   --deck     deck.json for multi-format build+export with --formats
 *   --formats  comma-separated format list (e.g. tiktok-9x16,ig-4x5,ig-3x4)
 *   --out      output folder (default ./out)
 *   --format   png | jpg          (default png)
 *   --quality  jpeg quality        (default 92)
 *   --scale    device scale factor (default 1 -> exact canvas px)
 *   --no-contact   skip the contact sheet
 *   --no-upload    skip the upload/ folder
 *   --strict       exit non-zero if any slide collides with platform UI
 *
 * upload/ holds what you actually post: numbered JPEGs in posting order,
 * 01.jpg first because the first image is the cover.
 */
const fs = require("fs");
const path = require("path");
const { spawnSync } = require("child_process");

let chromium;
try {
  ({ chromium } = require("playwright"));
} catch (e) {
  console.error("Playwright is missing. Install it with:\n  npm i -D playwright && npx playwright install chromium");
  process.exit(1);
}

function argv(name, fallback) {
  const i = process.argv.indexOf("--" + name);
  if (process.argv.includes("--no-" + name)) return false;
  return i > -1 && process.argv[i + 1] && !process.argv[i + 1].startsWith("--")
    ? process.argv[i + 1]
    : i > -1
    ? true
    : fallback;
}

const htmlArg = argv("html");
const deckArg = argv("deck");
const formatsArg = argv("formats");
if ((!htmlArg || htmlArg === true) && (!deckArg || deckArg === true || !formatsArg || formatsArg === true)) {
  console.error("usage: node scripts/export.js --html <carousel.html> [--out ./out]\n" +
    "   or: node scripts/export.js --deck <deck.json> --formats tiktok-9x16,ig-4x5 [--out ./out]");
  process.exit(1);
}

const outRoot = path.resolve(argv("out", "./out"));
const format = String(argv("format", "png")).toLowerCase() === "jpg" ? "jpeg" : "png";
const quality = parseInt(argv("quality", "92"), 10);
const scale = parseFloat(argv("scale", "1"));
const wantContact = argv("contact", true) !== false;
const wantUpload = argv("upload", true) !== false;
const strict = argv("strict", false) === true;

async function exportHtml(browser, htmlPath, outDir) {
  const fileUrl = "file:///" + htmlPath.replace(/\\/g, "/");
  fs.mkdirSync(outDir, { recursive: true });

  /* --- pass 1: clean slides ------------------------------------------- */
  const page = await browser.newPage({
    viewport: { width: 1080, height: 1920 },
    deviceScaleFactor: scale,
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e)));

  await page.goto(fileUrl + "?export=1", { waitUntil: "load" });
  await page.waitForSelector('body[data-ready="1"]', { timeout: 30000 });

  const canvas = await page.evaluate(() =>
    window.CAROUSEL.size ? window.CAROUSEL.size() : { w: 1080, h: 1920, format: "tiktok-9x16" }
  );
  if (canvas.w !== 1080 || canvas.h !== 1920) {
    await page.setViewportSize({ width: canvas.w, height: canvas.h });
    await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  }

  const report = await page.evaluate(() => window.CAROUSEL.verify());
  const boxes = await page.evaluate(() => window.CAROUSEL.measure());
  const fullCanvas = await page.evaluate(() => (window.CAROUSEL.deck && window.CAROUSEL.deck.canvas) || null);
  const aiSlides = await page.evaluate(() => window.CAROUSEL.deck.slides
    .flatMap((slide, i) => slide.artworkSource === "ai" ? [i + 1] : []));
  const missingArt = await page.evaluate(() => window.CAROUSEL.slides.flatMap((slide, i) => {
    const assets = slide.querySelectorAll(".layer-photo .photo, .flyer-logo");
    return slide.dataset.flyer && Array.from(assets).some(img => !img.naturalWidth) ? [i + 1] : [];
  }));
  if (missingArt.length) throw new Error("Missing Flyer artwork on slides " + missingArt.join(", "));
  if (aiSlides.length) {
    console.warn("AI-generated artwork on slides " + aiSlides.join(", ") +
      ". Check disclosure settings before posting. Platforms may apply an AI label.");
  }
  const isCover = await page.evaluate(() =>
    window.CAROUSEL.slides.map(
      (s) => /^cover/.test(s.dataset.template) || s.dataset.role === "cover"
    )
  );
  const slides = await page.$$(".slide");

  const names = [];
  for (let i = 0; i < slides.length; i++) {
    const name = String(i + 1).padStart(2, "0") + "." + (format === "jpeg" ? "jpg" : "png");
    const opts = { path: path.join(outDir, name), type: format };
    if (format === "jpeg") opts.quality = quality;
    await slides[i].screenshot(opts);
    names.push(name);
    process.stdout.write("  " + name + "\n");
  }

  /* upload/: the files you post, in the order you post them. */
  if (wantUpload) {
    const upDir = path.join(outDir, "upload");
    fs.rmSync(upDir, { recursive: true, force: true });
    fs.mkdirSync(upDir, { recursive: true });
    for (let i = 0; i < slides.length; i++) {
      await slides[i].screenshot({
        path: path.join(upDir, String(i + 1).padStart(2, "0") + ".jpg"),
        type: "jpeg", quality: 92,
      });
    }
    const kb = fs.readdirSync(upDir).reduce((t, f) => t + fs.statSync(path.join(upDir, f)).size, 0) / 1024;
    process.stdout.write("  upload/  (" + slides.length + " JPEGs, " + Math.round(kb) + " KB - post these, in order)\n");
  }

  let coverIdx = isCover.indexOf(true);
  if (coverIdx === -1) coverIdx = 0;
  const coverName = "cover." + (format === "jpeg" ? "jpg" : "png");
  fs.copyFileSync(path.join(outDir, names[coverIdx]), path.join(outDir, coverName));
  process.stdout.write("  " + coverName + "  (from slide " + (coverIdx + 1) + ")\n");

  /* --- pass 1b: background plates --------------------------------------
     The same slides with the glyphs made transparent - every card, chip,
     bar and scrim still painted. */
  const bgDir = path.join(outDir, "_bg");
  fs.mkdirSync(bgDir, { recursive: true });
  await page.addStyleTag({
    content:
      ".headline,.headline mark,.headline em,.native-line,.sub,.kicker,.cta,.counter,.edge-label," +
      ".swipe,.note-bar,.spec-label,.spec-value,figcaption,.annotation,.paper-label{" +
      "color:transparent!important;text-shadow:none!important;" +
      "-webkit-text-stroke-color:transparent!important}",
  });
  for (let i = 0; i < slides.length; i++) {
    await slides[i].screenshot({
      path: path.join(bgDir, String(i + 1).padStart(2, "0") + ".png"),
      type: "png",
    });
  }
  process.stdout.write("  _bg/  (background plates for the audit)\n");
  await page.close();

  /* --- pass 2: labelled contact sheet ---------------------------------- */
  if (wantContact) {
    const sheet = await browser.newPage({ viewport: { width: 1600, height: 1200 } });
    await sheet.goto(fileUrl, { waitUntil: "load" });
    await sheet.waitForSelector('body[data-ready="1"]', { timeout: 30000 });
    await sheet.addStyleTag({ content: "#hud,#side,#toast{display:none!important}body{padding:26px}" });
    await sheet.screenshot({ path: path.join(outDir, "_contact_sheet.png"), fullPage: true });
    process.stdout.write("  _contact_sheet.png\n");
    await sheet.close();
  }

  /* --- report ---------------------------------------------------------- */
  fs.writeFileSync(
    path.join(outDir, "_report.json"),
    JSON.stringify(
      {
        canvas: fullCanvas || canvas,
        slides: names, cover: coverName, coverSlide: coverIdx + 1,
        issues: report, boxes, pageErrors: errors, aiSlides,
      },
      null, 2
    )
  );

  console.log("\n" + names.length + " slide(s) -> " + outDir + "  (" + canvas.w + "x" + canvas.h + ")");
  if (errors.length) {
    console.log("\npage errors:");
    errors.forEach((e) => console.log("  ! " + e));
  }
  if (!report.length) {
    console.log("safe zones: clear");
  } else {
    console.log("\nsafe-zone issues (" + report.length + "):");
    report.forEach((r) =>
      console.log(`  ! slide ${r.slide} ${r.el} ${r.reason} [${r.overlap}]  "${r.text}"`)
    );
    console.log("\nfix by changing pos/size/template or shortening the line, then rebuild.");
  }
  return report.length;
}

(async () => {
  const browser = await chromium.launch();
  let totalIssues = 0;

  if (deckArg && formatsArg && deckArg !== true && formatsArg !== true) {
    const formats = String(formatsArg).split(",").map((s) => s.trim()).filter(Boolean);
    const analysisArg = argv("analysis");
    const brandArg = argv("brand");
    const photosArg = argv("photos");
    const buildScript = path.join(__dirname, "build.js");

    for (const fmtName of formats) {
      const fmtOut = path.join(outRoot, fmtName);
      const htmlOut = path.join(fmtOut, "carousel.html");
      const bArgs = [buildScript, "--deck", path.resolve(deckArg), "--format", fmtName, "--out", htmlOut];
      if (strict) bArgs.push("--strict");
      if (analysisArg && analysisArg !== true) bArgs.push("--analysis", path.resolve(analysisArg));
      if (brandArg && brandArg !== true) bArgs.push("--brand", path.resolve(brandArg));
      if (photosArg && photosArg !== true) bArgs.push("--photos", path.resolve(photosArg));

      const r = spawnSync(process.execPath, bArgs, { encoding: "utf8" });
      if (r.stdout) process.stdout.write(r.stdout);
      if (r.stderr) process.stderr.write(r.stderr);
      if (r.status !== 0) {
        await browser.close();
        process.exit(r.status || 1);
      }
      totalIssues += await exportHtml(browser, htmlOut, fmtOut);
    }
  } else {
    const htmlPath = path.resolve(htmlArg);
    if (!fs.existsSync(htmlPath)) {
      console.error("No such file: " + htmlPath);
      await browser.close();
      process.exit(1);
    }
    totalIssues += await exportHtml(browser, htmlPath, outRoot);
  }

  await browser.close();
  if (strict && totalIssues > 0) process.exit(2);
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
