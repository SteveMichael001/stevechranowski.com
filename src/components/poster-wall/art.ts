import bouquet from "@/assets/pictures/wall/bouquet.webp";
import creases from "@/assets/pictures/wall/creases.webp";
import essay from "@/assets/pictures/wall/essay.webp";
import evening from "@/assets/pictures/wall/evening.webp";
import flags from "@/assets/pictures/wall/flags.webp";
import garden from "@/assets/pictures/wall/garden.webp";
import horses from "@/assets/pictures/wall/horses.webp";
import nevermiss from "@/assets/pictures/wall/nevermiss.webp";
import peace from "@/assets/pictures/wall/peace.webp";
import rvo from "@/assets/pictures/wall/rvo.webp";
import shindig001 from "@/assets/pictures/wall/shindig-001.webp";
import shindig003 from "@/assets/pictures/wall/shindig-003.webp";
import golf from "@/assets/pictures/wall/golf.webp";

export const PAPER = "#f3eee3";
export const INK = "#14120f";

const TAN = "#dccfb4";

const type = (size: number) => `400 ${size}px "Newsreader Variable", Georgia, serif`;
const typewriter = (size: number) => `400 ${size}px "IBM Plex Mono", monospace`;

/** A font that fails to load isn't worth losing the wall over. */
export const loadType = () => Promise.all([document.fonts.load(type(100), "Doing things."), document.fonts.load(typewriter(38), "FedEx")]).catch(() => []);

const loadImage = (src: string) =>
  new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error(`Couldn't load ${src}`));
    image.src = src;
  });

/** Pasted paper as a height map. */
export const loadCreases = () => loadImage(creases);

const makeCanvas = (width: number, height: number, paper = PAPER) => {
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(width);
  canvas.height = Math.round(height);
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = paper;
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

/** Sets every line as wide as the space allows, the way old show posters do. */
const setLines = (
  ctx: CanvasRenderingContext2D,
  lines: string[],
  box: { x: number; y: number; w: number; h: number },
) => {
  ctx.textBaseline = "alphabetic";
  const set = lines.map((text) => {
    ctx.font = type(100);
    ctx.letterSpacing = "-3.5px";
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
    ctx.letterSpacing = `${-size * 0.035}px`;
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
  name: string;
  href: string;
  turn: number;
  paper: string;
  /** Height over width. */
  shape: number;
  /** Photos get finer dots, and scraps of the headline never cover them. */
  photo?: boolean;
  /** Draws the poster in black and white. The wall prints it as newspaper. */
  draw: () => Promise<HTMLCanvasElement>;
}

const WHITE = "#fff";
const BLACK = "#000";

const drawPicture = async (src: string, shape: number) => {
  const image = await loadImage(src);
  const { canvas, ctx } = makeCanvas(900, 900 * shape, WHITE);
  const edge = 16;
  ctx.drawImage(image, edge, edge, canvas.width - edge * 2, canvas.height - edge * 2);
  return canvas;
};

const drawProduct = async (src: string, title: string) => {
  const image = await loadImage(src);
  const { canvas, ctx } = makeCanvas(1100, 900, WHITE);
  ctx.drawImage(image, 35, 35, 1100 - 70, ((1100 - 70) * image.height) / image.width);
  ctx.fillStyle = BLACK;
  ctx.textBaseline = "alphabetic";
  ctx.font = type(250);
  ctx.letterSpacing = "-8px";
  ctx.fillText(title, 28, 855);
  return canvas;
};

const drawWords = async (lines: string[], paper: string, ink: string, foot: string) => {
  const { canvas, ctx } = makeCanvas(750, 1000, WHITE);
  ctx.fillStyle = paper;
  ctx.fillRect(16, 16, 718, 968);
  ctx.fillStyle = ink;
  setLines(ctx, lines, { x: 45, y: 45, w: 660, h: foot ? 780 : 910 });
  if (foot) {
    ctx.font = typewriter(38);
    ctx.fillText(foot, 45, 950);
  }
  wearInk(ctx, 1200, paper);
  return canvas;
};

const drawEssay = async () => {
  const image = await loadImage(essay);
  const { canvas, ctx } = makeCanvas(750, 1000, WHITE);
  ctx.drawImage(image, 0, 0, 750, 560);
  ctx.fillStyle = BLACK;
  setLines(ctx, ["The life I'd", "like to lead"], { x: 40, y: 600, w: 670, h: 360 });
  wearInk(ctx, 900, WHITE);
  return canvas;
};

const picture = (name: string, src: string, shape: number, paper: string, turn: number, href: string): Poster => ({
  name, href, turn, paper, shape, draw: () => drawPicture(src, shape),
});
const photo = (name: string, src: string, shape: number, paper: string, turn: number): Poster => ({
  ...picture(name, src, shape, paper, turn, "/#about"),
  photo: true,
});
const SHINDIG = "https://www.instagram.com/shindigusa/";

/** What is under the headline: real work and photos, each linking somewhere. */
const POSTERS: Poster[] = [
  { name: "optimist", href: "/#about", turn: -0.025, paper: PAPER, shape: 4 / 3, draw: () => drawWords(["Skeptical", "optimist."], BLACK, WHITE, "San Diego") },
  { name: "hike", href: "/blog/carrier-pricing-reality-check", turn: -0.022, paper: PAPER, shape: 4 / 3, draw: () => drawWords(["The", "great", "rate", "hike"], WHITE, BLACK, "FedEx and UPS, 2022 to 2025") },
  { name: "rvo", href: "/#projects", turn: 0.014, paper: PAPER, shape: 9 / 11, draw: () => drawProduct(rvo, "RVO") },
  { name: "essay", href: "/blog/the-life-id-like-to-lead", turn: -0.012, paper: PAPER, shape: 4 / 3, draw: drawEssay },
  picture("one", shindig001, 1, PAPER, 0.026, SHINDIG),
  { ...picture("nevermiss", nevermiss, 1, PAPER, -0.016, "https://nevermiss-delta.vercel.app"), photo: true },
  picture("three", shindig003, 949 / 760, TAN, 0.018, SHINDIG),
  photo("garden", garden, 1100 / 533, PAPER, 0.014),
  photo("evening", evening, 0.96, TAN, -0.013),
  photo("flags", flags, 342 / 256, PAPER, -0.03),
  photo("horses", horses, 420 / 825, TAN, 0.012),
  photo("bouquet", bouquet, 840 / 768, PAPER, -0.014),
  photo("peace", peace, 4 / 3, PAPER, 0.018),
  photo("golf", golf, 655 / 480, TAN, 0.02),
];

/** Columns of posters, top to bottom. Two names together share a row. */
type Columns = (string | [string, string])[][];
const WIDE: Columns = [
  ["one", "garden"],
  ["hike", "peace"],
  ["rvo", "evening", ["flags", "golf"]],
  ["nevermiss", "essay"],
  ["bouquet", "horses", ["optimist", "three"]],
];
const SQUARE: Columns = [
  ["nevermiss", "garden", "three"],
  ["hike", "peace", "rvo"],
  [["flags", "golf"], "evening", "essay", "horses"],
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
export const layOut = (w: number, h: number) => {
  const shape = (name: string) => 1 / POSTERS.find((poster) => poster.name === name)!.shape;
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
  return POSTERS.flatMap((poster) => {
    const place = places.get(poster.name);
    return place ? [{ poster, place }] : [];
  });
};
