import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { Footer } from "@/components/Footer";
import { siteConfig } from "@/data/siteData";

/** The frame around every page except the homepage: a way home, the content, and the contact links. */
export const Page = ({ children }: { children: ReactNode }) => (
  <div className="log-page">
    <header className="mb-14 md:mb-[72px]">
      <Link to="/" className="link font-semibold">
        {siteConfig.site_name}
      </Link>
    </header>
    <main>{children}</main>
    <Footer />
  </div>
);
