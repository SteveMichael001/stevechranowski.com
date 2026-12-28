import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import picture from "./counter.webp";
import { createTickerDigits, WHEELS, type TickerDigits } from "./digits";

const FAMILY = '"Newsreader Variable", Georgia, serif';

/** A factory counter showing how many Daily Deposits are published. */
export const DepositTicker = ({ count, className }: { count: number; className?: string }) => {
  const image = useRef<HTMLImageElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  const [drawn, setDrawn] = useState(false);
  const digits = String(count).padStart(WHEELS, "0");
  // The picture has three wheels, so a longer count is shown as a plain number.
  const plain = failed || digits.length > WHEELS;
  const fade = cn(
    "transition-opacity duration-500 motion-reduce:transition-none",
    !(loaded && drawn) && "opacity-0",
  );

  // Pages arrive as finished HTML, so the picture can load or fail before onLoad and onError are attached.
  useEffect(() => {
    if (!image.current?.complete) return;
    if (image.current.naturalWidth) setLoaded(true);
    else setFailed(true);
  }, []);

  useEffect(() => {
    const element = canvas.current;
    if (plain || !element) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let ticker: TickerDigits | undefined;
    let cancelled = false;
    const start = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        start.disconnect();
        ticker?.roll();
      },
      { threshold: 0.5 },
    );
    const create = () => {
      if (cancelled) return;
      try {
        ticker = createTickerDigits(element, [...digits].map(Number), { family: FAMILY, still });
        setDrawn(true);
        if (!still) start.observe(element);
      } catch {
        setFailed(true);
      }
    };
    // Without the font, the numbers are drawn in the next serif in the list.
    document.fonts.load(`500 300px ${FAMILY}`, "0123456789").then(create, create);

    return () => {
      cancelled = true;
      start.disconnect();
      ticker?.dispose();
    };
  }, [digits, plain]);

  return (
    <div
      role="img"
      aria-label={`${count} Daily ${count === 1 ? "Deposit" : "Deposits"} published`}
      className={cn("relative aspect-[3/2]", className)}
    >
      {plain ? (
        <span className="absolute inset-0 grid place-items-center font-serif text-[clamp(96px,16vw,200px)] leading-none tracking-[-0.04em]">
          {digits}
        </span>
      ) : (
        <>
          {/* The paper in the picture is white, so multiply lets the page color through.
              Fading a parent instead would switch the blending off and show the white. */}
          <img
            ref={image}
            src={picture}
            alt=""
            width={1600}
            height={1067}
            loading="lazy"
            onLoad={() => setLoaded(true)}
            onError={() => setFailed(true)}
            className={cn("h-full w-full mix-blend-multiply", fade)}
          />
          <canvas ref={canvas} className={cn("absolute inset-0 h-full w-full", fade)} />
        </>
      )}
    </div>
  );
};
