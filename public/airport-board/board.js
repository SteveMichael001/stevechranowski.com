// Draws the board. The worn housing and blank flaps are one plain picture that is
// painted once. On top sit small canvases: one per row of letters, and the clock, strip and lamps,
// each redrawn only when it changes. The radar and blinking lamps are moved by the compositor.
const W = 1920, H = 1080, ROWS = 8;
const CELL_W = 32, CELL_H = 72, PITCH_X = 34, PITCH_Y = 88, LEFT = 92, TOP = 218, GAP = 22;
const CLOCK = [1500, 46, 1844, 142], RADAR = [1372, 92, 64], STRIP = [92, 944, 1300, 1016], LAMP_X = 50;
const STEP = 75; // ms for one flap to fall
const FALLS = 4, MOVING = 48; // most letters a flap passes, and most flaps moving at once
const TURN = 2992; // ms for one radar sweep
const DRUM = " ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789-.:'&";
const PAPER = "#efe3c4", YELLOW = "#f0b43c", AMBER = "#ffab3d", GREEN = "#7dffc4";
const COLUMNS = [["flight", 7, YELLOW], ["from", 13, PAPER], ["to", 13, PAPER], ["plane", 8, PAPER], ["status", 8, YELLOW]];

const INKS = [PAPER, YELLOW];

const stage = document.getElementById("board");
const plate = new Image(), shade = new Image(); // shade: gaps, pins and scuffs that lie over the letters
let scale = 1, unit = 1, atlas = null, cells = [], running = false, frames = 0, trouble = "";
let waiting = [], moving = [], lit = [], message = "", credit = "", blips = [];
let rows = [], clock, strip, creditBox, steady, blinking, spots = [], turning = 0;

function makeCells() {
  let x = LEFT;
  COLUMNS.forEach(([key, size, ink], col) => {
    for (let r = 0; r < ROWS; r++)
      for (let i = 0; i < size; i++)
        cells.push({ row: r, col, key, i, x: x + i * PITCH_X, y: TOP + r * PITCH_Y, ink, wear: (r * 7 + i * 3 + size) % 4, now: " ", want: " ", left: 0, start: 0 });
    x += size * PITCH_X + GAP;
  });
}

function repeatable(seed) { return () => (seed = (seed * 16807) % 2147483647) / 2147483647; }

// A small canvas over part of the picture. It starts on a whole screen pixel so it stays sharp,
// and is drawn on in the same 1920 x 1080 units as everything else.
function surface(x, y, w, h, layer) {
  const c = document.createElement("canvas"), px = Math.floor(x * scale), py = Math.floor(y * scale);
  c.width = Math.ceil((x + w) * scale) - px; c.height = Math.ceil((y + h) * scale) - py;
  c.style.left = px * unit + "px"; c.style.top = py * unit + "px";
  c.style.width = c.width * unit + "px"; c.style.height = c.height * unit + "px";
  if (layer) c.className = "layer";
  const ctx = c.getContext("2d");
  ctx.setTransform(scale, 0, 0, scale, -px, -py);
  stage.appendChild(c);
  return { c, ctx, px, py, x, y, w, h };
}
// Start an endless CSS animation as if it had already run for a while.
function play(c, name, length, how, been) {
  c.style.animation = "none";
  c.offsetWidth; // lets go of the old one
  c.style.animation = name + " " + length + "ms " + how + " -" + Math.round(been % length) + "ms infinite";
}
function wipe(s) { s.ctx.clearRect(s.x - 2, s.y - 2, s.w + 4, s.h + 4); }

// All letters live on one sheet: a column for each character, a line for each colour and wear
// pattern, and a last line of blank flaps cut from the picture. Each is printed once.
function makeAtlas() {
  const c = document.createElement("canvas"), w = Math.round(CELL_W * scale), h = Math.round(CELL_H * scale);
  c.width = w * DRUM.length; c.height = h * (INKS.length * 4 + 1);
  atlas = { c, ctx: c.getContext("2d"), w, h, top: Math.round(h / 2), done: {} };
  const k = plate.naturalWidth / W, y = h * INKS.length * 4;
  cells.forEach((cell) => {
    if (cell.i === 0) atlas.ctx.drawImage(plate, cell.x * k, cell.y * k, CELL_W * k, CELL_H * k, (cell.row * COLUMNS.length + cell.col) * w, y, w, h);
  });
}

function print(col, line) {
  const id = line * 100 + col;
  if (atlas.done[id]) return;
  atlas.done[id] = true;
  const c = atlas.ctx, ch = DRUM[col], ink = INKS[line >> 2], wear = line % 4;
  c.save();
  c.beginPath(); c.rect(col * atlas.w, line * atlas.h, atlas.w, atlas.h); c.clip();
  c.translate(col * atlas.w, line * atlas.h); c.scale(atlas.w / CELL_W, atlas.h / CELL_H);
  c.fillStyle = ink; c.font = "500 57px Flap"; c.textAlign = "center"; c.textBaseline = "alphabetic";
  c.save(); c.translate(CELL_W / 2, 56); c.scale(Math.min(1, (CELL_W - 3) / c.measureText(ch).width), 1); c.fillText(ch, 0, 0); c.restore();
  c.globalCompositeOperation = "source-atop"; // the housing shades the top of each flap
  const dim = c.createLinearGradient(0, 0, 0, CELL_H);
  dim.addColorStop(0, "rgba(20,12,4,0.55)"); dim.addColorStop(0.35, "rgba(20,12,4,0.08)"); dim.addColorStop(1, "rgba(20,12,4,0.22)");
  c.fillStyle = dim; c.fillRect(0, 0, CELL_W, CELL_H);
  c.globalCompositeOperation = "destination-out"; // chips and scratches in the print
  const rnd = repeatable(wear * 977 + ch.charCodeAt(0) * 31 + 7);
  for (let k = 0; k < 16; k++) {
    c.globalAlpha = 0.35 + rnd() * 0.5;
    c.beginPath(); c.ellipse(rnd() * CELL_W, rnd() * CELL_H, 0.4 + rnd() * 1.5, 0.3 + rnd() * 0.9, rnd() * 3, 0, 7); c.fill();
  }
  c.globalAlpha = 0.5; c.lineWidth = 0.7;
  for (let k = 0; k <= wear % 3; k++) { const y = rnd() * CELL_H; c.beginPath(); c.moveTo(0, y); c.lineTo(CELL_W, y + rnd() * 16 - 8); c.stroke(); }
  c.globalAlpha = 1; c.fillRect(0, CELL_H / 2 - 1, CELL_W, 2);
  c.restore();
}

// Print the whole sheet in short bursts, so no letter has to be made while flaps are falling.
function printAll() {
  const sheet = atlas, all = (DRUM.length - 1) * INKS.length * 4;
  let n = 0;
  return new Promise((done) => {
    (function some() {
      const until = performance.now() + 8;
      while (n < all && atlas === sheet && performance.now() < until) { print(1 + (n % (DRUM.length - 1)), Math.floor(n / (DRUM.length - 1))); n++; }
      if (n < all && atlas === sheet) setTimeout(some, 0); else done();
    })();
  });
}

// Letters are copied pixel for pixel, on whole pixels of their row's canvas.
function half(ch, cell, bottom, squash) {
  const { c, w, h, top } = atlas, tall = bottom ? h - top : top, dh = Math.round(tall * squash);
  if (dh < 1) return;
  const { ctx, px, py } = rows[cell.row], from = bottom ? top : 0;
  const x = Math.round(cell.x * scale) - px, y = Math.round(cell.y * scale) - py + (bottom ? top : top - dh);
  if (squash < 1) ctx.drawImage(c, (cell.row * COLUMNS.length + cell.col) * w, h * INKS.length * 4 + from, w, tall, x, y, w, dh);
  if (ch !== " ") {
    const col = DRUM.indexOf(ch), line = INKS.indexOf(cell.ink) * 4 + cell.wear;
    print(col, line);
    ctx.drawImage(c, col * w, line * h + from, w, tall, x, y, w, dh);
  }
  if (squash < 1) { ctx.fillStyle = "rgba(0,0,0," + (0.5 * (1 - squash)).toFixed(2) + ")"; ctx.fillRect(x, y, w, dh); }
}

function drawCell(cell, next, p) {
  const { ctx, px, py } = rows[cell.row];
  ctx.clearRect(Math.round(cell.x * scale) - px, Math.round(cell.y * scale) - py, atlas.w, atlas.h);
  if (next === undefined) {
    half(cell.now, cell, false, 1); half(cell.now, cell, true, 1);
    if (cell.now !== " ") ctx.drawImage(shade, cell.x - LEFT, cell.y - TOP, CELL_W, CELL_H, Math.round(cell.x * scale) - px, Math.round(cell.y * scale) - py, atlas.w, atlas.h);
    return;
  }
  half(next, cell, false, 1); half(cell.now, cell, true, 1);
  if (p < 0.5) half(cell.now, cell, false, 1 - p * 2); else half(next, cell, true, p * 2 - 1);
}

// The letters a flap passes on its way: at most FALLS, ending on the right one.
function nextLetter(cell) {
  if (cell.left <= 1) return cell.want;
  const n = DRUM.length, at = Math.max(0, DRUM.indexOf(cell.want));
  return DRUM[(at - cell.left + 1 + n * 2) % n];
}

function set(cell, ch, delay, now) {
  if (DRUM.indexOf(ch) < 0) ch = " ";
  if (cell.want === ch) return;
  cell.want = ch;
  const n = DRUM.length;
  if (cell.left === 0) { cell.start = now + delay; waiting.push(cell); }
  cell.left = Math.max(1, Math.min(FALLS, (DRUM.indexOf(ch) - DRUM.indexOf(cell.now) + n) % n));
}

function flip() {
  waiting.sort((a, b) => a.start - b.start);
  if (!running && waiting.length) { running = true; soon(); }
}

// 30 redraws a second is plenty for flaps.
function soon() { setTimeout(() => requestAnimationFrame(frame), 20); }

function frame(now) {
  frames++;
  while (waiting.length && moving.length < MOVING && waiting[0].start <= now) {
    const cell = waiting.shift();
    cell.start = Math.max(cell.start, now - 33); // it may have waited for its turn
    moving.push(cell);
  }
  moving = moving.filter((cell) => {
    let p = (now - cell.start) / STEP;
    while (p >= 1 && cell.left) { cell.now = nextLetter(cell); cell.left--; cell.start += STEP; p -= 1; }
    if (cell.left) drawCell(cell, nextLetter(cell), p); else drawCell(cell);
    return cell.left > 0;
  });
  running = moving.length + waiting.length > 0;
  if (running) soon();
}

function glowing(ctx, words, x, y, font, ink, blur, align) {
  ctx.font = font; ctx.textAlign = align || "left"; ctx.textBaseline = "alphabetic";
  ctx.shadowColor = ink; ctx.shadowBlur = blur * scale; ctx.fillStyle = ink;
  ctx.fillText(words, x, y);
  ctx.shadowBlur = 0;
}

function drawClock() {
  const t = new Date(), x = CLOCK[2] - 74, ctx = clock.ctx;
  const time = String(t.getHours() % 12 || 12).padStart(2, "!") + ":" + String(t.getMinutes()).padStart(2, "0"); // "!" is a blank digit
  wipe(clock);
  ctx.globalAlpha = 0.07; glowing(ctx, "88:88", x, 126, "64px Clock", AMBER, 0, "right"); ctx.globalAlpha = 1;
  glowing(ctx, time, x, 126, "64px Clock", AMBER, 14, "right");
  glowing(ctx, t.getHours() < 12 ? "AM" : "PM", CLOCK[2] - 18, 126, "900 34px Dots", AMBER, 8, "right");
}

function drawStrip() {
  wipe(strip);
  glowing(strip.ctx, message, STRIP[0] + 26, 994, "900 40px Dots", GREEN, 9);
}

function drawCredit() { creditBox.textContent = credit; }

function backdrop(ctx, x, y, w, h) {
  const k = plate.naturalWidth / W;
  ctx.drawImage(plate, x * k, y * k, w * k, h * k, x, y, w, h);
}

// Steady lamps share one canvas and blinking lamps another, whose opacity the compositor flips.
function drawLamps() {
  wipe(steady); wipe(blinking);
  for (let r = 0; r < ROWS; r++) {
    if (!lit[r]) continue;
    const cy = TOP + r * PITCH_Y + CELL_H / 2, ctx = (lit[r] === 2 ? blinking : steady).ctx;
    backdrop(ctx, LAMP_X - 34, cy - 34, 68, 68);
    const g = ctx.createRadialGradient(LAMP_X, cy, 1, LAMP_X, cy, 32);
    g.addColorStop(0, "rgba(255,226,150,0.95)"); g.addColorStop(0.3, "rgba(255,150,40,0.8)"); g.addColorStop(0.45, "rgba(255,120,20,0.25)"); g.addColorStop(1, "rgba(255,110,10,0)");
    ctx.globalCompositeOperation = "lighter"; ctx.fillStyle = g; ctx.fillRect(LAMP_X - 34, cy - 34, 68, 68);
    ctx.globalCompositeOperation = "source-over";
  }
  steady.c.style.display = lit.indexOf(1) < 0 ? "none" : "";
  blinking.c.style.display = lit.indexOf(2) < 0 ? "none" : "";
  play(blinking.c, "blink", 1400, "step-end", Date.now());
}

// A small radar with the real planes on it: north is up, San Diego in the middle.
// The rings never change. The sweep is one picture that the compositor turns.
function radarPart(layer) {
  const [x, y, r] = RADAR, s = surface(x - r, y - r, r * 2, r * 2, layer);
  s.ctx.beginPath(); s.ctx.arc(x, y, r - 1, 0, 7); s.ctx.clip();
  return s;
}
function makeRadar() {
  const [x, y, r] = RADAR;
  let ctx = radarPart(false).ctx;
  backdrop(ctx, x - r, y - r, r * 2, r * 2);
  ctx.globalCompositeOperation = "lighter"; ctx.strokeStyle = "rgba(80,255,170,0.22)"; ctx.lineWidth = 1;
  [0.33, 0.66, 0.97].forEach((k) => { ctx.beginPath(); ctx.arc(x, y, r * k, 0, 7); ctx.stroke(); });
  ctx.beginPath(); ctx.moveTo(x - r, y); ctx.lineTo(x + r, y); ctx.moveTo(x, y - r); ctx.lineTo(x, y + r); ctx.stroke();
  const hand = radarPart(true);
  ctx = hand.ctx; ctx.globalCompositeOperation = "lighter";
  for (let k = 0; k < 9; k++) {
    ctx.fillStyle = "rgba(60,255,160," + (0.2 * (1 - k / 9)).toFixed(3) + ")";
    ctx.beginPath(); ctx.moveTo(x, y); ctx.arc(x, y, r, -(k + 1) * 0.09, -k * 0.09 + 0.01); ctx.fill();
  }
  hand.c.style.transformOrigin = (x * scale - hand.px) * unit + "px " + (y * scale - hand.py) * unit + "px";
  play(hand.c, "turn", TURN, "linear", 0);
  turning = performance.now();
  // Planes in the same sixth of the circle fade together, so there are never more than six layers.
  spots = [0, 1, 2, 3, 4, 5].map(() => radarPart(false));
}

function drawBlips() {
  const [x, y, r] = RADAR;
  spots.forEach((s, n) => {
    const mine = blips.map(([bx, by]) => [bx, by, (Math.atan2(by, bx) + 6.2832) % 6.2832]).filter((b) => Math.floor(b[2] / 1.0473) === n);
    s.c.style.display = mine.length ? "" : "none";
    if (!mine.length) return;
    wipe(s); s.ctx.fillStyle = "rgb(190,255,215)";
    mine.forEach(([bx, by]) => { s.ctx.beginPath(); s.ctx.arc(x + bx * r, y + by * r, 2.6, 0, 7); s.ctx.fill(); });
    // Brightest as the sweep passes the middle of the group.
    const angle = mine.reduce((sum, b) => sum + b[2], 0) / mine.length;
    play(s.c, "fade", TURN, "linear", performance.now() - turning + (1 - angle / 6.2832) * TURN);
  });
}

// Rest while the board is scrolled out of view, also when it runs in a frame inside a post.
let away = 0;
new IntersectionObserver(([{ isIntersecting }]) => {
  if (isIntersecting === !away) return;
  document.documentElement.classList.toggle("away", !isIntersecting);
  if (!isIntersecting) { away = performance.now(); return; }
  turning += performance.now() - away; // the radar stood still meanwhile
  away = 0;
  if (spots.length) drawBlips();
}).observe(stage);

const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
let shape = "";
function resize() {
  const ratio = window.devicePixelRatio || 1, fit = stage.parentNode.clientWidth / W, now = fit + "@" + ratio;
  if (now === shape) return;
  shape = now;
  scale = Math.min(1, fit * ratio); // the picture is 1920 wide, so more would only cost memory
  unit = fit / scale; // page pixels for each canvas pixel
  while (stage.firstChild) { stage.firstChild.width = 0; stage.removeChild(stage.firstChild); } // give the memory back now
  if (atlas) atlas.c.width = 0;
  const picture = plate.cloneNode(); picture.alt = "";
  picture.style.width = W * fit + "px"; picture.style.height = H * fit + "px";
  stage.appendChild(picture);
  creditBox = document.createElement("div"); creditBox.id = "credit";
  creditBox.style.cssText = "left:" + 1330 * fit + "px;top:" + 944 * fit + "px;font-size:" + 23 * fit + "px;line-height:" + 30 * fit + "px";
  stage.appendChild(creditBox);
  clock = surface(CLOCK[0] + 6, CLOCK[1] + 6, CLOCK[2] - CLOCK[0] - 12, CLOCK[3] - CLOCK[1] - 12);
  strip = surface(STRIP[0] + 6, STRIP[1] + 6, STRIP[2] - STRIP[0] - 12, STRIP[3] - STRIP[1] - 12);
  const last = cells[cells.length - 1], lamps = [LAMP_X - 34, TOP + CELL_H / 2 - 34, 68, (ROWS - 1) * PITCH_Y + 68];
  rows = [];
  for (let r = 0; r < ROWS; r++) {
    rows.push(surface(LEFT, TOP + r * PITCH_Y, last.x + CELL_W - LEFT, CELL_H, true));
    rows[r].ctx.setTransform(1, 0, 0, 1, 0, 0); // letters are placed in whole canvas pixels
  }
  steady = surface(lamps[0], lamps[1], lamps[2], lamps[3]);
  blinking = surface(lamps[0], lamps[1], lamps[2], lamps[3]);
  makeRadar(); makeAtlas();
  cells.forEach((c) => { if (c.now !== " ") drawCell(c); });
  drawLamps(); drawClock(); drawStrip(); drawCredit(); drawBlips();
  return printAll();
}

function describe(p, fromHome) {
  if (!p) return "NO FLIGHTS IN THE AIR NEARBY";
  return "NEAREST " + p.flight + "  " + Math.max(1, Math.round(p.miles)) + " MI" + (fromHome ? "" : " FROM DOWNTOWN") + "  " + p.alt.toLocaleString("en-US") + " FT";
}

function say(words) { if (words !== message) { message = words; drawStrip(); } }

function show() {
  const data = view(), now = performance.now();
  cells.forEach((c) => {
    const row = data.rows[c.row], ch = (row ? row[c.key] : "")[c.i] || " ";
    if (calm.matches) { if (c.now !== ch) { c.now = c.want = ch; drawCell(c); } }
    else set(c, ch, c.row * 110 + (c.x / W) * 350, now);
  });
  flip();
  const were = lit.join();
  lit = data.rows.map((row) => (!row ? 0 : row.status === "LANDING" || row.status === "TAKEOFF" ? 2 : 1));
  if (lit.join() !== were) drawLamps();
  blips = data.blips; drawBlips();
  say(describe(data.closest, false));
}

const full = document.getElementById("full");
if (!document.fullscreenEnabled) full.hidden = true;
full.addEventListener("click", () => {
  const done = document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen();
  done.catch(() => { full.hidden = true; });
});
document.addEventListener("fullscreenchange", () => { full.textContent = document.fullscreenElement ? "Leave full screen" : "Full screen"; });
window.addEventListener("resize", resize);

makeCells();
credit = "Demo board\nMade-up flights";
plate.src = "board.jpg"; shade.src = "shade.png";
Promise.all([plate.decode(), shade.decode(), document.fonts.load("500 58px Flap"), document.fonts.load("64px Clock"), document.fonts.load("900 40px Dots")]).then(resize).then(() => {
  show();
  document.getElementById("again").addEventListener("click", () => { newSky(); show(); });
  setInterval(() => { if (!document.hidden && !away && !calm.matches) { moveFlights(); show(); } }, 5000);
  let minute = new Date().getMinutes();
  setInterval(() => { const m = new Date().getMinutes(); if (m !== minute) { minute = m; drawClock(); } }, 1000);
}).catch(() => { document.getElementById("note").textContent = "The board couldn't load. Reload the page to try again."; });
