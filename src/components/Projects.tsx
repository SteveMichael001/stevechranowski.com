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
        className="aspect-[4/3] w-full rounded-xl object-cover object-top md:aspect-auto md:h-96"
      />
    ) : (
      <div className="posters">
        {project.images.map((image) => (
          <img key={image} src={image} alt="" className="aspect-square w-full rounded-xl object-cover" />
        ))}
      </div>
    )}
    <h3 className={cn("item-title mt-5", project.link && "group-hover:underline")}>{project.title}</h3>
    <p className="mt-2 max-w-[56ch] text-muted-foreground">{project.excerpt}</p>
    <p className="mt-3 text-sm text-muted-foreground">{project.label}</p>
  </ProjectLink>
);

/** Projects with one picture sit two to a row. Ones with several get the full width. */
export const Projects = () => (
  <section id="projects" className="section">
    <h2 className="section-title">Projects</h2>
    <p className="mb-10 mt-3 text-muted-foreground">Things I'm building. Experiments worth sharing.</p>
    <div className="grid gap-x-10 gap-y-12 md:grid-cols-12 md:gap-y-16">
      {projects.map((project, index) => (
        <article
          key={project.id}
          className={project.images.length > 1 ? "md:col-span-12" : index % 2 ? "md:col-span-5" : "md:col-span-7"}
        >
          <ProjectCard project={project} />
        </article>
      ))}
    </div>
  </section>
);
