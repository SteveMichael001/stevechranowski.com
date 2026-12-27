import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { cn } from "@/lib/utils";
import { wall, type WallPicture } from "@/data/wall";

const PictureLink = ({ link, children }: { link?: string; children: ReactNode }) => {
  if (!link) return <>{children}</>;
  if (link.startsWith("/")) {
    return (
      <Link to={link} className="group block">
        {children}
      </Link>
    );
  }
  return (
    <a href={link} target="_blank" rel="noopener noreferrer" className="group block">
      {children}
    </a>
  );
};

const Picture = ({ image, width, height, title, caption, link }: WallPicture) => (
  <PictureLink link={link}>
    <img src={image} width={width} height={height} alt="" className="h-auto w-full" />
    <p className="mt-2 text-base md:mt-3 md:text-lg">
      <span
        className={cn(
          "block font-semibold",
          link && "underline decoration-1 underline-offset-4 group-hover:decoration-2",
        )}
      >
        {title}
      </span>
      <span className="block text-muted-foreground">{caption}</span>
    </p>
  </PictureLink>
);

/** Posters, art and project pictures at different sizes, across the full page width. */
export const Wall = () => (
  <ul className="mb-14 grid max-w-[1600px] grid-flow-dense grid-cols-2 items-start gap-x-3 gap-y-6 md:mb-[88px] md:grid-flow-row md:grid-cols-12 md:gap-x-5 md:gap-y-8">
    {wall.map((picture) => (
      <li key={picture.image} className={cn(picture.wide && "col-span-2", picture.columns)}>
        <Picture {...picture} />
      </li>
    ))}
  </ul>
);
