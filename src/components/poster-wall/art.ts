import rvo from "@/assets/pictures/rvo.webp";
import nevermiss from "@/assets/pictures/nevermiss.webp";
import shindig001 from "@/assets/pictures/shindig-001.webp";
import shindig003 from "@/assets/pictures/shindig-003.webp";
import shindigSunset from "@/assets/pictures/shindig-sunset.webp";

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
const newsprint = (ctx: CanvasRenderingContext2D, paper: string, ink: string, look = [0.3, 0.59, 0.11]) => {
  const { width, height } = ctx.canvas;
  const pixels = ctx.getImageData(0, 0, width, height);
  const { data } = pixels;
  const [light, dark] = [rgb(paper), rgb(ink)];
  const cell = (Math.PI * 2) / 8;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      const grey = (data[i] * look[0] + data[i + 1] * look[1] + data[i + 2] * look[2]) / 255;
      const tone = Math.min(1, Math.max(0, (grey - 0.12) / 0.76));
      // Dots sit on a 45 degree grid. Pure black and pure white stay solid, so type stays sharp.
      const dot = (Math.cos((x + y) * 0.707 * cell) * Math.cos((x - y) * 0.707 * cell) + 1) / 2;
      const mix = Math.min(1, Math.max(0, (tone - dot) * 3.2 + tone));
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
  /** Middle of the poster and its width, as a share of the billboard. */
  wide: [x: number, y: number, w: number];
  narrow: [x: number, y: number, w: number];
  turn: number;
}

const picturePoster = (image: HTMLImageElement, paper: string, look?: number[]) => {
  const width = 900;
  const height = (width * image.height) / image.width;
  const { canvas, ctx } = makeCanvas(width, height);
  const edge = 16;
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(image, edge, edge, width - edge * 2, height - edge * 2);
  newsprint(ctx, paper, INK, look);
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
  const shindig = "https://www.instagram.com/shindigusa/";
  return [
    { title: "Shindig", href: shindig, canvas: picturePoster(sunset, TAN, RED_FILTER), wide: [0.115, 0.76, 0.24], narrow: [0.25, 0.85, 0.48], turn: 0.02 },
    { title: "Skeptical optimist", href: "/#about", canvas: wordPoster(["Skeptical", "optimist."], INK, PAPER, "San Diego"), wide: [0.83, 0.72, 0.235], narrow: [0.76, 0.77, 0.47], turn: -0.025 },
    { title: "The Great Rate Hike", href: "/blog/carrier-pricing-reality-check", canvas: wordPoster(["The", "great", "rate", "hike"], PAPER, INK, "FedEx and UPS, 2022 to 2025"), wide: [0.12, 0.31, 0.22], narrow: [0.25, 0.2, 0.48], turn: -0.022 },
    { title: "RVO", href: "/#projects", canvas: productPoster(rvoPic, "RVO"), wide: [0.375, 0.24, 0.31], narrow: [0.55, 0.42, 0.86], turn: 0.014 },
    { title: "The Life I'd Like to Lead", href: "/blog/the-life-id-like-to-lead", canvas: essayPoster(essay), wide: [0.35, 0.745, 0.215], narrow: [0.75, 0.6, 0.47], turn: -0.012 },
    { title: "Shindig", href: shindig, canvas: picturePoster(one, PAPER), wide: [0.9, 0.29, 0.235], narrow: [0.2, 0.44, 0.42], turn: 0.026 },
    { title: "NeverMiss", href: "https://nevermiss-delta.vercel.app", canvas: picturePoster(nevermissPic, PAPER), wide: [0.655, 0.27, 0.235], narrow: [0.75, 0.15, 0.5], turn: -0.016 },
    { title: "Shindig", href: shindig, canvas: picturePoster(three, TAN), wide: [0.585, 0.71, 0.235], narrow: [0.26, 0.66, 0.5], turn: 0.018 },
  ];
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
