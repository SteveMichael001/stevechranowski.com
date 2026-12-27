import lifeIdLikeToLead from "@/assets/wall/life-id-like-to-lead.webp";
import nevermiss from "@/assets/wall/nevermiss.webp";
import rvo from "@/assets/wall/rvo.webp";
import shindig001 from "@/assets/wall/shindig-001.webp";
import shindig002 from "@/assets/wall/shindig-002.webp";
import shindig003 from "@/assets/wall/shindig-003.webp";
import shindigIntentions from "@/assets/wall/shindig-intentions.webp";
import shindigSunset from "@/assets/wall/shindig-sunset.webp";

export interface WallPicture {
  image: string;
  width: number;
  height: number;
  title: string;
  caption: string;
  /** A page on this site ("/blog/...") or a full web address. */
  link?: string;
  /** How much of the 12-column row it takes on a computer. "wide" pictures also fill the row on phones. */
  columns: string;
  wide?: boolean;
}

const SHINDIG = { title: "Shindig Productions", link: "https://www.instagram.com/shindigusa/" };

/** The pictures on the homepage, in order. Each row's columns add up to 12. */
export const wall: WallPicture[] = [
  {
    image: lifeIdLikeToLead,
    width: 1152,
    height: 1536,
    title: "The Life I'd Like to Lead",
    caption: "Essay",
    link: "/blog/the-life-id-like-to-lead",
    columns: "md:col-span-5",
    wide: true,
  },
  { ...SHINDIG, image: shindig003, width: 1100, height: 1374, caption: "Session 003, listening party", columns: "md:col-span-4" },
  { ...SHINDIG, image: shindig002, width: 900, height: 900, caption: "Session 002", columns: "md:col-span-3" },
  {
    image: nevermiss,
    width: 900,
    height: 900,
    title: "NeverMiss",
    caption: "AI voicemail for contractors",
    link: "https://nevermiss-delta.vercel.app",
    columns: "md:col-span-3",
  },
  { ...SHINDIG, image: shindigIntentions, width: 1200, height: 1203, caption: "Intentions", columns: "md:col-span-5", wide: true },
  { ...SHINDIG, image: shindigSunset, width: 1000, height: 1000, caption: "Sunset Session", columns: "md:col-span-4" },
  {
    image: rvo,
    width: 1800,
    height: 972,
    title: "RVO",
    caption: "Automated shipping invoice audit platform",
    columns: "md:col-span-8",
    wide: true,
  },
  { ...SHINDIG, image: shindig001, width: 1000, height: 1000, caption: "Session 001", columns: "md:col-span-4" },
];
