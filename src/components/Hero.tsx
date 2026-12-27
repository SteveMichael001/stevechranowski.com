import { Link } from "react-router-dom";
import { Nav } from "@/components/Nav";
import { Portrait } from "@/components/Portrait";
import { blogPosts } from "@/data/posts";
import { siteConfig } from "@/data/siteData";

export const Hero = () => {
  const [latest] = blogPosts;

  return (
    <div className="hero">
      <Portrait />
      <Nav className="relative" />
      <div className="shell relative mt-auto w-full pb-8 beside:my-auto beside:pb-[72px]">
        <div className="beside:w-[min(560px,46vw)]">
          <h1 className="text-[40px] leading-[1.04] tracking-[-0.03em] beside:max-w-[8em] beside:text-[clamp(44px,5vw,72px)]">
            {siteConfig.hero_headline.split(/(?<=\.) /).map((sentence) => (
              <span key={sentence} className="block">
                {sentence}
              </span>
            ))}
          </h1>
          <p className="mt-3 max-w-[34ch] text-hero-muted beside:mt-6">{siteConfig.hero_subhead}</p>
          {latest && (
            <Link to={`/blog/${latest.slug}`} className="button mt-5 bg-hero-foreground text-foreground beside:mt-8">
              Read latest
            </Link>
          )}
        </div>
      </div>
    </div>
  );
};
