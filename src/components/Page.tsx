import type { ReactNode } from "react";
import { Footer } from "@/components/Footer";
import { Nav } from "@/components/Nav";

/** The frame around every page except the homepage. */
export const Page = ({ children }: { children: ReactNode }) => (
  <div className="flex min-h-screen flex-col">
    <Nav />
    <main className="shell w-full flex-1 pt-12 md:pt-20">{children}</main>
    <Footer />
  </div>
);
