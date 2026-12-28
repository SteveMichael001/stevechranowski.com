import { siteConfig } from "@/data/siteData";

export const Footer = () => (
  <footer id="contact" className="shell mt-24 lg:mt-32">
    <div className="flex flex-wrap items-baseline justify-between gap-6 border-t py-12">
      <p className="section-title">Let's build something.</p>
      <ul className="label flex flex-wrap gap-6 !text-foreground">
        {siteConfig.social_links.map(({ name, url }) => (
          <li key={name}>
            <a
              href={url}
              className="underline-offset-4 hover:underline"
              {...(url.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {})}
            >
              {name}
            </a>
          </li>
        ))}
      </ul>
    </div>
  </footer>
);
