import { useEffect } from "react";
import { useLocation, useNavigationType } from "react-router-dom";

/** Opens each page at the top, or at its #section. Back and forward keep the browser's own position. */
export const ScrollManager = () => {
  const { pathname, hash, key } = useLocation();
  const navigationType = useNavigationType();

  // `key` changes on every click, so clicking the same #section link twice scrolls to it again.
  useEffect(() => {
    if (navigationType === "POP") return;
    const section = hash && document.getElementById(hash.slice(1));
    if (section) section.scrollIntoView();
    else window.scrollTo(0, 0);
  }, [pathname, hash, key, navigationType]);

  return null;
};
