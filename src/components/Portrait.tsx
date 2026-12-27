import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";
import grid from "@/data/portrait-grid.json";

/** Written over and over to draw the picture. */
const WORDS = "doingthingsshamelesslysharingthem";
const FONT = '"Geist Mono Variable", monospace';
const INK = "#f3efe6";

const draw = (canvas: HTMLCanvasElement) => {
  const context = canvas.getContext("2d");
  const { clientWidth: width, clientHeight: height } = canvas;
  if (!context || !width || !height) return;

  const scale = Math.min(window.devicePixelRatio, 2);
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  context.scale(scale, scale);

  const cellWidth = width / grid.cols;
  const cellHeight = height / grid.rows.length;
  context.font = `600 ${cellHeight * 1.08}px ${FONT}`;
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillStyle = INK;

  grid.rows.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      // Each cell's brightness is stored as one character, from "0" (black) to "Z" (white).
      const light = (row.charCodeAt(x) - 48) / 42;
      if (light < 0.05) continue;
      context.globalAlpha = Math.min(1, 0.06 + 0.95 * light ** 1.15);
      const letter = WORDS[(y * grid.cols + x) % WORDS.length];
      context.fillText(letter, (x + 0.5) * cellWidth, (y + 0.5) * cellHeight);
    }
  });
};

/** Steve's portrait, drawn with the letters of the tagline. */
export const Portrait = ({ className }: { className?: string }) => {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;

    let frame = 0;
    const redraw = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => draw(canvas));
    };

    // Runs once right away, then again whenever the size changes.
    const observer = new ResizeObserver(redraw);
    observer.observe(canvas);
    document.fonts.load(`600 12px ${FONT}`).then(redraw, () => undefined);

    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <canvas
      ref={ref}
      role="img"
      aria-label="Portrait of Steve Chranowski, drawn with the words doing things, shamelessly sharing them"
      className={cn("portrait", className)}
    />
  );
};
