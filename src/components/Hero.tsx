import { Link } from "react-router-dom";
import { Nav } from "@/components/Nav";
import { HeroCollage } from "@/components/HeroCollage";
import { blogPosts } from "@/data/posts";
import { siteConfig } from "@/data/siteData";

export const Hero = () => {
  const [latest] = blogPosts;

  return (
    <div className="hero">
      <Nav />
      <div className="shell my-auto flex w-full flex-col gap-6 pb-12 pt-6 beside:flex-row beside:items-center beside:justify-between beside:gap-10 beside:pb-20">
        <HeroCollage className="w-[270px] shrink-0 beside:order-last beside:w-[clamp(300px,45vw,480px)]" />
        <div>
          <h1 className="text-[40px] leading-[1.04] tracking-[-0.03em] beside:text-[clamp(44px,5vw,72px)]">
            {siteConfig.hero_headline.split(/(?<=\.) /).map((sentence) => (
              <span key={sentence} className="block beside:max-w-[8em]">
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
