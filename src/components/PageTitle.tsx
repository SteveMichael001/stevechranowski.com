import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { pageMeta } from "@/data/meta";

/** Keeps the browser tab's title right as visitors move between pages. */
export const PageTitle = () => {
  const { pathname } = useLocation();

  useEffect(() => {
    document.title = pageMeta(pathname).title;
  }, [pathname]);

  return null;
};
