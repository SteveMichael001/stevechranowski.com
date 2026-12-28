import { siteConfig } from "@/data/siteData";

export const Footer = () => (
  <footer id="contact" className="mt-24 border-t lg:mt-36">
    <div className="shell flex flex-wrap items-end justify-between gap-6 py-12">
      <p className="section-title">Let's build something.</p>
      <ul className="flex flex-wrap gap-6 text-small">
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
