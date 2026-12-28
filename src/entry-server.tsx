import { renderToString } from "react-dom/server";
import { StaticRouter } from "react-router-dom/server";
import App from "./App";

export { pageMeta, pages, SITE_URL } from "./data/meta";
export { blogPosts } from "./data/posts";

/** The page's HTML, as a visitor sees it before any code runs. Used by plugins/prerender.ts. */
export const render = (path: string) =>
  renderToString(
    <StaticRouter location={path}>
      <App />
    </StaticRouter>,
  );
