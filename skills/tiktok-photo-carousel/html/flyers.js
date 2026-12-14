/* Flyer Carousel. All SVG geometry is local. User copy stays in the studio's
   normal type layer so editing, auto-fit, safe zones and audits still work. */
(function () {
  const ink = "#21150f";
  const cream = "#ffebbd";
  const red = "#ee4225";
  const gold = "#ffbc23";

  function path(d, fill = "none", width = 6) {
    return `<path d="${d}" fill="${fill}" stroke-width="${width}"/>`;
  }
  function oval(cx, cy, rx, ry, fill, stroke = "none") {
    return `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${fill}" stroke="${stroke}"/>`;
  }
  function group(transform, drawing) {
    return `<g transform="${transform}">${drawing}</g>`;
  }
  function face(sad) {
    return oval(-39, 0, 11, 14, ink) + oval(39, 0, 11, 14, ink) +
      oval(-36, -5, 3, 4, "white") + oval(42, -5, 3, 4, "white") +
      oval(-63, 26, 15, 10, "#fa998b") + oval(63, 26, 15, 10, "#fa998b") +
      path(sad ? "M-21 39Q0 18 21 39" : "M-24 24Q0 53 24 24", "none", 8);
  }
  function clock() {
    return oval(0, 0, 72, 72, "white", ink) +
      path("M0-59v10M59 0H49M0 59V49M-59 0h10M0-38V0L33 19", "none", 8) +
      oval(0, 0, 8, 8, "#b45620");
  }
  function bus(bread) {
    const body = bread ? "#b95f20" : gold;
    let drawing = path("M30 275V156Q30 41 196 41L585 35Q733 35 748 182V275Z", body) +
      path("M498 89H597V274H498Z", "#4a2614") +
      path("M620 89H683Q717 124 720 173H620Z", "#c9eaff") +
      path("M32 211H745M32 242H745", "none", 13);
    for (let x of [82, 219, 356]) {
      drawing += path(`M${x} 93h112v80H${x}Z`, bread ? cream : "#87b8ce");
      if (bread) drawing += oval(x+34, 127, 10, 7, "#e6c890") + oval(x+79, 150, 7, 5, "#e6c890");
    }
    for (let x of [177, 627]) {
      drawing += oval(x, 278, 49, 49, ink) + oval(x, 278, 20, 20, "#ccc3b7");
    }
    if (bread) drawing += '<g stroke="#ffe2a2">' + path("M191 66l67-9M324 61l67-7M460 59l68-5", "none", 11) + '</g>';
    return drawing + oval(725, 226, 13, 13, "#fff7c3", ink);
  }
  function loaf() {
    return path("M-188 38Q-194-85 0-110Q182-91 188 38C188 116-188 116-188 38Z", "#b96322") +
      path("M-182 35Q-4 95 183 35Q178 90 0 89Q-174 88-182 35Z", "#864015", 0) +
      '<g stroke="#ffe7ac">' + path("M-104-25Q-32-86 96-38M-66 9Q0-28 77 4", "none", 13) + '</g>';
  }
  function starter(sad) {
    let jar = path("M-51 156v49M51 156v49M-123 50Q-180 57-183-8M123 44Q180 45 178-31", "none", 13);
    for (const side of [-1, 1]) {
      jar += oval(side*53, 205, 28, 11, ink) + oval(side*181, side < 0 ? -9 : -32, 15, 15, cream, ink);
    }
    jar += path("M-124-106Q-124-150-86-155H86Q124-150 124-106V126Q124 173 75 173H-75Q-124 173-124 126Z", "#d9f3f3");
    jar += path("M-120-39Q-95-61-69-40Q-40-63-12-40Q19-60 46-40Q76-61 120-40V126Q120 169 75 169H-75Q-120 169-120 126Z", cream, 0);
    jar += path("M-99-155V-182H99V-155Z", ink) +
      path("M-128-177Q-150-235-92-249Q-61-294 2-273Q57-302 102-251Q145-283 161-237L123-222Q145-207 126-177Z", sad ? gold : "#ec4478") +
      path("M-83-195Q-37-245 16-222M-9-190Q39-225 99-200M102-251L123-222");
    for (const [x,y,r] of [[-91,112,9],[78,125,6],[89,-4,9],[-67,-15,5],[6,139,5]]) {
      jar += oval(x,y,r,r,"#e6be78");
    }
    return jar + group("translate(0 29)", face(sad));
  }
  function pepper() {
    const limbs = path("M-118 21Q-194 67-227 9M119 17Q191-12 191-123M-58 119L-107 179L-89 194M62 116L104 154L148 145", "none", 37);
    return limbs + '<g stroke="#bd271a">' + path("M-118 21Q-194 67-227 9M119 17Q191-12 191-123M-58 119L-107 179L-89 194M62 116L104 154L148 145", "none", 27) + '</g>' +
      oval(-229, 5, 27, 25, red, ink) + oval(191, -123, 27, 24, red, ink) +
      path("M-9-130Q-42-225-110-199Q-55-251-6-188L16-137Z", "#679941") +
      path("M-145-10C-176-132-91-178-13-149C73-186 168-112 139-9Q126 87 38 146Q-35 173-105 80Z", red) +
      path("M-139-14Q-92 96 92 75Q11 182-50 131Z", "#bd271a", 0) +
      path("M-144-26Q-139-172-15-142Q121-174 144-27L76 6L0-13L-77 8Z", "#281d26") +
      '<g stroke="#ffc94b">' + path("M-119-93Q-40-75-14-48Q-70 8-119-93ZM119-93Q40-75 14-48Q70 8 119-93Z", "#dd3823", 9) + '</g>' +
      oval(-62,-52,14,10,ink) + oval(62,-52,14,10,ink) +
      oval(0,20,31,24,ink) + oval(0,29,21,10,"#ff9188") +
      path("M-105 57Q0 81 110 53L92 92Q0 118-86 96Z", ink) +
      oval(0,83,44,30,gold,ink) + path("M0 62L7 76L25 77L11 89L16 102L0 94L-15 102L-10 87L-24 77L-7 76Z", "#fff0ad", 2);
  }
  function bottle() {
    return path("M-40-130H40V-58Q83-35 83 35V145Q83 172 57 172H-57Q-83 172-83 145V35Q-83-35-40-58Z", "#b82818") +
      path("M-45-167H45V-124H-45Z", gold) + path("M-82 6H82V118H-82Z", cream) +
      group("translate(0 42) scale(.77)", face(false)) +
      '<g stroke="#ff9064">' + path("M-55-17L-52-26M-57 137V147", "none", 12) + '</g>';
  }

  const scenes = {
    bus: () => group("translate(36 135)", bus(true)) +
      group("translate(685 83)", clock()) +
      '<g stroke="#fff7db">' + path("M233 138q-19-27 2-54M333 133q-19-27 2-54M433 131q-19-27 2-54", "none", 9) + '</g>',
    starter: () => group("translate(410 293)", starter(false)),
    crumbs: () => group("translate(523 288)", starter(true)) +
      path("M59 400H313V436H59Z", "#bc7b3b") + oval(111,388,7,7,ink) + oval(149,391,5,5,cream) + oval(239,393,7,7,ink),
    flour: () => path("M157 451Q112 315 188 147L155 65H407L377 148Q453 259 407 451Z", "#fff8df") +
      path("M183 141H385M278 391V200M278 337Q218 312 217 271M278 298Q330 270 332 225M278 255Q233 222 238 197", "none", 11) +
      path("M481 230H701L673 448H504Z", "#b6ebf6") + path("M491 295H691L673 448H504Z", "#67bbdb") +
      group("translate(588 338) scale(.75)", face(false)),
    cold: () => path("M227 31H550V493H227Z", "#d2e7f8") +
      path("M550 31L654 76V443L550 493Z", "#f3f8ff") +
      path("M230 189H548M230 389H548M616 190V306", "none", 12) +
      group("translate(386 309) scale(.75)", loaf()) + group("translate(383 110) scale(.8)", clock()),
    loaf: () => group("translate(410 268) scale(1.85)", loaf()),
    compare: () => path("M57 392V204C57 80 342 80 342 204V392Z", cream) +
      path("M134 147V389M201 137V389M268 147V389") + group("translate(602 277) scale(.94)", loaf()),
    wrestler: () => group("translate(334 311) rotate(-10) scale(.89)", pepper()) +
      group("translate(464 4) rotate(24) scale(.46)", bus(false)),
    heat: () => group("translate(390 278) scale(1.24)", bottle()) +
      '<g stroke="#f9f2d4">' + path("M172 227C81 169 254 137 157 66M609 202C511 115 707 135 618 47", "none", 27) + '</g>' +
      path("M103 428Q66 375 127 316Q130 359 149 364L176 304Q253 402 170 433Z", "#fa6624") +
      path("M125 424Q109 390 152 363Q193 399 158 425Z", gold),
    hose: () => group("translate(568 308) scale(.97)", bottle()) +
      path("M12 454Q215 483 193 319Q169 189 300 198L322 243Q226 232 247 324Q278 526 8 494Z", gold) +
      path("M270 184L345 158L375 233L302 253Z", "#8e9da5") +
      '<g stroke="#bfeeff">' + path("M374 176Q452 111 543 132M385 199Q448 164 511 163M369 148Q430 70 530 79", "none", 12) + '</g>',
    tea: () => group("translate(264 245) scale(.86)", pepper()) +
      path("M593 273C763 187 766 416 591 397", "none", 27) +
      path("M384 251H657Q651 458 525 458Q392 458 384 251Z", "#fff5eb") +
      oval(520,251,136,29,"#be251b",ink) + group("translate(520 329)", face(false)) +
      '<g stroke="#fff5eb">' + path("M468 181Q441 152 473 122T469 57M553 185Q527 149 551 122T553 65", "none", 13) + '</g>',
    bottle: () => group("translate(410 260) scale(1.39)", bottle())
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = Object.keys(scenes);
    return;
  }

  window.FlyerArt = function (slide, s, deck, src) {
    const sauce = s.template.endsWith("atarodo");
    const scene = s.scene || (sauce ? "wrestler" : "bus");
    slide.dataset.flyer = sauce ? "sauce" : "bakery";
    const art = slide.querySelector(".layer-art");
    if (!s.photo && s.variant !== "close") {
      const draw = Object.prototype.hasOwnProperty.call(scenes, scene) ? scenes[scene] : scenes[sauce ? "wrestler" : "bus"];
      const portrait = scene === "starter" || scene === "cold" || scene === "bottle";
      const viewBox = portrait ? "175 0 480 530" : "0 0 820 530";
      art.innerHTML = `<svg aria-hidden="true" viewBox="${viewBox}" stroke="#21150f" stroke-width="6" stroke-linejoin="round" stroke-linecap="round">` +
        oval(410, 486, portrait ? 201 : 339, 19, "#180e0829") + draw() + '</svg>';
    }
    const footer = document.createElement("div");
    footer.className = "flyer-footer";
    const index = Number(slide.dataset.index);
    const total = deck.slides.length;
    const final = index === total - 1;
    const logo = s.logo || deck.logo;
    if (logo) {
      const img = document.createElement("img");
      img.className = "flyer-logo";
      img.alt = "";
      img.src = src(deck, logo);
      footer.appendChild(img);
    }
    const website = s.website || deck.website;
    const labels = [s.handle || deck.handle, website, final ? "" : "Swipe →"];
    labels.forEach(function (label, position) {
      const span = document.createElement("span");
      span.className = "edge-label";
      if (position === 1) span.classList.add("flyer-website");
      span.textContent = label || "";
      footer.appendChild(span);
    });
    art.appendChild(footer);
  };
})();
