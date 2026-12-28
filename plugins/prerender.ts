import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { build, type Plugin, type ResolvedConfig } from "vite";

/** What src/entry-server.tsx exports. */
interface Site {
  SITE_URL: string;
  pages: Record<string, PageMeta>;
  pageMeta: (url: string) => PageMeta;
  blogPosts: { slug: string; title: string; body_html: string }[];
  render: (url: string) => string;
}

/** The same shape as PageMeta in src/data/meta.ts. */
interface PageMeta {
  title: string;
  description: string;
  image: string;
  article?: { author: string; date: string };
}

const NOT_FOUND = "/404";

const escapeHtml = (text: string) =>
  text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const headFor = (site: Site, url: string) => {
  const { title, description, image, article } = site.pageMeta(url);
  const meta = (key: "name" | "property", name: string, content: string) =>
    `<meta ${key}="${name}" content="${escapeHtml(content)}" />`;
  const found = url !== NOT_FOUND;

  return [
    `<title>${escapeHtml(title)}</title>`,
    meta("name", "description", description),
    meta("name", "author", article?.author ?? "Steve Chranowski"),
    found ? `<link rel="canonical" href="${site.SITE_URL}${url}" />` : meta("name", "robots", "noindex"),
    found && meta("property", "og:url", site.SITE_URL + url),
    meta("property", "og:title", title),
    meta("property", "og:description", description),
    meta("property", "og:type", article ? "article" : "website"),
    meta("property", "og:image", site.SITE_URL + image),
    article && meta("property", "article:published_time", article.date),
    meta("name", "twitter:card", "summary_large_image"),
    meta("name", "twitter:creator", "@steve"),
    meta("name", "twitter:image", site.SITE_URL + image),
  ]
    .filter(Boolean)
    .join("\n    ");
};

const sitemapFor = (site: Site) => {
  const urls = Object.entries(site.pages).map(
    ([url, { article }]) =>
      `  <url><loc>${site.SITE_URL}${url}</loc>${article ? `<lastmod>${article.date}</lastmod>` : ""}</url>`,
  );
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.join("\n")}
</urlset>
`;
};

/**
 * After the normal build, saves every page as a finished HTML file, so crawlers
 * that don't run JavaScript (ChatGPT's and Claude's, for example) can read it.
 */
export const prerenderPlugin = (): Plugin => {
  let config: ResolvedConfig;

  return {
    name: "prerender",
    apply: (_config, { command, isSsrBuild }) => command === "build" && !isSsrBuild,
    configResolved(resolved) {
      config = resolved;
    },
    writeBundle: {
      sequential: true,
      order: "post",
      async handler() {
        const outDir = path.resolve(config.root, config.build.outDir);
        const template = fs.readFileSync(path.join(outDir, "index.html"), "utf8");
        for (const slot of ["<!--head-->", "<!--page-->"]) {
          if (!template.includes(slot)) throw new Error(`index.html: ${slot} is missing`);
        }

        // Inside node_modules, so the built file can still import React.
        const serverDir = path.resolve(config.root, "node_modules/.prerender");
        await build({
          root: config.root,
          mode: config.mode,
          logLevel: "warn",
          build: { ssr: "src/entry-server.tsx", outDir: serverDir, emptyOutDir: true, copyPublicDir: false },
        });
        const site: Site = await import(`${pathToFileURL(path.join(serverDir, "entry-server.js"))}?${Date.now()}`);

        const save = (file: string, url: string) => {
          const html = template
            .replace("<!--head-->", () => headFor(site, url))
            .replace("<!--page-->", () => site.render(url));
          const target = path.join(outDir, file);
          fs.mkdirSync(path.dirname(target), { recursive: true });
          fs.writeFileSync(target, html);
        };
        for (const url of Object.keys(site.pages)) save(path.join(decodeURIComponent(url), "index.html"), url);
        save("404.html", NOT_FOUND);
        fs.writeFileSync(path.join(outDir, "sitemap.xml"), sitemapFor(site));

        for (const { slug, title, body_html } of site.blogPosts) {
          const html = fs.readFileSync(path.join(outDir, "blog", slug, "index.html"), "utf8");
          if (!html.includes(body_html) || !html.includes(`<title>${escapeHtml(title)}`)) {
            throw new Error(`/blog/${slug}: the post's words are missing from its saved page`);
          }
        }
        config.logger.info(`saved ${Object.keys(site.pages).length} finished pages, 404.html and sitemap.xml`);
      },
    },
  };
};
