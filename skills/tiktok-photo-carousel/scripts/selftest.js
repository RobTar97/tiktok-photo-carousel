#!/usr/bin/env node
/**
 * selftest.js - end-to-end check of the whole skill.
 *
 *   node scripts/selftest.js
 *
 * Draws placeholder photos in the browser (no bundled images), then:
 *   1. analyse them (python + Pillow)               -> grids for art
 *   2. render every template, preset and generator   -> 1080x1920, safe zones clear
 *   3. audit the pixels, with --fix, until clean     -> contrast and size floors hold
 *   4. drive the studio like a reviewer              -> verdicts, edits, play mode
 *   5. merge the edits with apply-edits.js           -> copy lands in the deck
 *   6. pull frames from a generated clip             -> if ffmpeg is installed
 *
 * Prints OK or the first failure. Steps that need a missing tool are skipped
 * and named, never silently passed.
 */
const fs = require("fs");
const path = require("path");
const { spawnSync } = require("child_process");

const HERE = path.resolve(__dirname, "..");
const TMP = path.join(HERE, ".selftest");
const PHOTOS = path.join(TMP, "photos");
const OUT = path.join(TMP, "out");
const skipped = [];

let chromium;
try {
  ({ chromium } = require("playwright"));
} catch (e) {
  fail("Playwright is missing. Run: npm install && npx playwright install chromium");
}
function fail(msg) {
  console.error("FAIL: " + msg);
  process.exit(1);
}
function step(msg) { process.stdout.write("  " + msg + "\n"); }

function pngSize(file) {
  const b = fs.readFileSync(file).subarray(0, 24);
  if (b.toString("ascii", 1, 4) !== "PNG") fail(file + " is not a PNG");
  return [b.readUInt32BE(16), b.readUInt32BE(20)];
}
function findPython() {
  for (const c of ["python3", "python"]) {
    const r = spawnSync(c, ["-c", "import PIL"], { encoding: "utf8" });
    if (r.status === 0) return c;
  }
  return null;
}
function run(cmd, args, label) {
  const r = spawnSync(cmd, args, { encoding: "utf8" });
  if (r.status !== 0) fail(label + " exited " + r.status + "\n" + (r.stderr || r.stdout));
  return r.stdout;
}
const node = (script, args) => run(process.execPath, [path.join(HERE, "scripts", script), ...args], script);

/* --- every template, with the fields it actually needs --------------- */
const TEMPLATES = [
  { template: "cover", role: "cover", photo: "a.png", kicker: "osaka", text: "The *cover* slide", sub: "survives the grid crop" },
  { template: "cover-word", role: "cover", photo: "b.png", kicker: "osaka", text: "This isn't a *render*", sub: "poster stack" },
  { template: "cover-split", role: "cover", photo: "c.png", kicker: "osaka", text: "Half photo, *half* block", sub: "the square keeps both" },
  { template: "cover-frame", role: "cover", photo: "a.png", kicker: "osaka", text: "A framed *print*", sub: "on the paper" },
  { template: "cover-ribbon", role: "cover", photo: "a.png", kicker: "Things I noticed // along the shore", text: "Slow days." },
  { template: "ribbon-destination", photo: "b.png", kicker: "One more stop", text: "Evening // light." },
  { template: "ribbon-tip", photo: "c.png", kicker: "for a slower day", text: "Save this" },
  { template: "cover-italic", role: "cover", photo: "a.png", text: "slow // weekends", sub: "(A LITTLE TIME TOGETHER)" },
  { template: "numbered-moment", photo: "b.png", kicker: "01", text: "evening // walk", sub: "take the long way // by the water" },
  { template: "soft-close", photo: "c.png", text: "(send this to someone // you want to go with)" },
  { template: "cover-brush", role: "cover", photo: "a.png", text: "A day // outside", sub: "TAKE THE SLOW ROUTE" },
  { template: "collage-right", photo: "a.png", photos: ["a.png", "b.png"], text: "By the // water", sub: "SEA AIR // AND TIME" },
  { template: "collage-foot", photo: "c.png", photos: ["c.png", "b.png"], text: "Look closer", sub: "SAVE THESE VIEWS" },
  { template: "cover-diary", role: "cover", photo: "a.png", text: "a little time // outside" },
  { template: "diary-note", photo: "b.png", text: "evening walk", sub: "by the water" },
  { template: "diary-stack", photo: "a.png", photos: ["a.png", "b.png"], text: "two views", sub: "along the shore", secondFocus: [0.3, 0.7] },
  { template: "cover-routine", role: "cover", photo: "a.png", photos: ["a.png", "b.png"], text: "a slower day", annotations: [{ text: "outside", x: .14, y: .3, w: .3 }] },
  { template: "routine-pair", photo: "a.png", photos: ["a.png", "b.png"], annotations: [{ text: "small details", x: .14, y: .2, w: .3 }] },
  { template: "routine-note", photo: "c.png", annotations: [{ text: "take your time", x: .2, y: .48, w: .4 }] },
  { template: "full-bleed-hook", photo: "b.png", kicker: "look up", text: "A hook that fits", sub: "and a second line" },
  { template: "duotone-poster", photo: "c.png", text: "Goes vertical", pos: "top" },
  { template: "torn-reveal", photo: "a.png", text: "Torn open", sub: "paper over photo" },
  { template: "editorial-split", photo: "b.png", kicker: "01", text: "Editorial split", sub: "A block holds the copy." },
  { template: "arch-window", photo: "c.png", text: "Arch window", sub: "calm and premium" },
  { template: "frosted-card", photo: "a.png", kicker: "02", text: "Frosted card", sub: "photo as atmosphere" },
  { template: "film-strip", photos: ["a.png", "b.png", "c.png"], text: "Film strip" },
  { template: "notes-card", photo: "b.png", noteLabel: "go at", text: "16:40", sub: "a concrete fact" },
  { template: "polaroid-stack", photo: "c.png", photos: ["c.png", "a.png"], text: "polaroid stack" },
  { template: "sticker-chaos", photo: "a.png", text: "sticker chaos", stickers: [{ text: "here", x: 0.6, y: 0.5 }] },
  { template: "dreamcore-glow", photo: "b.png", text: "Dreamcore glow", sub: "bloom and haze" },
  { template: "index-card", photo: "c.png", edgeLabel: "west side", text: "Index card", sub: "a tab on a rule" },
  { template: "quote-pull", photo: "a.png", text: "The line is the subject here", sub: "slide nine" },
  { template: "diagonal-split", photo: "b.png", text: "Diagonal split", sub: "copy in the wedge" },
  { template: "caption-bar", photo: "c.png", text: "A lower third, like a subtitle" },
  { template: "compare", photos: ["a.png", "c.png"], labels: ["before", "after"], text: "Two frames" },
  { template: "bento", photos: ["a.png", "b.png", "c.png", "a.png"], labels: ["mon", "", "", "thu"], text: "One week, four frames" },
  { template: "end-card", text: "Save this", sub: "no photo at all", cta: "save" },
  // Japanese, including vertical type - the path most likely to regress.
  { template: "full-bleed-hook", photo: "b.png", text: "大阪に // こんな場所", sub: "誰も教えてくれない" },
  { template: "arch-window", photo: "c.png", text: "海の駅", vertical: true },
  // Stage 1 styling: inline italic, pill/glass/italic highlights, scaleMode, grades & zoom.
  { template: "full-bleed-hook", photo: "a.png", text: "Mixed _italic_ and *pill*", sub: "editorial scale with _subtle_ phrasing", highlight: "pill", scaleMode: "editorial", grade: "fuji-matte" },
  { template: "full-bleed-hook", photo: "b.png", text: "Glass *highlight* check", sub: "natural contrast", highlight: "glass", grade: "kodak-warm" },
  { template: "cover", role: "cover", photo: "c.png", text: "Italic *emphasis* cover", highlight: "italic", zoom: 1.08, grade: "cafe-amber" },
  // Stage 2: 9 new real-photo & video-still templates (38-46).
  { template: "triptych-strip", photos: ["a.png", "b.png", "c.png"], labels: ["01", "", "03"], text: "Three video frames", sub: "letterbox stack" },
  { template: "contact-sheet", photos: ["a.png", "b.png", "c.png", "a.png"], text: "Four frames, one roll", sub: "35mm contact sheet" },
  { template: "inset-editorial", photo: "a.png", photos: ["a.png", "b.png"], text: "Establishing // plus _detail_", sub: "floating inset frame" },
  { template: "native-caption", photo: "b.png", text: "Real phone captions // over your own photos", sub: "minimal photo dimming", pillStyle: "dark" },
  { template: "native-caption", photo: "c.png", text: "Clean light pill // high legibility", pillStyle: "light", pos: "lower" },
  { template: "whisper-editorial", photo: "a.png", kicker: "osaka bay", text: "Quiet luxury, // open space", sub: "restrained typography" },
  { template: "numbered-editorial", photo: "b.png", kicker: "01", text: "Top numeral, // grounded story", sub: "editorial guide" },
  { template: "spec-card", photo: "c.png", kicker: "location", text: "Atrium details", specs: [{ label: "Hours", value: "09:00-21:00" }, { label: "Entry", value: "Free" }], cardStyle: "glass" },
  { template: "spec-card", photo: "a.png", kicker: "notes", text: "Paper card variant", specs: [{ label: "Lens", value: "24mm f/2.8" }, { label: "Film", value: "Natural" }], cardStyle: "paper" },
  { template: "photo-close", role: "cta", photo: "b.png", text: "Save this walk for later", sub: "replaces flat end card", cta: "save" },
  { template: "seamless-pan", photo: "c.png", pan: "left", text: "Left half // of a wide shot" },
  { template: "seamless-pan", photo: "c.png", pan: "right", text: "Right half // across the swipe", sub: "exact pixel seam" },
  { template: "cover-glow-type", preset: "after-dark", role: "cover", photo: "a.png", kicker: "Look up", text: "After // dark", scrim: .86 },
  { template: "glow-type", preset: "after-dark", photo: "b.png", text: "*Late* light", variant: "outline", pos: "lower", scrim: .86 },
  { template: "cover-cutout-poster", preset: "cutout-press", role: "cover", photo: "cutout.png", variant: "cutout", text: "What // changes // *when* // you // *look* // up?", scrim: .95 },
  { template: "cover-studio-type", preset: "studio-manifesto", role: "cover", kicker: "Light study", text: "Follow // the *light.*" },
  { template: "studio-photo", preset: "studio-manifesto", photo: "a.png", text: "Harbour // at dusk.", variant: "inset", pos: "middle" },
  { template: "cover-doodle-diary", preset: "doodle-diary", role: "cover", photo: "a.png", text: "A walk // at dusk", scrim: .85 },
  { template: "doodle-note", preset: "doodle-diary", photo: "b.png", text: "Stay a little", sub: "let the sky // change colour", variant: "tilted", scrim: .85 },
  { template: "cover-dream-stack", preset: "dream-stack", role: "cover", photo: "a.png", text: "誰もいない // 通路", sub: "An empty corridor.", variant: "crt" },
  { preset: "creator-brief", role: "cover", template: "cover-creator-brief", photo: "a.png", text: "How I frame // a walk", kicker: "Framing notes", align: "center", scrim: .86 },
  { preset: "creator-brief", template: "creator-proof-panel", photo: "a.png", photos: ["a.png", "b.png"], text: "Find the // leading lines", sub: "Follow one line into the frame" },
  { preset: "cutout-board", role: "cover", template: "cover-cutout-board", photos: ["cutout.png", "cutout.png", "cutout.png", "cutout.png"], variant: "cutouts", text: "Make a // photo board", kicker: "A collage exercise" },
  { preset: "cutout-board", template: "cutout-board", photos: ["a.png", "b.png"], text: "Start with // two lines", sub: "Both lines pull your eye forward" },
  { preset: "personal-journal", role: "cover", template: "cover-personal-journal", photo: "c.png", photos: ["c.png", "b.png"], text: "A note from // _a slower day_", kicker: "From my photo diary", scrim: .81 },
  { preset: "personal-journal", template: "journal-note", photo: "a.png", photos: ["a.png", "b.png"], variant: "notebook", text: "I took the // _long way_", sub: "There was time to notice the light", scrim: .92 },
  { preset: "studio-index", role: "cover", template: "cover-studio-index", photo: "a.png", text: "Learning to // _look again_", kicker: "A visual study" },
  { preset: "studio-index", template: "studio-interview", photo: "b.png", text: "Leave a little // _space_", kicker: "Composition", scrim: .92 },
  ...["crumb-house", "atarodo"].flatMap((preset) => {
    const deck = require("../examples/" + preset + ".json");
    return deck.slides.slice(0, 2).map((slide) => ({ preset, ...slide, handle: deck.handle }));
  }),
  { preset: "pop-archive", role: "cover", template: "cover-pop-archive", photo: "cutout.png", variant: "cutout", text: "Three frames // worth keeping", sub: "The photo shelf" },
  { preset: "pop-archive", template: "pop-archive", photo: "b.png", text: "A wide // open view", bg: "#C0B0E9", sub: "The blue hour" },
];

const PRESETS = fs.readdirSync(path.join(HERE, "presets")).filter((f) => f.endsWith(".json")).map((f) => f.replace(/\.json$/, ""));

const ART = [
  { type: "contour", over: true, opacity: 0.6 }, { type: "halftone", replace: true },
  { type: "ascii", replace: true, ground: "bg" }, { type: "dither", replace: true, ground: "bg" },
  { type: "mosaic", reveal: { at: [0.5, 0.5], w: 0.6, h: 0.4 } },
  { type: "flowfield", opacity: 0.3 }, { type: "rings", opacity: 0.3 }, { type: "rays", opacity: 0.1 },
  { type: "grid", opacity: 0.3, crosses: true }, { type: "dimension", label: "selftest" },
  { type: "rough", kind: "circle", target: "mark" }, { type: "rough", kind: "underline", target: "headline" },
  { type: "rough", kind: "arrow", fromTarget: "sub" }, { type: "route", opacity: 0.8 },
  { type: "badge", text: "SELF TEST" }, { type: "hanko", text: "試験" }, { type: "tape" },
  { type: "sparkles" }, { type: "lightleak", opacity: 0.4 }, { type: "blobs", opacity: 0.3 }, { type: "fibres" },
];

(async () => {
  fs.rmSync(TMP, { recursive: true, force: true });
  fs.mkdirSync(PHOTOS, { recursive: true });

  /* --- placeholder photos, drawn by the browser ------------------------ */
  const browser = await chromium.launch();
  const painter = await browser.newPage({ viewport: { width: 1600, height: 1200 } });
  const grounds = {
    "a.png": "linear-gradient(160deg,#1b3a8f,#c8102e 60%,#f2b705)",
    "b.png": "radial-gradient(40% 30% at 30% 60%,#e8e2d6,transparent),linear-gradient(20deg,#0b1020,#4a5a7a 50%,#c9c2b6)",
    "c.png": "repeating-linear-gradient(90deg,#201008 0 60px,#8a4f2a 60px 120px),radial-gradient(60% 50% at 40% 35%,#fff0c4,#201008)",
  };
  for (const [name, bg] of Object.entries(grounds)) {
    await painter.setContent(`<body style="margin:0"><div style="width:1600px;height:1200px;background:${bg}"></div></body>`);
    await painter.screenshot({ path: path.join(PHOTOS, name) });
  }
  await painter.setViewportSize({ width: 480, height: 720 });
  await painter.setContent('<body style="margin:0"><div style="width:480px;height:720px;background:#554;clip-path:ellipse(43% 49%)"></div></body>');
  await painter.screenshot({ path: path.join(PHOTOS, "cutout.png"), omitBackground: true });
  await browser.close();
  step("placeholder photos drawn");

  /* --- 1. analyse ------------------------------------------------------- */
  const py = findPython();
  const analysis = path.join(TMP, "analysis.json");
  if (py) {
    run(py, [path.join(HERE, "scripts", "analyze.py"), "--photos", PHOTOS, "--out", analysis], "analyze.py");
    const anData = JSON.parse(fs.readFileSync(analysis, "utf8"));
    const sampleAn = anData["a.png"];
    ["aspect", "subjectBox", "faceHint", "bestBand", "recommendedTemplates", "suggestedGrade"].forEach((k) => {
      if (!sampleAn || sampleAn[k] == null) fail("analyze.py missing Stage 4 field: " + k);
    });
    if (!Array.isArray(sampleAn.recommendedTemplates) || !sampleAn.recommendedTemplates.length) {
      fail("analyze.py recommendedTemplates is empty");
    }
    step("analysed (grids, subjectBox, bestBand, recommendations, suggestedGrade)");
  } else {
    skipped.push("analysis, photo-derived art and the audit (no python with Pillow)");
  }

  /* --- 2. one deck: every template, every preset, every generator ------- */
  const slides = [];
  TEMPLATES.forEach((t) => slides.push(Object.assign({ group: "templates" }, t)));
  PRESETS.forEach((p) => {
    slides.push({ group: "presets", preset: p, template: "cover", photo: "a.png", text: "Preset *" + p + "*", sub: "cover in this look" });
    slides.push({ group: "presets", preset: p, template: "editorial-split", photo: "b.png", kicker: "look", text: "A build slide", sub: "in " + p });
    ["cover-ribbon", "ribbon-destination", "ribbon-tip"].forEach((template, i) => {
      slides.push({ group: "ribbon compatibility", preset: p, template,
        role: i === 0 ? "cover" : "build", photo: ["a.png", "b.png", "c.png"][i],
        kicker: i === 0 ? "Things I noticed // along the shore" : "for a slower day",
        text: i === 1 ? "Evening // light." : "Slow days." });
    });
    ["cover-italic", "numbered-moment", "soft-close"].forEach((template, i) => {
      slides.push({ group: "quiet editorial compatibility", preset: p, template,
        role: i === 0 ? "cover" : "build", photo: ["a.png", "b.png", "c.png"][i],
        kicker: i === 1 ? "01" : undefined,
        text: i === 2 ? "(send this to someone // you want to go with)" : "slow // weekends",
        sub: i < 2 ? "a little time together" : undefined });
    });
  });
  PRESETS.forEach((p) => {
    ["cover-brush", "collage-right", "collage-foot"].forEach((template, i) => {
      slides.push({ group: "brush collage compatibility", preset: p, template,
        role: i === 0 ? "cover" : "build", photo: "a.png", photos: ["a.png", "b.png"],
        text: "Look // closer", sub: "A LITTLE TIME // BY THE WATER" });
    });
  });
  PRESETS.forEach((p) => {
    ["cover-diary", "diary-note", "diary-stack"].forEach((template, i) => {
      slides.push({ group: "photo diary compatibility", preset: p, template,
        role: i === 0 ? "cover" : "build", photo: "a.png", photos: ["a.png", "b.png"],
        text: "a slower day", sub: i ? "by the water" : undefined });
    });
  });
  PRESETS.forEach((p) => {
    ["cover-routine", "routine-pair", "routine-note"].forEach((template, i) => {
      slides.push({ group: "annotated routine compatibility", preset: p, template,
        role: i === 0 ? "cover" : "build", photo: "a.png", photos: ["a.png", "b.png"],
        text: i === 0 ? "a slower day" : undefined,
        annotations: [{ text: "small details", x: .14, y: .3, w: .3 }, { text: "take your time", x: .42, y: .7, w: .34 }] });
    });
  });
  ["riso", "sunlit", "together", "atlas", "weekender", "dew"].forEach((p) => {
    slides.push({ group: "stage2 compatibility", preset: p, template: "triptych-strip", photos: ["a.png", "b.png", "c.png"], text: "Triptych in " + p });
    slides.push({ group: "stage2 compatibility", preset: p, template: "contact-sheet", photos: ["a.png", "b.png", "c.png", "a.png"], text: "Contact sheet" });
    slides.push({ group: "stage2 compatibility", preset: p, template: "inset-editorial", photo: "a.png", photos: ["a.png", "b.png"], text: "Inset frame" });
    slides.push({ group: "stage2 compatibility", preset: p, template: "native-caption", photo: "b.png", text: "Native pill // in " + p, sub: "keeps photo clear" });
    slides.push({ group: "stage2 compatibility", preset: p, template: "numbered-editorial", photo: "c.png", kicker: "02", text: "Numbered in " + p, sub: "paired caption" });
    slides.push({ group: "stage2 compatibility", preset: p, template: "spec-card", photo: "a.png", kicker: "info", text: "Specs in " + p, specs: [{ label: "Spot", value: "Osaka" }, { label: "Cost", value: "Free" }] });
    slides.push({ group: "stage2 compatibility", preset: p, template: "photo-close", role: "cta", photo: "b.png", text: "Save this guide", cta: "save" });
  });
  ART.forEach((a) => slides.push({
    // A pen mark crosses the letters it annotates, so it has to be a colour
    // white type reads against - the audit flags a pale one, correctly.
    group: "art", template: "full-bleed-hook", photo: "c.png", art: [a], accent: "#D7263D",
    text: "Art: *" + a.type + "*", sub: a.kind || "generator",
  }));
  const deck = {
    title: "selftest", photos: "./photos", board: true, seed: "selftest",
    theme: { display: "Bricolage Grotesque", text: "Zen Kaku Gothic New", hand: "Caveat", mono: "Space Mono",
             accent: "#f2b705", highlight: "marker", seal: "試験" },
    slides,
  };
  const deckPath = path.join(TMP, "deck.json");
  fs.writeFileSync(deckPath, JSON.stringify(deck, null, 2));
  const html = path.join(TMP, "carousel.html");
  const buildArgs = ["--deck", deckPath, "--out", html].concat(py ? ["--analysis", analysis] : []);
  node("build.js", buildArgs.concat(["--strict"]));
  node("export.js", ["--html", html, "--out", OUT, "--no-contact"]);

  const report = JSON.parse(fs.readFileSync(path.join(OUT, "_report.json"), "utf8"));
  if (report.pageErrors.length) fail("page errors: " + report.pageErrors.join("; "));
  if (report.slides.length !== slides.length) fail(`expected ${slides.length} slides, got ${report.slides.length}`);
  for (const name of report.slides) {
    const [w, h] = pngSize(path.join(OUT, name));
    if (w !== 1080 || h !== 1920) fail(`${name} is ${w}x${h}, expected 1080x1920`);
  }
  if (report.issues.length) {
    report.issues.forEach((i) => console.error(`  ! slide ${i.slide} ${i.el} ${i.reason} [${i.overlap}] "${i.text}"`));
    fail(report.issues.length + " safe-zone issue(s)");
  }
  const up = path.join(OUT, "upload");
  if (fs.readdirSync(up).length !== slides.length) fail("upload/ does not hold one JPEG per slide");
  step(`${slides.length} slides: ${TEMPLATES.length} template cases, ${PRESETS.length} presets, ${ART.length} generators - 1080x1920, safe zones clear, upload/ written`);

  /* --- 3. audit, fixing until clean ------------------------------------- */
  if (py) {
    let clean = false, last = "";
    for (let round = 1; round <= 4 && !clean; round++) {
      const r = spawnSync(py, [path.join(HERE, "scripts", "audit.py"), "--out", OUT, "--fix", deckPath], { encoding: "utf8" });
      last = r.stdout || "";
      clean = !/^FAIL/m.test(last);
      if (!clean) {
        node("build.js", buildArgs);
        node("export.js", ["--html", html, "--out", OUT, "--no-contact", "--no-upload"]);
      }
    }
    if (!clean) {
      console.error(last.split("\n").filter((l) => /^\s*X|FAIL/.test(l)).join("\n"));
      fail("readability audit still failing after --fix");
    }
    step("readability audit clean (contrast >= 3:1 everywhere, size floors held)");
  }

  /* --- 4. the studio, driven like a reviewer ---------------------------- */
  const b2 = await chromium.launch();
  const page = await b2.newPage({ viewport: { width: 1500, height: 1000 } });
  const errs = [];
  page.on("pageerror", (e) => errs.push(String(e)));
  await page.goto("file:///" + html.replace(/\\/g, "/"));
  await page.waitForSelector('body[data-ready="1"]');
  await page.waitForFunction(() => window.CAROUSEL && window.CAROUSEL.toggle);
  const sparkleCollisions = await page.evaluate(() => window.CAROUSEL.slides.flatMap((slide, i) => {
    const labels = [...slide.querySelectorAll('.annotation:not([hidden])')].map(n => n.getBoundingClientRect());
    return [...slide.querySelectorAll('.gen-sparkles path')].filter(n => {
      const r = n.getBoundingClientRect();
      return labels.some(b => r.left < b.right && r.right > b.left && r.top < b.bottom && r.bottom > b.top);
    }).map(() => i + 1);
  }));
  if (sparkleCollisions.length) fail('sparkles overlap annotations on slides ' + sparkleCollisions.join(', '));
  // Full-height editorial boxes must fit identically in the scaled studio.
  // Subpixel rounding once shrank one preview title to the minimum size.
  const editorialSizes = await page.evaluate(() => window.CAROUSEL.slides.map((s, i) => ({
    slide: i + 1, template: s.dataset.template,
    size: s.querySelector(".headline") ? parseFloat(getComputedStyle(s.querySelector(".headline")).fontSize) : null
  })).filter((s) => ["cover-italic", "numbered-moment", "soft-close", "cover-brush", "collage-right", "collage-foot", "cover-diary", "diary-note", "diary-stack", "cover-routine", "routine-pair", "routine-note", "numbered-editorial"].includes(s.template) && s.size !== null));
  editorialSizes.forEach((s) => {
    const exported = report.boxes.find((b) => b.slide === s.slide && b.el === "headline");
    if (!exported || Math.abs(exported.fontSize - s.size) > 1) fail("studio/export type size differs on slide " + s.slide);
  });
  await page.click('.review[data-index="0"] [data-v="keep"]');
  await page.click('.review[data-index="1"] [data-v="change"]');
  await page.fill('.review[data-index="1"] textarea', "selftest note");
  await page.evaluate(() => {
    window.CAROUSEL.toggle("strip");
    window.CAROUSEL.toggle("grid");
    window.CAROUSEL.toggle("grid");
    window.CAROUSEL.toggle("crop");
    window.CAROUSEL.toggle("chrome");
    window.CAROUSEL.toggle("chrome");
    window.CAROUSEL.setSlideTune(0, { focus: [0.34, 0.41], zoom: 1.15, scrim: 0.62, grade: "kodak-warm" });
    window.CAROUSEL.slides[2].querySelector(".headline").innerHTML = "Goes <mark>sideways</mark>";
    window.CAROUSEL.slides[3].querySelector(".headline").innerHTML = "Mixed <em>quiet</em> and <mark>bold</mark>";
    const annotated = window.CAROUSEL.slides.find((s) => s.querySelector('.annotation'));
    annotated.querySelector('.annotation').textContent = 'edited label';
  });
  const studioFlags = await page.evaluate(() => ({
    strip: document.body.dataset.strip,
    grid: document.body.dataset.grid,
    crop: document.body.dataset.crop,
    chromeLabel: document.querySelector('#hud [data-k="chrome"]').textContent,
  }));
  const edits = await page.evaluate(() => window.CAROUSEL.collectEdits(true));
  await page.evaluate(() => document.activeElement && document.activeElement.blur());
  await page.keyboard.press("p");
  await page.waitForSelector(".play .play-slot .slide", { timeout: 5000 }).catch(() => fail("play mode did not open"));
  // Pause first: play mode auto-advances every few seconds, and on a slow CI
  // runner the timer fired between opening and checking - one slide too far.
  await page.keyboard.press(" ");
  const start = await page.evaluate(() => [].indexOf.call(document.querySelectorAll(".play-bars i"), document.querySelector(".play-bars i.now")));
  const paused = await page.evaluate(() => document.querySelector(".play-bars").classList.contains("paused"));
  await page.keyboard.press("ArrowRight");
  const now = await page.evaluate(() => [].indexOf.call(document.querySelectorAll(".play-bars i"), document.querySelector(".play-bars i.now"))) - start;
  await page.keyboard.press("Escape");
  const closed = await page.evaluate(() => !document.querySelector(".play"));
  await b2.close();
  if (errs.length) fail("studio errors: " + errs.join("; "));
  if (studioFlags.strip !== "1" || studioFlags.grid !== "3x4" || studioFlags.crop !== "1" || !/IG|TikTok/.test(studioFlags.chromeLabel)) {
    fail("studio toggles did not update DOM state: " + JSON.stringify(studioFlags));
  }
  if (!edits.approved || edits.slides[0].status !== "keep" || edits.slides[1].status !== "change" ||
      edits.slides[1].note !== "selftest note" || edits.slides[2].text !== "Goes *sideways*" ||
      edits.slides[3].text !== "Mixed _quiet_ and *bold*" ||
      edits.slides[0].zoom !== 1.15 || edits.slides[0].scrim !== 0.62 || edits.slides[0].grade !== "kodak-warm" ||
      !Array.isArray(edits.slides[0].focus) || edits.slides[0].focus[0] !== 0.34) {
    fail("studio edits came back wrong: " + JSON.stringify(edits.slides.slice(0, 4)));
  }
  if (!paused) fail("play mode did not pause on space");
  if (now !== 1 || !closed) fail("play mode did not advance or close");
  step("studio: verdicts, notes, inline edit, strip/grid/crop/chrome/tune, approve, play mode");

  /* --- 5. apply-edits round trip ---------------------------------------- */
  const editsPath = path.join(TMP, "edits.json");
  fs.writeFileSync(editsPath, JSON.stringify(edits));
  const outText = node("apply-edits.js", ["--deck", deckPath, "--edits", editsPath]);
  const merged = JSON.parse(fs.readFileSync(deckPath, "utf8"));
  if (merged.slides[2].text !== "Goes *sideways*" || merged.slides[3].text !== "Mixed _quiet_ and *bold*") {
    fail("apply-edits did not write the edited copy");
  }
  if (merged.slides[0].zoom !== 1.15 || merged.slides[0].scrim !== 0.62 ||
      merged.slides[0].grade !== "kodak-warm" ||
      merged.slides[0].focus[0] !== 0.34 || merged.slides[0].focus[1] !== 0.41) {
    fail("apply-edits did not merge focus/zoom/scrim/grade tunes");
  }
  const annotationIndex = slides.findIndex((s) => s.annotations && s.annotations.length);
  const originalAnnotation = slides[annotationIndex].annotations[0];
  const mergedAnnotation = merged.slides[annotationIndex].annotations[0];
  if (mergedAnnotation.text !== "edited label" ||
      ['x', 'y', 'w', 'surface'].some((k) => mergedAnnotation[k] !== originalAnnotation[k])) {
    fail("apply-edits did not preserve annotation text and placement");
  }
  // Test slide reorder & annotationPos round-trip on a separate deck copy.
  const reorderDeckPath = path.join(TMP, "deck-reorder.json");
  const reorderEditsPath = path.join(TMP, "edits-reorder.json");
  fs.copyFileSync(deckPath, reorderDeckPath);
  const swapOrder = merged.slides.map((_, idx) => idx);
  [swapOrder[0], swapOrder[1]] = [swapOrder[1], swapOrder[0]];
  const firstTemplateBefore = merged.slides[0].template;
  const secondTemplateBefore = merged.slides[1].template;
  fs.writeFileSync(reorderEditsPath, JSON.stringify({
    approved: true,
    order: swapOrder,
    slides: [{ index: annotationIndex, annotationPos: { 0: { x: 0.25, y: 0.45 } }, status: "keep" }],
  }));
  node("apply-edits.js", ["--deck", reorderDeckPath, "--edits", reorderEditsPath]);
  const reordered = JSON.parse(fs.readFileSync(reorderDeckPath, "utf8"));
  if (reordered.slides[0].template !== secondTemplateBefore || reordered.slides[1].template !== firstTemplateBefore) {
    fail("apply-edits did not reorder slides");
  }
  const movedAnn = reordered.slides[annotationIndex].annotations[0];
  if (movedAnn.x !== 0.25 || movedAnn.y !== 0.45) {
    fail("apply-edits did not update annotationPos");
  }
  if (!/APPROVED/.test(outText) || !/selftest note/.test(outText)) fail("apply-edits summary is missing the verdict or the note");
  step("apply-edits merged copy, visual tunes, order & annotationPos cleanly");

  /* --- 6. frames from video --------------------------------------------- */
  const ff = spawnSync("ffmpeg", ["-version"], { encoding: "utf8" });
  if (ff.status === 0 && py) {
    const clips = path.join(TMP, "clips");
    fs.mkdirSync(clips, { recursive: true });
    const clipFile = path.join(clips, "t.mp4");
    run("ffmpeg", ["-v", "error", "-y", "-f", "lavfi", "-i", "testsrc2=size=720x1280:rate=24:duration=3",
                   "-pix_fmt", "yuv420p", clipFile], "ffmpeg");
    run(py, [path.join(HERE, "scripts", "frames.py"), "--videos", clips, "--out", path.join(TMP, "frames"), "--count", "3"], "frames.py");
    const got = JSON.parse(fs.readFileSync(path.join(TMP, "frames", "_frames.json"), "utf8"));
    if (!got.length) fail("frames.py extracted nothing");
    if (!fs.existsSync(path.join(TMP, "frames", "_frames.html"))) fail("frames.py did not write _frames.html");
    const aroundDir = path.join(TMP, "frames-around");
    run(py, [path.join(HERE, "scripts", "frames.py"), "--video", clipFile, "--around", "1.5", "--span", "0.3", "--step", "0.3", "--out", aroundDir], "frames.py --around");
    const gotAround = JSON.parse(fs.readFileSync(path.join(aroundDir, "_frames.json"), "utf8"));
    if (gotAround.length < 3) fail(`frames.py --around expected >= 3 neighbor frames, got ${gotAround.length}`);
    step(`frames.py pulled ${got.length} frame(s) + _frames.html & ${gotAround.length} --around neighbor beats`);
  } else {
    skipped.push("video frames (" + (py ? "no ffmpeg" : "no python") + ")");
  }

  /* --- 7. multi-platform export (ig-4x5 and ig-3x4) --------------------- */
  const multiDeckPath = path.join(TMP, "multi-deck.json");
  const multiOut = path.join(TMP, "multi-out");
  const multiDeck = {
    title: "selftest-multi", photos: "./photos", seed: "selftest-multi",
    theme: { preset: "sunlit", grade: "kodak-warm" },
    slides: [
      { template: "cover", role: "cover", photo: "a.png", text: "Multi _format_ *cover*", sub: "holds 1:1 and 3:4", highlight: "pill" },
      { template: "cover-ribbon", photo: "b.png", kicker: "along the shore", text: "Warm // light" },
      { template: "editorial-split", photo: "c.png", kicker: "01", text: "Balanced split", sub: "clean bottom space" },
      { template: "diary-stack", photo: "a.png", photos: ["a.png", "b.png"], text: "Two frames", sub: "matching halves" },
      { template: "triptych-strip", photos: ["a.png", "b.png", "c.png"], text: "Three cinema frames" },
      { template: "inset-editorial", photo: "a.png", photos: ["a.png", "b.png"], text: "Detail inset" },
      { template: "native-caption", photo: "b.png", text: "Native pill // on 4:5 and 3:4" },
      { template: "spec-card", photo: "c.png", kicker: "facts", text: "Space specs", specs: [{ label: "Ratio", value: "4:5 & 3:4" }] },
      { template: "seamless-pan", photo: "a.png", pan: "left", text: "Pan left" },
      { template: "seamless-pan", photo: "a.png", pan: "right", text: "Pan right" },
      { template: "photo-close", role: "cta", photo: "c.png", text: "Save for later", cta: "save" },
    ],
  };
  fs.writeFileSync(multiDeckPath, JSON.stringify(multiDeck, null, 2));
  const multiExportArgs = ["--deck", multiDeckPath, "--formats", "ig-4x5,ig-3x4", "--out", multiOut, "--no-contact", "--strict"];
  if (py) multiExportArgs.push("--analysis", analysis);
  node("export.js", multiExportArgs);
  const expectedDims = { "ig-4x5": [1080, 1350], "ig-3x4": [1080, 1440] };
  for (const [fmtName, [ew, eh]] of Object.entries(expectedDims)) {
    const dir = path.join(multiOut, fmtName);
    const rep = JSON.parse(fs.readFileSync(path.join(dir, "_report.json"), "utf8"));
    if (rep.pageErrors.length) fail(`${fmtName} page errors: ` + rep.pageErrors.join("; "));
    if (rep.issues.length) fail(`${fmtName} safe-zone issues: ` + JSON.stringify(rep.issues));
    for (const sName of rep.slides) {
      const [sw, sh] = pngSize(path.join(dir, sName));
      if (sw !== ew || sh !== eh) fail(`${fmtName}/${sName} is ${sw}x${sh}, expected ${ew}x${eh}`);
    }
    if (py) {
      const ar = spawnSync(py, [path.join(HERE, "scripts", "audit.py"), "--out", dir, "--strict"], { encoding: "utf8" });
      if (ar.status !== 0) fail(`${fmtName} audit failed:\n` + (ar.stdout || ar.stderr));
    }
  }
  step("multi-platform export: ig-4x5 (1080x1350) & ig-3x4 (1080x1440) clear and audited");

  /* --- 8. interactive showcase gallery --------------------------------- */
  const galHtml = path.join(TMP, "gallery.html");
  const galArgs = ["--photos", PHOTOS, "--out", galHtml].concat(py ? ["--analysis", analysis] : []);
  node("gallery.js", galArgs);
  const b3 = await chromium.launch();
  const gp = await b3.newPage({ viewport: { width: 1440, height: 960 } });
  const galErrs = [];
  gp.on("pageerror", (e) => galErrs.push(String(e)));
  await gp.goto("file:///" + galHtml.replace(/\\/g, "/"));
  const templateCount = new Set(TEMPLATES.map((slide) => slide.template)).size;
  await gp.waitForFunction((count) => window.GALLERY && window.GALLERY.count === count, templateCount);
  const galleryTemplates = await gp.evaluate(() => document.querySelectorAll("#gal-grid .gal-card").length);
  await gp.evaluate(() => window.GALLERY_SET({ preset: "riso", format: "ig-4x5" }));
  await gp.waitForFunction(() => window.GALLERY && window.GALLERY.preset === "riso" && window.GALLERY.format === "ig-4x5");
  await gp.evaluate(() => window.GALLERY_SET({ tab: "presets" }));
  await gp.waitForFunction((count) => window.GALLERY && window.GALLERY.tab === "presets" && window.GALLERY.count === count, PRESETS.length);
  const galleryPresets = await gp.evaluate(() => document.querySelectorAll("#gal-grid .gal-card").length);
  await b3.close();
  if (galErrs.length) fail("gallery errors: " + galErrs.join("; "));
  if (galleryTemplates !== templateCount || galleryPresets !== PRESETS.length) {
    fail(`gallery counts mismatch: templates=${galleryTemplates}, presets=${galleryPresets}`);
  }
  step(`gallery.js: ${templateCount} templates & ${PRESETS.length} presets rendered with 0 errors`);

  fs.rmSync(TMP, { recursive: true, force: true });
  console.log("OK - " + slides.length + " slides, " + TEMPLATES.length + " template cases, " +
    PRESETS.length + " presets, " + ART.length + " generators" +
    (skipped.length ? "  (skipped: " + skipped.join("; ") + ")" : ""));
})().catch((e) => fail(String(e && e.stack ? e.stack : e)));
