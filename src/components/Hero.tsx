import { Link } from "react-router-dom";
import { Nav } from "@/components/Nav";
import { blogPosts } from "@/data/posts";
import { siteConfig } from "@/data/siteData";

export const Hero = () => {
  const [latest] = blogPosts;

  return (
    <div className="hero">
      <Nav />
      <div className="shell w-full pb-14 pt-24 md:pb-20 md:pt-40">
        <h1 className="text-[clamp(44px,7.7vw,98px)] leading-[0.98] tracking-[-0.04em]">
          {siteConfig.hero_headline.split(/(?<=\.) /).map((sentence) => (
            <span key={sentence} className="block text-balance">
              {sentence}
            </span>
          ))}
        </h1>
        <p className="mt-6 max-w-[34ch] text-hero-muted md:mt-8">{siteConfig.hero_subhead}</p>
        {latest && (
          <Link to={`/blog/${latest.slug}`} className="button mt-6 bg-hero-foreground text-foreground">
            Read latest
          </Link>
        )}
      </div>
    </div>
  );
};
