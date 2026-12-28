import { Link } from "react-router-dom";
import { cn } from "@/lib/utils";
import { siteConfig } from "@/data/siteData";

const links = [
  { to: "/#writing", label: "Writing" },
  { to: "/#projects", label: "Projects" },
  { to: "/#about", label: "About" },
];

export const Nav = ({ className }: { className?: string }) => (
  <header className={cn("shell flex items-center justify-between gap-3 py-6", className)}>
    <Link to="/" className="whitespace-nowrap font-serif text-[21px] leading-7 tracking-[-0.025em] md:text-[26px] hover:underline underline-offset-4">
      {siteConfig.site_name}
    </Link>
    <nav className="label flex gap-3 !text-inherit max-md:text-[12px] max-md:tracking-normal md:gap-6">
      {links.map(({ to, label }) => (
        <Link key={to} to={to} className="hover:underline underline-offset-4">
          {label}
        </Link>
      ))}
    </nav>
  </header>
);
