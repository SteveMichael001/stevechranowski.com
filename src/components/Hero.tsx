import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Nav } from "@/components/Nav";
import type { Wall } from "@/components/poster-wall/scene";
import { blogPosts } from "@/data/posts";
import { siteConfig } from "@/data/siteData";
import { cn } from "@/lib/utils";

/**
 * The headline is pasted over the work like a billboard. Visitors tear it off
 * to find the posters under it. Without 3D, the headline is plain text.
 */
export const Hero = () => {
  const [latest] = blogPosts;
  const navigate = useNavigate();
  const box = useRef<HTMLDivElement>(null);
  const wall = useRef<Wall>();
  const [ready, setReady] = useState(false);
  const [left, setLeft] = useState(1);

  useEffect(() => {
    let gone = false;
    import("@/components/poster-wall/scene")
      .then(({ createWall }) =>
        gone || !box.current
          ? undefined
          : createWall(box.current, {
              headline: siteConfig.hero_headline,
              calm: window.matchMedia("(prefers-reduced-motion: reduce)").matches,
              onReady: () => !gone && setReady(true),
              onCount: (count) => setLeft(count),
              onOpen: (href) => {
                if (href.startsWith("/")) return navigate(href);
                Object.assign(document.createElement("a"), { href, target: "_blank", rel: "noopener" }).click();
              },
            }),
      )
      .then((made) => {
        if (gone) made?.dispose();
        else wall.current = made;
      })
      .catch((error) => console.error("Couldn't build the poster wall:", error));

    return () => {
      gone = true;
      wall.current?.dispose();
      wall.current = undefined;
    };
  }, [navigate]);

  return (
    <div className="hero">
      <div ref={box} className="absolute inset-0" />
      <Nav className="pointer-events-none relative !px-4 md:!px-8 [&_a]:pointer-events-auto" />
      <h1
        className={cn(
          "shell my-auto font-serif text-[clamp(44px,7.7vw,98px)] leading-[0.98] tracking-[-0.04em]",
          ready && "sr-only",
        )}
      >
        {siteConfig.hero_headline}
      </h1>
      <div className="pointer-events-none relative mt-auto flex flex-wrap items-center justify-between gap-x-8 gap-y-3 px-4 pb-5 md:px-8 md:pb-6">
        <p className="max-w-[40ch] text-small text-hero-foreground">{siteConfig.hero_subhead}</p>
        <div className="pointer-events-auto flex gap-3">
          {ready && (
            <button
              type="button"
              onClick={() => (left ? wall.current?.tearNext() : wall.current?.pasteUp())}
              className="button bg-hero-foreground text-foreground"
            >
              {left ? "Tear it down" : "Paste it back up"}
            </button>
          )}
          {latest && (
            <Link to={`/blog/${latest.slug}`} className="button border border-hero-foreground/40">
              Read latest
            </Link>
          )}
        </div>
      </div>
    </div>
  );
};
