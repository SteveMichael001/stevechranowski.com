import rvo from "@/assets/pictures/rvo.webp";
import nevermiss from "@/assets/pictures/nevermiss.webp";
import shindig001 from "@/assets/pictures/shindig-001.webp";
import shindig003 from "@/assets/pictures/shindig-003.webp";
import shindigSunset from "@/assets/pictures/shindig-sunset.webp";
import garden from "@/assets/pictures/photos/garden.webp";
import evening from "@/assets/pictures/photos/evening.webp";
import flags from "@/assets/pictures/photos/flags.webp";
import horses from "@/assets/pictures/photos/horses.webp";
import bouquet from "@/assets/pictures/photos/bouquet.webp";
import peace from "@/assets/pictures/photos/peace.webp";

export const PAPER = "#f3eee3";
export const INK = "#14120f";

const TAN = "#dccfb4";

const FONT = '"Geist Variable", system-ui, sans-serif';
const type = (size: number, weight = 650) => `${weight} ${size}px ${FONT}`;

/** A font that fails to load isn't worth losing the wall over. */
export const loadType = () => document.fonts.load(type(100), "Doing things.").catch(() => []);

const loadImage = (src: string) =>
  new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error(`Couldn't load ${src}`));
    image.src = src;
  });

const makeCanvas = (width: number, height: number) => {
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(width);
  canvas.height = Math.round(height);
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  return { canvas, ctx };
};

/** Small gaps in the ink, so the print doesn't look like a screen. */
const wearInk = (ctx: CanvasRenderingContext2D, amount: number, color = PAPER) => {
  const { width, height } = ctx.canvas;
  ctx.fillStyle = color;
  for (let i = 0; i < amount; i++) {
    ctx.globalAlpha = Math.random() * 0.7;
    const r = (0.4 + Math.random() ** 8 * 2.4) * (width / 1500);
    ctx.beginPath();
    ctx.ellipse(Math.random() * width, Math.random() * height, r, r * (0.5 + Math.random()), Math.random() * 3, 0, 7);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
};

const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

/** Turns blue sky dark, so white lettering on it stays readable. */
const RED_FILTER = [1.9, -0.3, -0.75];

/** Reprints a picture like a newspaper: one ink on one paper, with halftone dots for the greys. */
const newsprint = (ctx: CanvasRenderingContext2D, paper: string, ink: string, look = [0.3, 0.59, 0.11], photo = false) => {
  const { width, height } = ctx.canvas;
  const pixels = ctx.getImageData(0, 0, width, height);
  const { data } = pixels;
  // A photo's own darkest and lightest parts become solid ink and bare paper.
  const greys: number[] = [];
  for (let i = 0; photo && i < data.length; i += 4 * 97) greys.push((data[i] + data[i + 1] + data[i + 2]) / 765);
  greys.sort((a, b) => a - b);
  const low = greys[Math.floor(greys.length * 0.04)];
  const high = greys[Math.floor(greys.length * 0.9)];
  const [light, dark] = [rgb(paper), rgb(ink)];
  const cell = (Math.PI * 2) / (photo ? 6.5 : 8);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      const grey = (data[i] * look[0] + data[i + 1] * look[1] + data[i + 2] * look[2]) / 255;
      const tone = Math.min(1, Math.max(0, photo ? (grey - low) / (high - low) : (grey - 0.12) / 0.76));
      // Dots sit on a 45 degree grid. Pure black and pure white stay solid, so type stays sharp.
      const dot = (Math.cos((x + y) * 0.707 * cell) * Math.cos((x - y) * 0.707 * cell) + 1) / 2;
      // Photos keep more of their greys, so faces stay true to the picture.
      const mix = Math.min(1, Math.max(0, photo ? tone ** 0.72 + (0.5 - dot) * 1.35 * Math.sqrt(tone * (1 - tone)) : (tone - dot) * 3.2 + tone));
      for (let c = 0; c < 3; c++) data[i + c] = dark[c] + (light[c] - dark[c]) * mix;
    }
  }
  ctx.putImageData(pixels, 0, 0);
};

/** Sets every line as wide as the space allows, the way old show posters do. */
const setLines = (
  ctx: CanvasRenderingContext2D,
  lines: string[],
  box: { x: number; y: number; w: number; h: number },
) => {
  ctx.textBaseline = "alphabetic";
  const set = lines.map((text) => {
    ctx.font = type(100);
    ctx.letterSpacing = "-5px";
    const m = ctx.measureText(text);
    const scale = box.w / (m.actualBoundingBoxLeft + m.actualBoundingBoxRight);
    return { text, scale, left: m.actualBoundingBoxLeft, up: m.actualBoundingBoxAscent, down: m.actualBoundingBoxDescent };
  });
  const natural = set.reduce((sum, l) => sum + (l.up + l.down) * l.scale, 0);
  const minGap = box.h * 0.02;
  const fit = Math.min(1, (box.h - minGap * (set.length - 1)) / natural);
  const gap = Math.min(box.h * 0.09, set.length > 1 ? (box.h - natural * fit) / (set.length - 1) : 0);
  let y = box.y + (box.h - natural * fit - gap * (set.length - 1)) / 2;
  for (const line of set) {
    const size = 100 * line.scale * fit;
    ctx.font = type(size);
    ctx.letterSpacing = `${-size * 0.05}px`;
    y += (line.up * size) / 100;
    ctx.fillText(line.text, box.x + (line.left * size) / 100, y);
    y += (line.down * size) / 100 + gap;
  }
  ctx.letterSpacing = "0px";
};

export const drawBillboard = (headline: string, w: number, h: number, scale: number, narrow: boolean) => {
  const { canvas, ctx } = makeCanvas(w * scale, h * scale);
  const words = headline.split(" ");
  // "Doing things. Shamelessly sharing them."
  const lines = narrow ? words : [words.slice(0, 2).join(" "), words[2], words.slice(3).join(" ")];
  const pad = (narrow ? 0.045 : 0.026) * canvas.width;
  ctx.fillStyle = INK;
  setLines(ctx, lines, { x: pad, y: pad, w: canvas.width - pad * 2, h: canvas.height - pad * 2 });
  wearInk(ctx, 2200);
  return canvas;
};

export interface Poster {
  title: string;
  href: string;
  canvas: HTMLCanvasElement;
  name: string;
  /** Scraps of the headline never cover a photo. */
  photo?: boolean;
  turn: number;
}

const picturePoster = (image: HTMLImageElement, paper: string, look?: number[], photo = false) => {
  const width = photo ? 1200 : 900;
  const height = (width * image.height) / image.width;
  const { canvas, ctx } = makeCanvas(width, height);
  const edge = 16;
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(image, edge, edge, width - edge * 2, height - edge * 2);
  newsprint(ctx, paper, INK, look, photo);
  return canvas;
};

const productPoster = (image: HTMLImageElement, title: string) => {
  const { canvas, ctx } = makeCanvas(1100, 900);
  const h = ((1100 - 70) * image.height) / image.width;
  ctx.drawImage(image, 35, 35, 1100 - 70, h);
  newsprint(ctx, PAPER, INK);
  ctx.fillStyle = INK;
  ctx.textBaseline = "alphabetic";
  ctx.font = type(250);
  ctx.letterSpacing = "-14px";
  ctx.fillText(title, 28, 855);
  return canvas;
};

const wordPoster = (lines: string[], paper: string, ink: string, foot: string) => {
  const { canvas, ctx } = makeCanvas(750, 1000);
  ctx.fillStyle = paper;
  ctx.fillRect(16, 16, 718, 968);
  ctx.fillStyle = ink;
  setLines(ctx, lines, { x: 45, y: 45, w: 660, h: foot ? 780 : 910 });
  if (foot) {
    ctx.font = type(38, 500);
    ctx.fillText(foot, 45, 950);
  }
  wearInk(ctx, 1200, paper);
  return canvas;
};

const essayPoster = (image: HTMLImageElement) => {
  const { canvas, ctx } = makeCanvas(750, 1000);
  const side = Math.min(image.width, (image.height * 750) / 560);
  ctx.drawImage(image, (image.width - side) / 2, 0, side, (side * 560) / 750, 0, 0, 750, 560);
  newsprint(ctx, PAPER, INK);
  ctx.fillStyle = INK;
  setLines(ctx, ["The life I'd", "like to lead"], { x: 40, y: 600, w: 670, h: 360 });
  wearInk(ctx, 900);
  return canvas;
};

/** What is under the headline: real work, each poster linking to it. */
export const drawPosters = async (): Promise<Poster[]> => {
  const [rvoPic, nevermissPic, one, three, sunset, essay] = await Promise.all(
    [rvo, nevermiss, shindig001, shindig003, shindigSunset, `${import.meta.env.BASE_URL}images/the-life-id-like-to-lead-banner.webp`].map(loadImage),
  );
  const photos = await Promise.all([garden, evening, flags, horses, bouquet, peace].map(loadImage));
  const photo = (name: string, i: number, paper: string, turn: number): Poster => ({
    title: "About", href: "/#about", name, canvas: picturePoster(photos[i], paper, undefined, true), turn, photo: true,
  });
  const shindig = "https://www.instagram.com/shindigusa/";
  return [
    { title: "Shindig", href: shindig, name: "sunset", canvas: picturePoster(sunset, TAN, RED_FILTER), turn: 0.02 },
    { title: "Skeptical optimist", href: "/#about", name: "optimist", canvas: wordPoster(["Skeptical", "optimist."], INK, PAPER, "San Diego"), turn: -0.025 },
    { title: "The Great Rate Hike", href: "/blog/carrier-pricing-reality-check", name: "hike", canvas: wordPoster(["The", "great", "rate", "hike"], PAPER, INK, "FedEx and UPS, 2022 to 2025"), turn: -0.022 },
    { title: "RVO", href: "/#projects", name: "rvo", canvas: productPoster(rvoPic, "RVO"), turn: 0.014 },
    { title: "The Life I'd Like to Lead", href: "/blog/the-life-id-like-to-lead", name: "essay", canvas: essayPoster(essay), turn: -0.012 },
    { title: "Shindig", href: shindig, name: "one", canvas: picturePoster(one, PAPER), turn: 0.026 },
    { title: "NeverMiss", href: "https://nevermiss-delta.vercel.app", name: "nevermiss", canvas: picturePoster(nevermissPic, PAPER), turn: -0.016 },
    { title: "Shindig", href: shindig, name: "three", canvas: picturePoster(three, TAN), turn: 0.018 },
    photo("garden", 0, PAPER, 0.014),
    photo("evening", 1, TAN, -0.013),
    photo("flags", 2, PAPER, -0.03),
    photo("horses", 3, TAN, 0.012),
    photo("bouquet", 4, PAPER, -0.014),
    photo("peace", 5, PAPER, 0.018),
  ];
};

/** Columns of posters, top to bottom. Two names together share a row. */
type Columns = (string | [string, string])[][];
const WIDE: Columns = [
  ["one", "garden"],
  ["hike", "peace"],
  ["rvo", "evening", ["flags", "sunset"]],
  ["nevermiss", "essay"],
  ["bouquet", "horses", ["optimist", "three"]],
];
const SQUARE: Columns = [
  ["nevermiss", "garden", "three"],
  ["hike", "peace", "rvo"],
  [["flags", "sunset"], "evening", "essay", "horses"],
  ["one", "bouquet", "optimist"],
];
const NARROW: Columns = [
  ["hike", "bouquet", "horses", "rvo"],
  ["nevermiss", "peace", "one"],
];

export interface Place {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Packs the posters edge to edge from the top left, so no photo is hidden under another. */
export const layOut = (posters: Poster[], w: number, h: number): Map<string, Place> => {
  const shape = (name: string) => {
    const { canvas } = posters.find((poster) => poster.name === name)!;
    return canvas.width / canvas.height;
  };
  const rowShape = (row: string | [string, string]) => (typeof row === "string" ? shape(row) : shape(row[0]) + shape(row[1]));
  const columns = w / h < 0.8 ? NARROW : w / h < 1.4 ? SQUARE : WIDE;
  const widths = columns.map((rows) => h / rows.reduce((sum, row) => sum + 1 / rowShape(row), 0));
  const fit = Math.min(0.99, w / widths.reduce((sum, width) => sum + width, 0));
  const gap = (w - fit * widths.reduce((sum, width) => sum + width, 0)) / (columns.length - 1);
  const places = new Map<string, Place>();
  let left = 0;
  columns.forEach((rows, c) => {
    const width = widths[c] * fit;
    const between = (h - h * fit) / (rows.length - 1);
    let top = 0;
    for (const row of rows) {
      const height = width / rowShape(row);
      let x = left;
      for (const name of [row].flat()) {
        const part = height * shape(name);
        places.set(name, { x: x + part / 2, y: top + height / 2, w: part * 1.025, h: height * 1.025 });
        x += part;
      }
      top += height + between;
    }
    left += width + gap;
  });
  return places;
};

/** Creased, pasted paper as a height map. */
export const drawCreases = () => {
  const size = 1024;
  const { canvas, ctx } = makeCanvas(size, size);
  ctx.fillStyle = "#808080";
  ctx.fillRect(0, 0, size, size);
  const line = (light: boolean, width: number, blur: number, alpha: number) => {
    let x = Math.random() * size;
    let y = Math.random() * size;
    let angle = Math.random() * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(x, y);
    for (let i = 0; i < 5 + Math.random() * 7; i++) {
      angle += (Math.random() - 0.5) * 0.9;
      x += Math.cos(angle) * 38;
      y += Math.sin(angle) * 38;
      ctx.lineTo(x, y);
    }
    ctx.filter = `blur(${blur}px)`;
    ctx.globalAlpha = alpha;
    ctx.lineWidth = width;
    ctx.strokeStyle = light ? "#fff" : "#000";
    ctx.stroke();
  };
  for (let i = 0; i < 34; i++) line(i % 2 === 0, 16 + Math.random() * 30, 14, 0.22);
  for (let i = 0; i < 44; i++) line(i % 3 !== 0, 1 + Math.random() * 3, 1.2, 0.5);
  ctx.filter = "none";
  ctx.globalAlpha = 1;
  const pixels = ctx.getImageData(0, 0, size, size);
  for (let i = 0; i < pixels.data.length; i += 4) {
    const n = (Math.random() - 0.5) * 16;
    pixels.data[i] = pixels.data[i + 1] = pixels.data[i + 2] = pixels.data[i] + n;
  }
  ctx.putImageData(pixels, 0, 0);
  return canvas;
};
