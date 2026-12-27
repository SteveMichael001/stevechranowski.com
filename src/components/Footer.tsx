import { Section } from "@/components/Section";
import { siteConfig } from "@/data/siteData";

export const Footer = () => (
  <footer>
    <Section id="contact" label="Elsewhere">
      <ul className="flex flex-wrap gap-x-6 gap-y-2">
        {siteConfig.social_links.map(({ name, url }) => (
          <li key={name}>
            <a
              href={url}
              className="link"
              {...(url.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {})}
            >
              {name}
            </a>
          </li>
        ))}
      </ul>
    </Section>
  </footer>
);
