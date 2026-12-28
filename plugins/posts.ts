import fs from "node:fs";
import path from "node:path";
import { marked } from "marked";
import type { Plugin } from "vite";
import { parse as parseYaml } from "yaml";

const POSTS_DIR = path.resolve(__dirname, "../src/content/posts");
const PUBLIC_DIR = path.resolve(__dirname, "../public");
const MODULE_ID = "virtual:posts";
const RESOLVED_ID = "\0" + MODULE_ID;
const WORDS_PER_MINUTE = 200;

const isPostFile = (name: string) => name.endsWith(".md") && !name.startsWith("_");

/** The smaller copy of a post's picture (name-small.webp) if there is one, or the picture itself. */
const listImage = (image?: string) => {
  const small = image?.replace(/\.\w+$/, "-small.webp");
  return small && fs.existsSync(path.join(PUBLIC_DIR, small)) ? small : image;
};

const readPost = (file: string) => {
  const fail = (reason: string): never => {
    throw new Error(`src/content/posts/${file}: ${reason}`);
  };

  const name = file.match(/^(\d{4}-\d{2}-\d{2})-([a-z0-9-]+)\.md$/);
  if (!name) return fail("name the file YYYY-MM-DD-some-title.md, in lowercase");

  const source = fs.readFileSync(path.join(POSTS_DIR, file), "utf8").replace(/\r\n/g, "\n");
  const parts = source.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  if (!parts) return fail("start the file with a details block between two --- lines");

  let meta;
  try {
    meta = parseYaml(parts[1]) ?? {};
  } catch (error) {
    return fail(`can't read the details block. ${(error as Error).message}`);
  }
  for (const field of ["title", "category", "excerpt"]) {
    if (typeof meta[field] !== "string" || !meta[field].trim()) fail(`"${field}" is missing`);
  }
  if (meta.tags !== undefined && !Array.isArray(meta.tags)) fail("write tags as [one, two]");

  const body_html = marked.parse(parts[2], { async: false });
  const prose = [meta.title, meta.excerpt, body_html.replace(/<(code|pre)\b[\s\S]*?<\/\1>/g, "")].join("\n");
  if (/—|&mdash;|\w--\w|\s--\s/.test(prose)) fail("rewrite the sentence that uses a long dash (or -- in its place)");

  const words = body_html.replace(/<[^>]*>/g, " ").split(/\s+/).filter(Boolean).length;

  return {
    title: meta.title,
    slug: name[2],
    // No time zone, so every reader sees the date in the file name.
    date: `${name[1]}T12:00:00`,
    tags: (meta.tags ?? []).map(String),
    category: meta.category,
    excerpt: meta.excerpt,
    body_html,
    author: meta.author,
    featured_image: meta.featured_image,
    list_image: listImage(meta.featured_image),
    image_caption: meta.image_caption,
    reading_time: meta.reading_time ?? Math.max(1, Math.ceil(words / WORDS_PER_MINUTE)),
    featured: meta.featured === true,
    draft: meta.draft === true,
  };
};

const readPosts = () => {
  const posts = fs.readdirSync(POSTS_DIR).filter(isPostFile).map(readPost);
  const slugs = new Set<string>();
  for (const { slug } of posts) {
    if (slugs.has(slug)) throw new Error(`src/content/posts: two posts are named "${slug}"`);
    slugs.add(slug);
  }
  return posts
    .filter((post) => !post.draft)
    .map(({ draft, ...post }) => post)
    .sort((a, b) => b.date.localeCompare(a.date));
};

/** Turns the Markdown files in src/content/posts into the `virtual:posts` module. */
export const postsPlugin = (): Plugin => ({
  name: "posts",
  resolveId: (id) => (id === MODULE_ID ? RESOLVED_ID : undefined),
  load(id) {
    if (id !== RESOLVED_ID) return;
    return `export default ${JSON.stringify(readPosts())}`;
  },
  configureServer(server) {
    server.watcher.on("all", (_event, file) => {
      if (path.dirname(file) !== POSTS_DIR) return;
      const module = server.moduleGraph.getModuleById(RESOLVED_ID);
      if (module) server.moduleGraph.invalidateModule(module);
      server.ws.send({ type: "full-reload" });
    });
  },
});
