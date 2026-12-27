import portrait from "@/assets/pictures/portrait.webp";
import { cn } from "@/lib/utils";

/** Steve's portrait, drawn with the letters of the tagline. */
export const Portrait = ({ className }: { className?: string }) => (
  <img
    src={portrait}
    width={960}
    height={1094}
    alt="Portrait of Steve Chranowski, drawn with the words doing things, shamelessly sharing them"
    className={cn("portrait", className)}
  />
);
