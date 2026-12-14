#!/usr/bin/env node
/**
 * gallery.js - build a standalone interactive HTML gallery showing every
 * template and preset using any real photo folder or demo photos.
 *
 *   node skills/tiktok-photo-carousel/scripts/gallery.js \
 *     --photos examples/photos --analysis examples/decks/analysis.json \
 *     --out examples/gallery.html
 *
 * Options:
 *   --photos    photo folder (default: examples/photos)
 *   --out       output html (default: examples/gallery.html)
 *   --analysis  analysis.json from scripts/analyze.py (optional)
 *   --title     gallery title (default: "Carousel Template & Preset Gallery")
 */
const fs = require("fs");
const path = require("path");
const localFontCss = require("./local-fonts");

function argv(name, fallback) {
  const i = process.argv.indexOf("--" + name);
  if (i < 0) return fallback;
  const v = process.argv[i + 1];
  return v && !v.startsWith("--") ? v : fallback;
}

const HERE = path.resolve(__dirname, "..");
const REPO = path.resolve(HERE, "..", "..");
const photosDir = path.resolve(argv("photos", path.join(REPO, "examples", "photos")));
const outPath = path.resolve(argv("out", path.join(REPO, "examples", "gallery.html")));
const title = argv("title", "Carousel Template & Preset Gallery");

if (!fs.existsSync(photosDir) || !fs.statSync(photosDir).isDirectory()) {
  console.error("No such photos folder: " + photosDir);
  process.exit(1);
}

const IMG_EXT = /\.(jpg|jpeg|png|webp)$/i;
const photos = fs.readdirSync(photosDir).filter((f) => IMG_EXT.test(f)).sort();
if (!photos.length) {
  console.error("No photos (.jpg/.jpeg/.png/.webp) in " + photosDir);
  process.exit(1);
}

const analysisCandidates = [
  argv("analysis", null),
  path.join(path.dirname(outPath), "analysis.json"),
  path.join(photosDir, "analysis.json"),
  path.join(REPO, "examples", "decks", "analysis.json"),
].filter(Boolean);
let analysis = {};
for (const c of analysisCandidates) {
  const p = path.resolve(c);
  if (fs.existsSync(p) && fs.statSync(p).isFile()) {
    analysis = JSON.parse(fs.readFileSync(p, "utf8").replace(/^\uFEFF/, ""));
    break;
  }
}

/* --- pick orientation-smart sample photos ------------------------------- */
const portraits = photos.filter((f) => analysis[f] && analysis[f].orient === "portrait");
const landscapes = photos.filter((f) => analysis[f] && analysis[f].orient === "landscape");
const pickPhoto = (pool, idx, fallbackPool) => {
  const src = pool.length ? pool : fallbackPool;
  return src[idx % src.length];
};
const pMain = (idx) => pickPhoto(portraits, idx, photos);
const pWide = (idx) => pickPhoto(landscapes, idx, photos);
const pAny = (idx) => photos[idx % photos.length];

/* --- load presets -------------------------------------------------------- */
const presetsDir = path.join(HERE, "presets");
const presetFiles = fs.readdirSync(presetsDir).filter((f) => f.endsWith(".json")).sort();
const presets = {};
const presetCssChunks = [];
const presetMeta = [];
presetFiles.forEach((f) => {
  const name = f.replace(/\.json$/, "");
  const p = JSON.parse(fs.readFileSync(path.join(presetsDir, f), "utf8").replace(/^\uFEFF/, ""));
  presets[name] = { name, theme: p.theme || {}, art: p.art || {} };
  if (p.css) presetCssChunks.push(`/* === PRESET: ${name} === */\n${p.css}`);
  presetMeta.push({
    name,
    vibe: p.notes || p.vibe || p.signature || "",
    useWhen: p.useWhen || "",
    templates: p.templates || [],
  });
});

/* --- template catalog -------------------------------------------------- */
const CATEGORIES = [
  { id: "all", label: "All templates" },
  { id: "covers", label: "Covers" },
  { id: "editorial", label: "Editorial" },
  { id: "multi-photo", label: "Multi-Photo" },
  { id: "cards", label: "Cards & Facts" },
  { id: "diary-native", label: "Diary & Native" },
  { id: "closers-fx", label: "Closers & FX" },
];

const CATALOG = [
  // Covers (9)
  { category: "covers", nativePreset: "atlas", desc: "Centred cover holding the 1:1 grid crop", slide: { role: "cover", template: "cover", photo: pMain(0), kicker: "walk notes", text: "Evening light // along the _bay_", sub: "six stops worth keeping", swipe: "swipe" } },
  { category: "covers", nativePreset: "kinetic", desc: "Edge-to-edge poster display cover", slide: { role: "cover", template: "cover-word", photo: pMain(1), kicker: "weekend", text: "Nobody films // this *corner*", sub: "five minutes off the main road" } },
  { category: "covers", nativePreset: "contour", desc: "Half photo, half solid colour block", slide: { role: "cover", template: "cover-split", photo: pMain(2), kicker: "field guide", text: "Quiet streets // after *rain*", sub: "late afternoon walk" } },
  { category: "covers", nativePreset: "washi", desc: "Framed gallery print with deckle bevel", slide: { role: "cover", template: "cover-frame", photo: pMain(0), kicker: "archive", text: "Held on *paper*", sub: "natural light only" } },
  { category: "covers", nativePreset: "sunlit", desc: "Paper ribbon kicker strips and edge doodles", slide: { role: "cover", template: "cover-ribbon", photo: pMain(1), kicker: "Notes from // the long way home", text: "Slow hours." } },
  { category: "covers", nativePreset: "together", desc: "Romantic serif italic cover in safe center", slide: { role: "cover", template: "cover-italic", photo: pMain(2), text: "quiet // weekends", sub: "(A SMALL ROUTE TO SAVE)" } },
  { category: "covers", nativePreset: "harvest", desc: "Hand-brush headline paired with paper sub", slide: { role: "cover", template: "cover-brush", photo: pMain(0), text: "Late sun // by the pier", sub: "WAIT FOR 16:40" } },
  { category: "covers", nativePreset: "weekender", desc: "Clean mono diary opener in the center", slide: { role: "cover", template: "cover-diary", photo: pMain(1), text: "three mornings // outside" } },
  { category: "covers", nativePreset: "dew", desc: "Two stacked photos with translucent callout", slide: { role: "cover", template: "cover-routine", photo: pMain(0), photos: [pMain(0), pMain(1)], text: "a slower route", annotations: [{ text: "first stop", x: 0.14, y: 0.28, w: 0.34 }] } },

  // Editorial (10)
  { category: "editorial", nativePreset: "atlas", desc: "Full-bleed photo with crisp top/bottom copy", slide: { role: "hook", template: "full-bleed-hook", photo: pMain(1), kicker: "stop 01", text: "Stay past *sunset* by twenty minutes", sub: "the concrete turns warm amber" } },
  { category: "editorial", nativePreset: "contour", desc: "Top photo above a clean solid editorial base", slide: { role: "build", template: "editorial-split", photo: pWide(0), kicker: "02", text: "Room to breathe", sub: "Built for landscape frames that shouldn't be cropped tall." } },
  { category: "editorial", nativePreset: "together", desc: "High numeral on top, quiet story at the foot", slide: { role: "build", template: "numbered-moment", photo: pMain(2), kicker: "03", text: "the long walk // back", sub: "no rush // just salt air" } },
  { category: "editorial", nativePreset: "atlas", desc: "Structured numbered story with serif & body contrast", slide: { role: "build", template: "numbered-editorial", photo: pMain(0), kicker: "04", text: "Walk the _east_ jetty", sub: "empty after five every weekday" } },
  { category: "editorial", nativePreset: "atlas", desc: "Restrained lower-third caption, wide open photo", slide: { role: "build", template: "whisper-editorial", photo: pMain(1), kicker: "location note", text: "Open water, // clean horizon", sub: "shot at 35mm, natural grain" } },
  { category: "editorial", nativePreset: "fieldnotes", desc: "Blurred atmospheric wash carrying one pull quote", slide: { role: "beat", template: "quote-pull", photo: pMain(2), text: "Good frames come from staying ten minutes longer.", sub: "field note" } },
  { category: "editorial", nativePreset: "kinetic", desc: "Diagonal wedge crop slicing photo and copy", slide: { role: "build", template: "diagonal-split", photo: pMain(0), text: "Cut along the line", sub: "high-contrast split" } },
  { category: "editorial", nativePreset: "terminal", desc: "Broadcast lower-third bar with slide counter", slide: { role: "build", template: "caption-bar", photo: pWide(1), text: "West pier facing the channel — windy, zero crowds." } },
  { category: "editorial", nativePreset: "riso", desc: "Screen-print duotone poster tinted from the photo", slide: { role: "build", template: "duotone-poster", photo: pMain(1), text: "Two inks // off the frame", pos: "top" } },
  { category: "editorial", nativePreset: "washi", desc: "Arch window cutout on textured paper ground", slide: { role: "build", template: "arch-window", photo: pMain(2), kicker: "arch", text: "Framed through // stone", sub: "calm breathing space" } },

  // Multi-photo (9)
  { category: "multi-photo", nativePreset: "atlas", desc: "Three stacked cinema / video-still letterboxes", slide: { role: "build", template: "triptych-strip", photos: [pWide(0), pWide(1), pWide(2)], labels: ["16:20", "16:35", "16:48"], text: "Three video frames // from one clip" } },
  { category: "multi-photo", nativePreset: "weekender", desc: "35mm roll proof sheet with frame codes", slide: { role: "build", template: "contact-sheet", photos: [pAny(0), pAny(1), pAny(2), pAny(3)], text: "Four frames, // one afternoon", sub: "sequential sequence" } },
  { category: "multi-photo", nativePreset: "atlas", desc: "Full establishing shot + floating detail inset", slide: { role: "build", template: "inset-editorial", photo: pMain(0), photos: [pMain(0), pWide(0)], text: "Wide scene // plus _texture_", sub: "paired with closeup" } },
  { category: "multi-photo", nativePreset: "photodump", desc: "Asymmetric multi-frame gallery grid", slide: { role: "build", template: "bento", photos: [pMain(0), pWide(0), pWide(1), pMain(2)], labels: ["01", "", "", "04"], text: "One walk, // four frames" } },
  { category: "multi-photo", nativePreset: "kinetic", desc: "Edge-to-edge before/after or wide vs detail split", slide: { role: "payoff", template: "compare", photos: [pAny(0), pAny(1)], labels: ["16:10", "16:50"], text: "Same pier, // forty minutes apart" } },
  { category: "multi-photo", nativePreset: "terminal", desc: "Vertical 35mm sprocket contact strip", slide: { role: "build", template: "film-strip", photos: [pWide(0), pWide(1), pWide(2)], text: "Three frames on 35mm" } },
  { category: "multi-photo", nativePreset: "photodump", desc: "Layered physical prints held with translucent tape", slide: { role: "build", template: "polaroid-stack", photo: pAny(0), photos: [pAny(0), pAny(1)], text: "two keepsakes // from the bag" } },
  { category: "multi-photo", nativePreset: "harvest", desc: "Brush title with crisp paper labels & inset shot", slide: { role: "build", template: "collage-right", photo: pMain(0), photos: [pMain(0), pMain(1)], text: "Walk // slowly", sub: "OPEN HORIZON // COLD SEA" } },
  { category: "multi-photo", nativePreset: "harvest", desc: "Left stack paired with offset horizontal cutout", slide: { role: "build", template: "collage-foot", photo: pMain(1), photos: [pMain(1), pWide(0)], text: "Save the // light", sub: "BEST AROUND FOUR" } },

  // Cards & Facts (6)
  { category: "cards", nativePreset: "atlas", desc: "Structured info rows on glass or solid paper card", slide: { role: "build", template: "spec-card", photo: pMain(0), kicker: "field facts", text: "Bay promenade", specs: [{ label: "Best hour", value: "16:20 - 17:00" }, { label: "Access", value: "Open walkway" }, { label: "Lens", value: "28mm" }] } },
  { category: "cards", nativePreset: "contour", desc: "Luminous frosted card floating over blurred photo", slide: { role: "build", template: "frosted-card", photo: pMain(1), kicker: "note", text: "Bring a tripod // or lean on the rail", sub: "glass surface isolates short advice cleanly" } },
  { category: "cards", nativePreset: "weekender", desc: "Apple-Notes style pill header + tabular readout", slide: { role: "build", template: "notes-card", photo: pMain(2), noteLabel: "remember", text: "16:40", sub: "when the harbour water goes flat" } },
  { category: "cards", nativePreset: "fieldnotes", desc: "Vertical margin label + rule over bottom caption", slide: { role: "build", template: "index-card", photo: pMain(0), edgeLabel: "bay side", text: "Index tab", sub: "hand-held field reference" } },
  { category: "cards", nativePreset: "washi", desc: "Procedural SVG torn paper over live photography", slide: { role: "build", template: "torn-reveal", photo: pMain(1), text: "Torn reveal", sub: "unique deckle edge per slide" } },
  { category: "cards", nativePreset: "photodump", desc: "Casual labels with pen circle aimed at focus point", slide: { role: "build", template: "sticker-chaos", photo: pMain(2), text: "Look right // *here*", stickers: [{ text: "favorite spot", x: 0.56, y: 0.56, rot: -7 }] } },

  // Diary & Native (7)
  { category: "diary-native", nativePreset: "photodump", desc: "Native phone pill lines — photo stays bright", slide: { role: "build", template: "native-caption", photo: pMain(0), text: "When the light turns golden // five minutes before closing", sub: "feels native to the feed" } },
  { category: "diary-native", nativePreset: "weekender", desc: "Tiny mono diary line tucked at the foot", slide: { role: "build", template: "diary-note", photo: pMain(1), text: "late ferry crossing", sub: "still warm in November" } },
  { category: "diary-native", nativePreset: "weekender", desc: "Seamless 50/50 vertical stack with center caption", slide: { role: "build", template: "diary-stack", photo: pMain(0), photos: [pMain(0), pMain(2)], text: "before and after", sub: "ten minutes apart" } },
  { category: "diary-native", nativePreset: "dew", desc: "Minimalist photo stack + positioned translucent note", slide: { role: "build", template: "routine-pair", photo: pMain(0), photos: [pMain(0), pMain(1)], annotations: [{ text: "step outside early", x: 0.14, y: 0.22, w: 0.36 }] } },
  { category: "diary-native", nativePreset: "dew", desc: "Clean single frame with single floating callout", slide: { role: "build", template: "routine-note", photo: pMain(2), annotations: [{ text: "the quietest bench // on the whole pier", x: 0.18, y: 0.46, w: 0.48 }] } },
  { category: "diary-native", nativePreset: "sunlit", desc: "Ribbon place tag with corner flow accents", slide: { role: "build", template: "ribbon-destination", photo: pMain(0), kicker: "west bay", text: "Harbour // stairs." } },
  { category: "diary-native", nativePreset: "sunlit", desc: "Soft travel suggestion on warm film tint", slide: { role: "build", template: "ribbon-tip", photo: pMain(1), kicker: "worth the walk", text: "Stay late" } },

  // Reference-led editorial layouts.
  { category: "covers", nativePreset: "after-dark", desc: "Glowing white cover type over a muted photograph", slide: { role: "cover", template: "cover-glow-type", photo: pMain(0), kicker: "Look up", text: "After // dark", align: "center", scrim: 0.70 } },
  { category: "editorial", nativePreset: "after-dark", desc: "Full-bleed monochrome editorial with optional outline type", slide: { template: "glow-type", photo: pMain(1), kicker: "Along the water", text: "*Late* light", pos: "lower", variant: "outline", scrim: 0.76 } },
  { category: "covers", nativePreset: "cutout-press", desc: "Slanted condensed type and an orange-edged monochrome subject", slide: { role: "cover", template: "cover-cutout-poster", photo: pMain(1), text: "What // catches // *the light?*", scrim: 0.72 } },
  { category: "covers", nativePreset: "studio-manifesto", desc: "Oxblood type on warm paper, with optional circled emphasis", slide: { role: "cover", template: "cover-studio-type", kicker: "Light study", text: "Follow // the *light.*", sub: "A short walk by the bay." } },
  { category: "editorial", nativePreset: "studio-manifesto", desc: "Tight cream typography over photo, with a paper-and-photo variant", slide: { template: "studio-photo", photo: pMain(0), kicker: "At the rail", text: "Watch the // water.", pos: "middle", scrim: 0.76 } },
  { category: "covers", nativePreset: "doodle-diary", desc: "Butter-yellow diary lettering over candid photography", slide: { role: "cover", template: "cover-doodle-diary", photo: pMain(2), text: "A walk by // the water", align: "center", scrim: 0.77 } },
  { category: "diary-native", nativePreset: "doodle-diary", desc: "Tilted rounded title, blue paper strips and hand-drawn marks", slide: { template: "doodle-note", photo: pMain(1), text: "Stay a little", sub: "let the sky // change colour", variant: "tilted", pos: "middle", scrim: 0.77 } },
  { category: "covers", nativePreset: "dream-stack", desc: "Pixel captions over a midnight photo window with an optional CRT bezel", slide: { role: "cover", template: "cover-dream-stack", photo: pMain(1), text: "窓の向こうへ", sub: "Beyond the glass.", variant: "crt" } },

  { category: "covers", nativePreset: "creator-brief", desc: "Bold stacked white type over a creator photo", slide: { role: "cover", template: "cover-creator-brief", photo: pMain(0), text: "HOW I FRAME // A WALK", kicker: "Framing notes", align: "center", scrim: 0.86} },
  { category: "editorial", nativePreset: "creator-brief", desc: "Article typography with a wide photo and inset proof", slide: { role: "build", template: "creator-proof-panel", photo: pMain(0), photos: [pMain(0), pMain(1)], text: "Find the // leading lines.", size: 116, sub: "Let one line pull the eye into the frame."} },
  { category: "covers", nativePreset: "cutout-board", desc: "Graph-paper header with overlapping outlined photos", slide: { role: "cover", template: "cover-cutout-board", photos: [pMain(0), pMain(1), pMain(2)], text: "Make a // photo board", kicker: "A small collage exercise", sub: "Three frames that belong together."} },
  { category: "editorial", nativePreset: "cutout-board", desc: "Two layered photos under an editable collage note", slide: { role: "build", template: "cutout-board", photos: [pMain(0), pMain(1)], text: "Start with // two lines", sub: "The corridor and the horizon both pull your eye forward."} },
  { category: "covers", nativePreset: "personal-journal", desc: "Warm photo, pink italic type and an optional keepsake print", slide: { role: "cover", template: "cover-personal-journal", photo: pMain(2), photos: [pMain(2), pMain(1)], text: "A note from // _a slower day_", kicker: "From my photo diary", scrim: 0.81} },
  { category: "editorial", nativePreset: "personal-journal", desc: "Notebook binding with a candid photo and editable diary copy", slide: { role: "build", template: "journal-note", photo: pMain(0), photos: [pMain(0), pMain(1)], variant: "notebook", text: "I took the // _long way_", sub: "There was time to notice the light.", scrim: 0.92} },
  { category: "covers", nativePreset: "studio-index", desc: "Graphite cover, fine key lines and a contrast serif", slide: { role: "cover", template: "cover-studio-index", photo: pMain(0), text: "Learning to // _look again_", kicker: "A visual study"} },
  { category: "editorial", nativePreset: "studio-index", desc: "Full-bleed editorial interview frame with a lower title", slide: { role: "build", template: "studio-interview", photo: pMain(1), text: "Leave a little // _space_", kicker: "Composition", scrim: 0.92} },
  ...["crumb-house", "atarodo"].flatMap((nativePreset) => {
    const deck = require("../examples/" + nativePreset + ".json");
    return deck.slides.slice(0, 2).map((slide) => ({
      category: slide.role === "cover" ? "covers" : "editorial",
      nativePreset,
      desc: "Flyer Carousel · " + deck.title + " · " + slide.scene,
      slide: { ...slide, handle: deck.handle }
    }));
  }),
  { category: "covers", nativePreset: "pop-archive", desc: "Candy-paper cover, monochrome photo and code-drawn stickers", slide: { role: "cover", template: "cover-pop-archive", photo: pMain(0), text: "Three frames // worth keeping", sub: "The photo shelf"} },
  { category: "editorial", nativePreset: "pop-archive", desc: "A collectible photo card with a replaceable colour ground", slide: { role: "build", template: "pop-archive", photo: pMain(1), text: "A wide // open view", bg: "#C0B0E9", sub: "The blue hour"} },

  // Closers & FX (5)
  { category: "closers-fx", nativePreset: "atlas", desc: "Photo-backed closing frame with solid pill CTA", slide: { role: "cta", template: "photo-close", photo: pMain(2), text: "Save this route for your next free afternoon", sub: "keeps real photography through the last swipe", cta: "save" } },
  { category: "closers-fx", nativePreset: "together", desc: "Gentle closing line nested in parentheses", slide: { role: "cta", template: "soft-close", photo: pMain(0), text: "(send this to someone // you want to walk with)" } },
  { category: "closers-fx", nativePreset: "contour", desc: "Pure typographic closer in the deck's ground ink", slide: { role: "cta", template: "end-card", text: "Follow for quiet routes", sub: "all photos real, zero AI", cta: "follow" } },
  { category: "closers-fx", nativePreset: "atlas", desc: "Wide landscape cropped into a 2x continuous swipe pan", slide: { role: "build", template: "seamless-pan", photo: pWide(0), pan: "left", text: "Continuous // panorama", sub: "pair with pan: 'right' next" } },
  { category: "closers-fx", nativePreset: "liminal", desc: "Soft atmospheric vignette + sparkle code art", slide: { role: "build", template: "dreamcore-glow", photo: pMain(1), text: "Late dusk // haze", sub: "ambient atmosphere" } },
];

/* Fallback preset name if a nativePreset was renamed */
CATALOG.forEach((item) => {
  if (!presets[item.nativePreset]) item.nativePreset = "atlas";
});

/* --- extract SVG defs + CSS grain/linen vars from shell.html ------------ */
const shell = fs.readFileSync(path.join(HERE, "html", "shell.html"), "utf8");
const svgMatch = shell.match(/<svg[\s\S]*?<\/svg>/);
const svgDefs = svgMatch ? svgMatch[0] : "";
const grainMatch = shell.match(/--grain-url:[\s\S]*?\);(?=\r?\n)/);
const linenMatch = shell.match(/--linen-url:[\s\S]*?\);(?=\r?\n)/);
const shellVars = [grainMatch ? grainMatch[0] : "", linenMatch ? linenMatch[0] : ""].filter(Boolean).join("\n  ");

/* --- build comprehensive Google Fonts link across all presets ----------- */
function familyOf(css) {
  return css ? String(css).split(",")[0].replace(/['"]/g, "").trim() : "";
}
const GENERIC = /^(Carousel |system-ui|ui-|serif|sans-serif|monospace|cursive|Georgia|Times New Roman)/;
const specs = new Map();
const addSpec = (s) => { const f = s.split(":")[0].trim(); if (!specs.has(f)) specs.set(f, s.trim()); };
const addFam = (css, w) => { const f = familyOf(css); if (f && !GENERIC.test(f) && !specs.has(f)) specs.set(f, f + ":wght@" + w); };
const addSerif = (css) => { const f = familyOf(css); if (f && !GENERIC.test(f) && !specs.has(f)) specs.set(f, f + ":ital,wght@0,400;0,600;1,400;1,600"); };
Object.values(presets).forEach((p) => {
  const t = p.theme || {};
  (t.googleFonts || []).forEach(addSpec);
  addFam(t.display, "400;600;700;800;900");
  addFam(t.text, "300;400;500;600");
  addSerif(t.serif || "Cormorant Garamond");
  addFam(t.hand, "400;700");
  addFam(t.mono, "400;700");
});
const q = [...specs.values()].map((v) => "family=" + v.replace(/ /g, "+")).join("&");
const fontsHtml =
  '<link rel="preconnect" href="https://fonts.googleapis.com">\n' +
  '<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>\n' +
  `<link rel="stylesheet" href="https://fonts.googleapis.com/css2?${q}&display=swap">`;

const css = fs.readFileSync(path.join(HERE, "html", "templates.css"), "utf8") +
  "\n" + localFontCss(Object.values(presets)) + "\n\n" + presetCssChunks.join("\n\n");
const js = fs.readFileSync(path.join(HERE, "html", "art.js"), "utf8") + "\n" +
  fs.readFileSync(path.join(HERE, "html", "flyers.js"), "utf8") + "\n" +
  fs.readFileSync(path.join(HERE, "html", "engine.js"), "utf8");

let photoBase = path.relative(path.dirname(outPath), photosDir).split(path.sep).join("/");
if (photoBase && !photoBase.endsWith("/")) photoBase += "/";

/* Pass only analysis grids for photos actually referenced, keeping HTML lean */
const grids = {};
photos.forEach((f) => { if (analysis[f] && analysis[f].grid) grids[f] = analysis[f].grid; });

const bootstrapData = {
  title,
  photoBase,
  photos,
  coverPhoto: pMain(0),
  presets,
  presetMeta,
  categories: CATEGORIES,
  catalog: CATALOG,
  grids,
  analysis,
};

const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title.replace(/[<&]/g, "")}</title>
${fontsHtml}
<style>
${css}

/* === GALLERY UI ======================================================== */
:root {
  --k: 0.24;
  --mk: 0.40;
  ${shellVars}
  --ui: #eae8e3;
  --ui-dim: #928f88;
  --ui-bg: #101013;
  --ui-panel: #19191e;
  --ui-line: #2a2a32;
}
* { box-sizing: border-box; }
body {
  margin: 0;
  background: var(--ui-bg);
  color: var(--ui);
  font: 14px/1.5 ui-sans-serif, system-ui, -apple-system, sans-serif;
  padding: 148px 26px 96px;
}
#gal-hud {
  position: fixed; top: 0; left: 0; right: 0; z-index: 100;
  background: rgba(16,16,19,0.94);
  backdrop-filter: blur(14px);
  border-bottom: 1px solid var(--ui-line);
  padding: 12px 22px;
  display: flex; flex-direction: column; gap: 10px;
}
.gal-row { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 10px; }
.gal-title { font-weight: 700; font-size: 15px; letter-spacing: -0.01em; margin-right: 4px; }
.gal-count { font-size: 12.5px; color: var(--ui-dim); margin-right: auto; font-variant-numeric: tabular-nums; }
.gal-tabs, .gal-cats { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; }
#gal-hud button, #gal-hud select, #gal-hud input[type="search"] {
  font: inherit; font-size: 12.5px; color: var(--ui);
  background: #23232a; border: 1px solid var(--ui-line); border-radius: 8px;
  padding: 6px 11px;
}
#gal-hud button { cursor: pointer; }
#gal-hud button:hover { background: #2f2f38; }
#gal-hud button.on { background: var(--ui); color: #111; border-color: var(--ui); font-weight: 600; }
#gal-hud select { cursor: pointer; }
#gal-hud input[type="search"] { width: 190px; background: #141418; }
.gal-ctrl { display: inline-flex; align-items: center; gap: 5px; font-size: 12px; color: var(--ui-dim); }
.gal-ctrl input[type="range"] { width: 82px; accent-color: #3d7dff; cursor: pointer; }

#gal-grid {
  display: flex; flex-wrap: wrap; gap: 28px 22px;
  align-items: flex-start; justify-content: center;
}
.gal-card {
  width: calc(var(--W, 1080px) * var(--k));
  display: flex; flex-direction: column; gap: 8px;
}
.frame {
  position: relative;
  width: calc(var(--W, 1080px) * var(--k));
  height: calc(var(--H, 1920px) * var(--k));
  overflow: hidden; border-radius: 18px; background: #000; cursor: pointer;
  box-shadow: 0 18px 42px rgba(0,0,0,0.52), 0 0 0 1px var(--ui-line);
  transition: transform 0.16s ease, box-shadow 0.16s ease;
}
.frame:hover { transform: translateY(-2px); box-shadow: 0 24px 52px rgba(0,0,0,0.68), 0 0 0 1px #4c7dff; }
.frame > .slide { transform: scale(var(--k)); transform-origin: top left; }
.gal-meta { display: flex; flex-direction: column; gap: 3px; font-size: 12px; }
.gal-head { display: flex; align-items: center; gap: 6px; }
.gal-name { font-weight: 650; color: var(--ui); }
.gal-badge {
  font-size: 10.5px; color: var(--ui-dim); background: var(--ui-panel);
  border: 1px solid var(--ui-line); border-radius: 999px; padding: 1px 7px; margin-left: auto;
}
.gal-desc { color: var(--ui-dim); font-size: 11.5px; line-height: 1.35; }
.gal-actions { display: flex; gap: 6px; align-items: center; margin-top: 2px; }
.gal-actions button {
  font: inherit; font-size: 11px; color: var(--ui-dim); background: var(--ui-panel);
  border: 1px solid var(--ui-line); border-radius: 6px; padding: 3px 8px; cursor: pointer;
}
.gal-actions button:hover { color: var(--ui); border-color: var(--ui-dim); }

/* --- modal preview + snippet copy --- */
#gal-modal {
  position: fixed; inset: 0; z-index: 250; display: none;
  background: rgba(8,8,10,0.88); backdrop-filter: blur(8px);
  align-items: center; justify-content: center; padding: 24px;
}
#gal-modal.show { display: flex; }
.gal-modal-box {
  display: flex; flex-wrap: wrap; gap: 26px; align-items: center; justify-content: center;
  max-width: 1080px; width: 100%; background: var(--ui-panel);
  border: 1px solid var(--ui-line); border-radius: 18px; padding: 22px;
  box-shadow: 0 36px 90px rgba(0,0,0,0.75);
}
#gal-modal-slot {
  width: calc(var(--W, 1080px) * var(--mk));
  height: calc(var(--H, 1920px) * var(--mk));
  overflow: hidden; border-radius: 22px; background: #000; flex: none;
  box-shadow: 0 0 0 1px var(--ui-line);
}
#gal-modal-slot .frame {
  width: calc(var(--W, 1080px) * var(--mk));
  height: calc(var(--H, 1920px) * var(--mk));
  border-radius: 0; box-shadow: none; cursor: default; transform: none;
}
#gal-modal-slot .frame > .slide { transform: scale(var(--mk)); }
.gal-modal-info { flex: 1 1 300px; display: flex; flex-direction: column; gap: 12px; min-width: 0; }
.gal-modal-info h2 { margin: 0; font-size: 20px; }
.gal-modal-info p { margin: 0; color: var(--ui-dim); }
.gal-modal-info pre {
  margin: 0; background: #0d0d10; border: 1px solid var(--ui-line);
  border-radius: 10px; padding: 12px; font: 12px/1.45 ui-monospace, monospace;
  overflow: auto; max-height: 360px; color: #dcd9d0;
}
.gal-modal-btns { display: flex; gap: 8px; }
.gal-modal-btns button {
  font: inherit; font-size: 13px; border-radius: 8px; padding: 8px 14px; cursor: pointer;
  border: 1px solid var(--ui-line); background: #26262d; color: var(--ui);
}
.gal-modal-btns button.primary { background: #3d7dff; border-color: #3d7dff; color: #fff; font-weight: 600; }

#gal-toast {
  position: fixed; left: 50%; bottom: 26px; transform: translateX(-50%) translateY(20px);
  background: var(--ui); color: #111; font-weight: 600;
  padding: 10px 18px; border-radius: 999px; opacity: 0; pointer-events: none; transition: 0.2s; z-index: 300;
}
#gal-toast.show { opacity: 1; transform: translateX(-50%) translateY(0); }
</style>
</head>
<body>

<div id="gal-hud">
  <div class="gal-row">
    <span class="gal-title">${title.replace(/[<&]/g, "")}</span>
    <span class="gal-count" id="gal-count"></span>
    <div class="gal-tabs">
      <button type="button" class="on" data-tab="templates">${CATALOG.length} Templates</button>
      <button type="button" data-tab="presets">15 Presets Side-by-Side</button>
    </div>
    <input type="search" id="gal-search" placeholder="Filter templates...">
    <label class="gal-ctrl">Preset
      <select id="gal-preset">
        <option value="__native__">Template native</option>
        ${presetMeta.map((p) => `<option value="${p.name}">${p.name}</option>`).join("")}
      </select>
    </label>
    <label class="gal-ctrl">Format
      <select id="gal-format">
        <option value="tiktok-9x16">TikTok 9:16</option>
        <option value="ig-4x5">IG 4:5</option>
        <option value="ig-3x4">IG 3:4</option>
        <option value="square-1x1">Square 1:1</option>
        <option value="editorial-clean">Editorial Clean</option>
      </select>
    </label>
    <label class="gal-ctrl">Grade
      <select id="gal-grade">
        <option value="">Preset / default</option>
        <option value="none">None</option>
        <option value="natural">Natural</option>
        <option value="kodak-warm">Kodak warm</option>
        <option value="fuji-matte">Fuji matte</option>
        <option value="cafe-amber">Cafe amber</option>
        <option value="editorial-muted">Editorial muted</option>
        <option value="disposable-flash">Disposable flash</option>
        <option value="silver-bw">Silver B&amp;W</option>
      </select>
    </label>
    <button type="button" id="gal-xray">Safe zones</button>
    <button type="button" id="gal-chrome">Platform UI</button>
    <label class="gal-ctrl">Zoom<input id="gal-scale" type="range" min="0.16" max="0.42" step="0.02" value="0.24"></label>
  </div>
  <div class="gal-cats" id="gal-cats">
    ${CATEGORIES.map((c, idx) => `<button type="button" data-cat="${c.id}" class="${idx === 0 ? "on" : ""}">${c.label}</button>`).join("")}
  </div>
</div>

<div id="gal-grid"></div>

<div id="gal-modal">
  <div class="gal-modal-box">
    <div id="gal-modal-slot"></div>
    <div class="gal-modal-info">
      <h2 id="gal-modal-title"></h2>
      <p id="gal-modal-desc"></p>
      <pre id="gal-modal-json"></pre>
      <div class="gal-modal-btns">
        <button type="button" class="primary" id="gal-copy-json">Copy deck.json snippet</button>
        <button type="button" id="gal-close-modal">Close</button>
      </div>
    </div>
  </div>
</div>

<div id="gal-toast"></div>

${svgDefs}

<script>window.CAROUSEL_MANUAL_BOOT = true;</script>
<script>
${js}
</script>
<script>
(function () {
  var DATA = ${JSON.stringify(bootstrapData).replace(/<\/script/gi, "<\\/script")};
  var FORMATS = {
    "tiktok-9x16":     { format: "tiktok-9x16",     w: 1080, h: 1920, chrome: "tiktok",    gridCrop: "1:1",  safe: { top: 0.085, bottom: 0.15,  side: 0.07,  rail: 0.16, railTop: 0.42, counter: 0.12 } },
    "ig-4x5":          { format: "ig-4x5",          w: 1080, h: 1350, chrome: "instagram", gridCrop: "1:1",  safe: { top: 0.055, bottom: 0.075, side: 0.065, rail: 0,    railTop: 1,    counter: 0 } },
    "ig-3x4":          { format: "ig-3x4",          w: 1080, h: 1440, chrome: "instagram", gridCrop: "3:4",  safe: { top: 0.055, bottom: 0.075, side: 0.065, rail: 0,    railTop: 1,    counter: 0 } },
    "square-1x1":      { format: "square-1x1",      w: 1080, h: 1080, chrome: "instagram", gridCrop: "1:1",  safe: { top: 0.065, bottom: 0.065, side: 0.065, rail: 0,    railTop: 1,    counter: 0 } },
    "editorial-clean": { format: "editorial-clean", w: 1080, h: 1350, chrome: "none",      gridCrop: "none", safe: { top: 0.05,  bottom: 0.05,  side: 0.06,  rail: 0,    railTop: 1,    counter: 0 } }
  };
  var DEFAULT_POS = {
    "native-caption": "middle", "whisper-editorial": "lower",
    "inset-editorial": "lower", "seamless-pan": "lower", "spec-card": "lower"
  };

  var state = { tab: "templates", cat: "all", preset: "__native__", format: "tiktok-9x16", grade: "", search: "", xray: false, chrome: false };
  var mount = document.getElementById("gal-grid");
  var modal = document.getElementById("gal-modal");
  var activeSnippet = "";

  function toast(msg) {
    var t = document.getElementById("gal-toast");
    t.textContent = msg;
    t.classList.add("show");
    setTimeout(function () { t.classList.remove("show"); }, 2200);
  }
  function copyText(txt) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(txt).then(function () { toast("Copied JSON snippet"); }, function () { fallbackCopy(txt); });
    } else {
      fallbackCopy(txt);
    }
  }
  function fallbackCopy(txt) {
    var ta = document.createElement("textarea");
    ta.value = txt; ta.style.position = "fixed"; ta.style.left = "-9999px";
    document.body.appendChild(ta); ta.select();
    try { document.execCommand("copy"); toast("Copied JSON snippet"); } catch (e) { toast("Copy failed"); }
    ta.remove();
  }
  function applyAnalysis(s) {
    var copy = Object.assign({}, s);
    copy.pos = copy.pos || DEFAULT_POS[copy.template] || "upper";
    var a = copy.photo && DATA.analysis ? DATA.analysis[copy.photo] : null;
    if (a) {
      var band = (a.bands && (a.bands[copy.pos] || a.bands.upper)) || null;
      if (copy.scrim == null && band) copy.scrim = band.scrim;
      if (copy.shadow == null && band) copy.shadow = band.needsShadow;
      if (!copy.focus && a.focus) copy.focus = a.focus;
      if (copy.template === "duotone-poster" && !copy.duotone) copy.duotone = a.duotone;
    }
    if (state.grade) copy.grade = state.grade;
    return copy;
  }

  function itemsForView() {
    var q = state.search.trim().toLowerCase();
    if (state.tab === "presets") {
      return DATA.presetMeta.filter(function (pm) {
        return !q || (pm.name + " " + pm.vibe + " " + pm.useWhen).toLowerCase().indexOf(q) >= 0;
      }).map(function (pm) {
        var flyer = DATA.catalog.find(function (item) {
          return item.slide.template === "cover-" + pm.name && ["crumb-house", "atarodo"].includes(pm.name);
        });
        if (flyer) return {
          title: pm.name, badge: "Flyer Carousel", desc: flyer.desc,
          slide: applyAnalysis(Object.assign({}, flyer.slide, { preset: pm.name }))
        };
        return {
          title: pm.name,
          badge: "preset",
          desc: pm.vibe || pm.useWhen || "",
          slide: applyAnalysis({
            role: "cover", template: "cover", preset: pm.name, photo: DATA.coverPhoto,
            kicker: pm.name, text: "Style preset // *" + pm.name + "*", sub: "real photography"
          }),
        };
      });
    }
    return DATA.catalog.filter(function (item) {
      if (state.cat !== "all" && item.category !== state.cat) return false;
      var hay = (item.slide.template + " " + item.category + " " + item.desc).toLowerCase();
      return !q || hay.indexOf(q) >= 0;
    }).map(function (item) {
      var usePreset = state.preset === "__native__" ? item.nativePreset : state.preset;
      var s = Object.assign({}, item.slide, { preset: usePreset });
      return {
        title: item.slide.template,
        badge: item.category + " · " + usePreset,
        desc: item.desc,
        slide: applyAnalysis(s),
      };
    });
  }

  function syncFlags() {
    document.querySelectorAll("#gal-grid .slide").forEach(function (sl) {
      sl.dataset.xray = state.xray ? "1" : "0";
      sl.dataset.chrome = state.chrome ? "1" : "0";
    });
  }

  function openModal(item) {
    var fmt = FORMATS[state.format] || FORMATS["tiktok-9x16"];
    var mk = Math.min((window.innerHeight * 0.72) / fmt.h, 0.44);
    document.documentElement.style.setProperty("--mk", mk.toFixed(3));
    document.getElementById("gal-modal-title").textContent = item.title;
    document.getElementById("gal-modal-desc").textContent = item.desc + " (" + item.badge + ")";
    var cleanSnippet = Object.assign({}, item.slide);
    delete cleanSnippet.pos; delete cleanSnippet.scrim; delete cleanSnippet.shadow; delete cleanSnippet.focus; delete cleanSnippet.duotone;
    activeSnippet = JSON.stringify(cleanSnippet, null, 2);
    document.getElementById("gal-modal-json").textContent = activeSnippet;
    var slot = document.getElementById("gal-modal-slot");
    slot.innerHTML = "";
    var singleDeck = {
      title: "preview", photoBase: DATA.photoBase, seed: DATA.title, board: true,
      canvas: { format: fmt.format, w: fmt.w, h: fmt.h, chrome: fmt.chrome, gridCrop: fmt.gridCrop },
      safe: fmt.safe, presets: DATA.presets, grids: DATA.grids,
      theme: (DATA.presets[item.slide.preset] && DATA.presets[item.slide.preset].theme) || {},
      slides: [item.slide],
    };
    window.CAROUSEL.bareMode = true;
    window.CAROUSEL.boot(singleDeck, slot).then(function () {
      var sl = slot.querySelector(".slide");
      if (sl) {
        sl.dataset.xray = state.xray ? "1" : "0";
        sl.dataset.chrome = state.chrome ? "1" : "0";
      }
    });
    modal.classList.add("show");
  }

  var renderSeq = 0;
  function renderGallery() {
    var seq = ++renderSeq;
    var items = itemsForView();
    var fmt = FORMATS[state.format] || FORMATS["tiktok-9x16"];
    document.getElementById("gal-cats").style.display = state.tab === "templates" ? "flex" : "none";
    document.getElementById("gal-preset").disabled = state.tab === "presets";
    document.getElementById("gal-count").textContent =
      items.length + (state.tab === "presets" ? " presets" : " templates") + " · " + fmt.w + "x" + fmt.h;

    if (!items.length) {
      mount.innerHTML = "<p style='color:#928f88;margin-top:40px'>No matching templates.</p>";
      window.GALLERY = { count: 0, tab: state.tab, preset: state.preset, format: state.format };
      return Promise.resolve();
    }

    var singleTheme = state.tab === "templates" && state.preset !== "__native__" && DATA.presets[state.preset]
      ? (DATA.presets[state.preset].theme || {})
      : {};
    var deck = {
      title: DATA.title,
      photoBase: DATA.photoBase,
      seed: DATA.title,
      board: true,
      canvas: { format: fmt.format, w: fmt.w, h: fmt.h, chrome: fmt.chrome, gridCrop: fmt.gridCrop },
      safe: fmt.safe,
      presets: DATA.presets,
      grids: DATA.grids,
      theme: singleTheme,
      slides: items.map(function (it) { return it.slide; }),
    };

    window.CAROUSEL.bareMode = true;
    return window.CAROUSEL.boot(deck, mount).then(function () {
      if (seq !== renderSeq) return;
      var frames = Array.prototype.slice.call(mount.children);
      frames.forEach(function (frame, idx) {
        var item = items[idx];
        var card = document.createElement("div");
        card.className = "gal-card";
        card.dataset.template = item.slide.template;
        card.dataset.preset = item.slide.preset || "";
        frame.addEventListener("click", function () { openModal(item); });

        var meta = document.createElement("div");
        meta.className = "gal-meta";
        meta.innerHTML =
          '<div class="gal-head"><span class="gal-name"></span><span class="gal-badge"></span></div>' +
          '<div class="gal-desc"></div>' +
          '<div class="gal-actions"><button type="button" data-copy="1">Copy JSON</button><button type="button" data-inspect="1">Inspect</button></div>';
        meta.querySelector(".gal-name").textContent = item.title;
        meta.querySelector(".gal-badge").textContent = item.badge;
        meta.querySelector(".gal-desc").textContent = item.desc;
        meta.querySelector('[data-copy="1"]').addEventListener("click", function () {
          var clean = Object.assign({}, item.slide);
          delete clean.pos; delete clean.scrim; delete clean.shadow; delete clean.focus; delete clean.duotone;
          copyText(JSON.stringify(clean, null, 2));
        });
        meta.querySelector('[data-inspect="1"]').addEventListener("click", function () { openModal(item); });

        mount.insertBefore(card, frame);
        card.appendChild(frame);
        card.appendChild(meta);
      });
      syncFlags();
      window.GALLERY = { count: items.length, tab: state.tab, preset: state.preset, format: state.format };
    });
  }

  /* --- wire controls --------------------------------------------------- */
  document.querySelectorAll(".gal-tabs button").forEach(function (b) {
    b.addEventListener("click", function () {
      document.querySelectorAll(".gal-tabs button").forEach(function (x) { x.classList.remove("on"); });
      b.classList.add("on");
      state.tab = b.dataset.tab;
      renderGallery();
    });
  });
  document.querySelectorAll("#gal-cats button").forEach(function (b) {
    b.addEventListener("click", function () {
      document.querySelectorAll("#gal-cats button").forEach(function (x) { x.classList.remove("on"); });
      b.classList.add("on");
      state.cat = b.dataset.cat;
      renderGallery();
    });
  });
  document.getElementById("gal-search").addEventListener("input", function (e) { state.search = e.target.value; renderGallery(); });
  document.getElementById("gal-preset").addEventListener("change", function (e) { state.preset = e.target.value; renderGallery(); });
  document.getElementById("gal-format").addEventListener("change", function (e) { state.format = e.target.value; renderGallery(); });
  document.getElementById("gal-grade").addEventListener("change", function (e) { state.grade = e.target.value; renderGallery(); });
  document.getElementById("gal-xray").addEventListener("click", function (e) {
    state.xray = !state.xray;
    e.currentTarget.classList.toggle("on", state.xray);
    syncFlags();
  });
  document.getElementById("gal-chrome").addEventListener("click", function (e) {
    state.chrome = !state.chrome;
    e.currentTarget.classList.toggle("on", state.chrome);
    syncFlags();
  });
  document.getElementById("gal-scale").addEventListener("input", function (e) {
    document.documentElement.style.setProperty("--k", e.target.value);
  });
  document.getElementById("gal-copy-json").addEventListener("click", function () { copyText(activeSnippet); });
  document.getElementById("gal-close-modal").addEventListener("click", function () { modal.classList.remove("show"); });
  modal.addEventListener("click", function (e) { if (e.target === modal) modal.classList.remove("show"); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") modal.classList.remove("show"); });

  window.GALLERY_SET = function (patch) {
    Object.assign(state, patch || {});
    if (patch && patch.tab) {
      document.querySelectorAll(".gal-tabs button").forEach(function (x) { x.classList.toggle("on", x.dataset.tab === state.tab); });
    }
    if (patch && patch.preset) document.getElementById("gal-preset").value = state.preset;
    if (patch && patch.format) document.getElementById("gal-format").value = state.format;
    return renderGallery();
  };

  renderGallery();
})();
</script>
</body>
</html>
`;

fs.mkdirSync(path.dirname(outPath), { recursive: true });
fs.writeFileSync(outPath, html, "utf8");
console.log(`built  ${outPath}`);
console.log(`       ${CATALOG.length} templates · ${presetMeta.length} presets · ${photos.length} photo(s)`);
