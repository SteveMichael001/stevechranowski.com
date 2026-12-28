import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import type { TickerScene } from "./scene";

const MIN_WHEELS = 3;

/** A 3D counter showing how many Daily Deposits are published. */
export const DepositTicker = ({ count, className }: { count: number; className?: string }) => {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "failed">("loading");
  const digits = String(count).padStart(MIN_WHEELS, "0");

  useEffect(() => {
    const element = canvas.current;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let scene: TickerScene | undefined;
    let cancelled = false;

    // The 3D code is only downloaded once the counter is close to the screen.
    const load = new IntersectionObserver(
      async ([entry]) => {
        if (!entry.isIntersecting) return;
        load.disconnect();
        try {
          const { createTickerScene } = await import("./scene");
          if (cancelled) return;
          const created = await createTickerScene(element, [...digits].map(Number), { still });
          if (cancelled) return created.dispose();
          scene = created;
          setStatus("ready");
          if (!still) start.observe(element);
        } catch {
          if (!cancelled) setStatus("failed");
        }
      },
      { rootMargin: "150px" },
    );
    const start = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        start.disconnect();
        scene?.roll();
      },
      { threshold: 0.5 },
    );
    load.observe(element);

    return () => {
      cancelled = true;
      load.disconnect();
      start.disconnect();
      scene?.dispose();
    };
  }, [digits]);

  return (
    <div
      role="img"
      aria-label={`${count} Daily ${count === 1 ? "Deposit" : "Deposits"} published`}
      className={cn("relative aspect-[5/4] md:aspect-[16/10]", className)}
    >
      {status === "failed" ? (
        <span className="absolute inset-0 grid place-items-center text-[clamp(96px,16vw,200px)] font-medium leading-none tracking-[-0.04em] tabular-nums">
          {digits}
        </span>
      ) : (
        <canvas
          ref={canvas}
          className={cn(
            "h-full w-full [mask-composite:intersect] [mask-image:linear-gradient(#000_88%,transparent),linear-gradient(90deg,#000_92%,transparent)] transition-opacity duration-500 motion-reduce:transition-none",
            status === "loading" && "opacity-0",
          )}
        />
      )}
    </div>
  );
};
