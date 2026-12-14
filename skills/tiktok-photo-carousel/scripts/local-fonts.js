const fs = require("fs");
const path = require("path");

const faces = [
  ["Inter", "Inter.ttf", "100 900"],
  ["Anton", "Anton-Regular.ttf", "400"],
  ["Fredoka", "Fredoka.ttf", "300 700"],
  ["Space Mono", "SpaceMono-Bold.ttf", "700"],
  ["DotGothic16", "DotGothic16-Regular.ttf", "400"],
  ["Lora", "Lora.ttf", "400 700"],
  ["Caveat", "Caveat.ttf", "400 700"],
];

// Embed only the bundled faces the deck uses, so file:// previews and
// headless exports use the same typography without a network request.
module.exports = function localFontCss(themes) {
  const config = JSON.stringify(themes);
  return faces.filter(([name]) => config.includes("Carousel " + name))
    .map(([name, file, weight]) => {
      const data = fs.readFileSync(path.join(__dirname, "..", "fonts", file)).toString("base64");
      return `@font-face{font-family:"Carousel ${name}";src:url(data:font/ttf;base64,${data}) format("truetype");font-weight:${weight};font-display:swap}`;
    }).join("\n");
};
