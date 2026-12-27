import type { ReactNode } from "react";

interface SectionProps {
  id?: string;
  label: ReactNode;
  children: ReactNode;
}

/** One block of the page: a label on the left, its content on the right. They stack on phones. */
export const Section = ({ id, label, children }: SectionProps) => (
  <section id={id} className="log-row mb-14 scroll-mt-6 md:mb-[72px]">
    <h2 className="font-semibold">{label}</h2>
    <div className="min-w-0">{children}</div>
  </section>
);

interface EntryProps {
  /** Short text on the left, such as a date. */
  note: ReactNode;
  children: ReactNode;
}

/** One line of a list inside a Section. */
export const Entry = ({ note, children }: EntryProps) => (
  <li className="mb-5 grid last:mb-0 md:mb-4 md:grid-cols-[150px_minmax(0,1fr)] md:gap-x-4">
    <span className="text-muted-foreground">{note}</span>
    <div className="min-w-0">{children}</div>
  </li>
);
