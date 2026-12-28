import { blogPosts, DAILY_CATEGORY, DAILY_INTRO, DAILY_PATH, tagPath } from "./posts";
import { siteConfig } from "./siteData";

export const SITE_URL = "https://www.stevechranowski.com";
const SITE_DESCRIPTION = "Short notes, experiments, and the occasional long piece, direct from San Diego.";

export interface PageMeta {
  title: string;
  description: string;
  /** A path on this site. */
  image: string;
  article?: { author: string; date: string };
}

const page = (title: string, description = SITE_DESCRIPTION): PageMeta => ({
  title: `${title} | ${siteConfig.site_name}`,
  description,
  image: "/og-image.png",
});

const NOT_FOUND = page("Page not found");

/** Every page on the site, by path. The build saves each one as a finished HTML file. */
export const pages: Record<string, PageMeta> = {
  "/": { ...page(""), title: `${siteConfig.site_name}: ${siteConfig.site_tagline}` },
  [DAILY_PATH]: page(DAILY_CATEGORY, DAILY_INTRO),
};
for (const post of blogPosts) {
  const meta = page(post.title, post.excerpt);
  pages[`/blog/${post.slug}`] = {
    ...meta,
    image: post.featured_image ?? meta.image,
    article: { author: post.author ?? siteConfig.site_name, date: post.date.slice(0, 10) },
  };
  for (const tag of post.tags) pages[tagPath(tag)] = page(`Posts tagged "${tag}"`);
}

export const pageMeta = (path: string) => pages[path.replace(/(.)\/$/, "$1")] ?? NOT_FOUND;
