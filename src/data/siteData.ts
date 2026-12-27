import shindigProject from "@/assets/shindig-project.jpg";
import shindigBanner2 from "@/assets/shindig-banner-2.jpg";
import shindigBanner3 from "@/assets/shindig-banner-3.jpg";
import shindigBanner4 from "@/assets/shindig-banner-4.jpg";
import shindigIntentions from "@/assets/shindig-intentions.png";

// Central CMS-editable content
export const siteConfig = {
  site_name: "Steve Chranowski",
  site_tagline: "Doing things. Shamelessly sharing them.",
  hero_headline: "Doing things. Shamelessly sharing them.",
  hero_subhead: "Short notes, experiments, and an occasional musing by <em>Steve Chranowski</em>",
  hero_cta1_text: "Read latest",
  hero_cta1_anchor: "#writing",
  about_text: `I'm Steve - Playing the field, building things, trying to leave my mark. By day, I'm a shipping advisor. By night, I'm riffing with my business partner, staying active, and spending time with the wifey and pup. Designing a life I want to live, instead of going through the motions.

Currently learning: OpenClaw, Agents

Based in San Diego. Always curious. Skeptical optimist. Extroverted Introvert.`,

  social_links: [
    { name: "LinkedIn", url: "https://www.linkedin.com/in/stevenchranowski/" },
    { name: "Instagram", url: "https://www.instagram.com/stevemichael.001/" },
    { name: "Spotify", url: "https://open.spotify.com/user/steve" },
    { name: "Email", url: "mailto:stevenchranowski3@gmail.com" }
  ],

  theme_colors: {
    primary: "#0EA5A4",
    background: "#FBFBFB",
    foreground: "#0F1720"
  },

  now_status: "2025 — Learning to build in public. One experiment at a time."
};

export interface Project {
  id: string;
  title: string;
  slug: string;
  image?: string;
  images?: string[];
  excerpt: string;
  link: string;
  featured: boolean;
  tags: string[];
}

export const projects: Project[] = [
  {
    id: "proj-3",
    title: "RVO",
    slug: "rvo",
    image: "/rvo-screenshot.png",
    excerpt: "Automated shipping invoice audit platform. Upload your FedEx or UPS invoice, we find savings.",
    link: "",
    featured: true,
    tags: ["SaaS", "logistics", "in progress"]
  },
  {
    id: "proj-4",
    title: "NeverMiss",
    slug: "nevermiss",
    image: "/nevermiss-tile.png",
    excerpt: "AI voicemail for contractors. Never lose a lead. When a contractor misses a call, NeverMiss answers, captures the lead, and texts them instantly. Built for plumbers, HVAC techs, electricians — anyone who can't answer while on the job.",
    link: "https://nevermiss-delta.vercel.app",
    featured: true,
    tags: ["AI", "SaaS", "early access"]
  },
  {
    id: "proj-2",
    title: "Shindig Productions",
    slug: "shindig",
    images: [shindigProject, shindigBanner2, shindigBanner3, shindigBanner4, shindigIntentions],
    excerpt: "Launched a house music events and entertainment brand in San Diego with best friend, Hussain",
    link: "https://www.instagram.com/shindigusa/",
    featured: true,
    tags: ["live events", "first LLC"]
  }
];


