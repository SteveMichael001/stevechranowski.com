import nevermiss from "@/assets/pictures/nevermiss.webp";
import rvo from "@/assets/pictures/rvo.webp";
import shindig001 from "@/assets/pictures/shindig-001.webp";
import shindig002 from "@/assets/pictures/shindig-002.webp";
import shindig003 from "@/assets/pictures/shindig-003.webp";
import shindigIntentions from "@/assets/pictures/shindig-intentions.webp";
import shindigSunset from "@/assets/pictures/shindig-sunset.webp";

// Central CMS-editable content
export const siteConfig = {
  site_name: "Steve Chranowski",
  site_tagline: "Doing things. Shamelessly sharing them.",
  hero_headline: "Doing things. Shamelessly sharing them.",
  hero_subhead: "Short notes, experiments, and an occasional musing by Steve Chranowski",
  about_text: `I'm Steve. Building things, putting them out there, trying to leave my mark. By day, I do partnerships at Inman. By night, I'm building with AI, riffing with my business partner, staying active, and spending time with the wifey and pup. Designing a life I want to live, instead of going through the motions.

Lately I'm trying to build and learn something every day, then share it here. I call them Daily Deposits. The first one is this homepage, which you can tear down.

Currently learning: Claude Code, agents, and enough Python to follow what they're doing.

Based in San Diego. Always curious. Skeptical optimist. Extroverted introvert.`,

  social_links: [
    { name: "LinkedIn", url: "https://www.linkedin.com/in/stevenchranowski/" },
    { name: "Instagram", url: "https://www.instagram.com/stevemichael.001/" },
    { name: "Email", url: "mailto:stevenchranowski3@gmail.com" }
  ]
};

export interface Project {
  id: string;
  title: string;
  slug: string;
  /** Short text shown under the project, such as its status. */
  label: string;
  images: string[];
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
    label: "In progress",
    images: [rvo],
    excerpt: "Automated shipping invoice audit platform. Upload your FedEx or UPS invoice, we find savings.",
    link: "",
    featured: true,
    tags: ["SaaS", "logistics", "in progress"]
  },
  {
    id: "proj-4",
    title: "NeverMiss",
    slug: "nevermiss",
    label: "Early access",
    images: [nevermiss],
    excerpt: "AI voicemail for contractors. Never lose a lead. When a contractor misses a call, NeverMiss answers, captures the lead, and texts them instantly. Built for plumbers, HVAC techs, electricians, and anyone who can't answer while on the job.",
    link: "https://nevermiss-delta.vercel.app",
    featured: true,
    tags: ["AI", "SaaS", "early access"]
  },
  {
    id: "proj-2",
    title: "Shindig Productions",
    slug: "shindig",
    label: "Live events",
    images: [shindig001, shindig002, shindig003, shindigSunset, shindigIntentions],
    excerpt: "Launched a house music events and entertainment brand in San Diego with best friend, Hussain",
    link: "https://www.instagram.com/shindigusa/",
    featured: true,
    tags: ["live events", "first LLC"]
  }
];
