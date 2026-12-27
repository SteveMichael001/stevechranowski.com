import { Link } from "react-router-dom";
import portrait from "@/assets/portrait.png";
import { Footer } from "@/components/Footer";
import { PostList } from "@/components/PostList";
import { Entry, Section } from "@/components/Section";
import { Wall } from "@/components/Wall";
import { Watching } from "@/components/Watching";
import { blogPosts, dailyPosts, DAILY_CATEGORY, DAILY_PATH } from "@/data/posts";
import { projects, siteConfig } from "@/data/siteData";

const RECENT_DAILY = 5;
// Daily posts get their own list, so they don't bury the longer pieces.
const writing = blogPosts.filter((post) => post.category !== DAILY_CATEGORY);

const Index = () => (
  <div className="log-page">
    <header className="log-row mb-14 items-end gap-y-4 md:mb-[88px]">
      <img src={portrait} alt="Steve Chranowski" width={1114} height={1270} className="w-[140px] brightness-[1.9] md:w-full" />
      <div>
        <h1 className="page-title">{siteConfig.hero_headline}</h1>
        <p className="text-muted-foreground">{siteConfig.hero_subhead}</p>
      </div>
    </header>

    <main>
      {dailyPosts.length > 0 && (
        <Section id="daily" label={DAILY_CATEGORY}>
          <PostList posts={dailyPosts.slice(0, RECENT_DAILY)} />
          {dailyPosts.length > RECENT_DAILY && (
            <Link to={DAILY_PATH} className="link mt-5 inline-block md:mt-4">
              All {dailyPosts.length}
            </Link>
          )}
        </Section>
      )}

      <Section id="writing" label="Writing">
        <PostList posts={writing} />
      </Section>

      <Wall />

      <Section id="projects" label="Projects">
        <ul>
          {projects.map((project) => (
            <Entry key={project.id} note={project.label}>
              {project.link ? (
                <a href={project.link} target="_blank" rel="noopener noreferrer" className="link">
                  {project.title}
                </a>
              ) : (
                project.title
              )}
              <p className="text-muted-foreground">{project.excerpt}</p>
            </Entry>
          ))}
        </ul>
      </Section>

      <Section id="about" label="About">
        <div className="space-y-[1em]">
          {siteConfig.about_text.split("\n\n").map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
        </div>
      </Section>

      <Watching />
    </main>

    <Footer />
  </div>
);

export default Index;
