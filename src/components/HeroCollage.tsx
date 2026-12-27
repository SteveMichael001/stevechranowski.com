import steve from "@/assets/pictures/steve-sticker.webp";
import groovin from "@/assets/pictures/shindig-003.webp";
import intentions from "@/assets/pictures/shindig-intentions.webp";
import soiree from "@/assets/pictures/shindig-002.webp";
import sunset from "@/assets/pictures/shindig-sunset.webp";

const POSTERS = [
  { src: groovin, place: "left-[4%] top-[6%] w-[42%] -rotate-[7deg]" },
  { src: sunset, place: "left-[54%] top-[1%] w-[43%] rotate-6" },
  { src: intentions, place: "left-[2%] top-[63%] w-[42%] rotate-[5deg]" },
  { src: soiree, place: "left-[58%] top-[65%] w-[41%] -rotate-6" },
];

/** A sticker of Steve on top of the event posters. The posters are described under Projects. */
export const HeroCollage = ({ className }: { className?: string }) => (
  <div className={className}>
    <div className="relative aspect-[390/490]">
      {POSTERS.map(({ src, place }) => (
        <img key={src} src={src} alt="" className={`absolute rounded-[3px] shadow-lg ${place}`} />
      ))}
      <img
        src={steve}
        alt="Sticker of Steve Chranowski"
        className="absolute left-[17%] top-[25%] w-[60%] -rotate-[4deg] drop-shadow-xl"
      />
    </div>
  </div>
);
