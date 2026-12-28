import posts from "virtual:posts";

export interface BlogPost {
  title: string;
  slug: string;
  date: string;
  tags: string[];
  category: string;
  excerpt: string;
  body_html: string;
  author?: string;
  featured_image?: string;
  /** A smaller copy of featured_image, for lists. */
  list_image?: string;
  image_caption?: string;
  reading_time: number;
  featured: boolean;
}

export const DAILY_CATEGORY = "Daily Deposits";
export const DAILY_PATH = "/daily-deposits";
export const DAILY_INTRO = "Build something small, learn something new, write it down. Every day.";
export const DAILY_EMPTY = "The first deposit is on its way.";

/** Every published post, newest first. Posts live in src/content/posts. */
export const blogPosts: BlogPost[] = posts;

export const dailyPosts = blogPosts.filter((post) => post.category === DAILY_CATEGORY);

export const tagPath = (tag: string) => `/blog/tag/${encodeURIComponent(tag)}`;
