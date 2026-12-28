import type { ReactNode } from "react";
import { projects, type Project } from "@/data/siteData";
import { cn } from "@/lib/utils";

const ProjectLink = ({ link, children }: { link: string; children: ReactNode }) =>
  link ? (
    <a href={link} target="_blank" rel="noopener noreferrer" className="group block">
      {children}
    </a>
  ) : (
    <>{children}</>
  );

const ProjectCard = ({ project }: { project: Project }) => (
  <ProjectLink link={project.link}>
    {project.images.length === 1 ? (
      <img
        src={project.images[0]}
        alt=""
        loading="lazy"
        className="aspect-[9/5] w-full bg-black object-contain"
      />
    ) : (
      <div className="posters">
        {project.images.map((image) => (
          <img key={image} src={image} alt="" loading="lazy" className="aspect-square w-full object-cover" />
        ))}
      </div>
    )}
    <p className="label mt-6">{project.label}</p>
    <h3 className={cn("item-title mt-2", project.link && "group-hover:underline")}>{project.title}</h3>
    <p className="mt-2 max-w-[56ch] text-muted-foreground">{project.excerpt}</p>
  </ProjectLink>
);

/** Projects with one picture sit two to a row. Ones with several get the full width. */
export const Projects = () => (
  <section id="projects" className="section">
    <h2 className="section-title">Projects</h2>
    <p className="section-intro">Things I'm building. Experiments worth sharing.</p>
    <div className="columns mt-6 border-t pt-6 md:grid-cols-2">
      {projects.map((project) => (
        <article
          key={project.id}
          className={project.images.length > 1 ? "border-t pt-6 md:col-span-2" : undefined}
        >
          <ProjectCard project={project} />
        </article>
      ))}
    </div>
  </section>
);
