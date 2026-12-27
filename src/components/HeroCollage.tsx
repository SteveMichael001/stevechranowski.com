import groovin from "@/assets/pictures/shindig-003.webp";
import nevermiss from "@/assets/pictures/nevermiss.webp";
import steve from "@/assets/pictures/steve-sticker.webp";
import parcel from "@/assets/stickers/parcel.svg";
import pup from "@/assets/stickers/pup.svg";
import sanDiego from "@/assets/stickers/san-diego.svg";

const SQUARE = "rounded-md border-[5px] border-hero-foreground";

/** One sticker for each part of Steve's life described on the page, from back to front. */
const STICKERS = [
  { src: groovin, place: `left-[3%] top-[4%] w-[40%] -rotate-[8deg] ${SQUARE}` },
  { src: sanDiego, place: "left-[53%] top-0 w-[45%] rotate-6" },
  { src: nevermiss, place: `left-[60%] top-[66%] w-[38%] rotate-[7deg] ${SQUARE}` },
  { src: parcel, place: "left-0 top-[63%] w-[42%] -rotate-6" },
  { src: pup, place: "left-[72%] top-[39%] w-[28%] rotate-12" },
];

/** A sticker of Steve on top of stickers for the things Steve does. They repeat what the page says in words. */
export const HeroCollage = ({ className }: { className?: string }) => (
  <div className={className}>
    <div className="relative aspect-[390/490]">
      {STICKERS.map(({ src, place }) => (
        <img key={src} src={src} alt="" className={`absolute drop-shadow-lg ${place}`} />
      ))}
      <img
        src={steve}
        alt="Sticker of Steve Chranowski"
        className="absolute left-[17%] top-[25%] w-[60%] -rotate-[4deg] drop-shadow-xl"
      />
    </div>
  </div>
);
