import { Link } from "react-router-dom";
import { Footer } from "@/components/Footer";
import { Hero } from "@/components/Hero";
import { PostList, PostMeta } from "@/components/PostList";
import { Projects } from "@/components/Projects";
import { Watching } from "@/components/Watching";
import { blogPosts, dailyPosts, DAILY_CATEGORY, DAILY_PATH } from "@/data/posts";
import { siteConfig } from "@/data/siteData";

const RECENT_DAILY = 3;
// Daily posts get their own list, so they don't bury the longer pieces.
const writing = blogPosts.filter((post) => post.category !== DAILY_CATEGORY);
const featured = writing.find((post) => post.featured && post.featured_image);
const otherWriting = writing.filter((post) => post !== featured);

const Index = () => (
  <>
    <Hero />
    <main className="shell">
      <section id="about" className="section grid gap-x-12 gap-y-5 md:grid-cols-[4fr_8fr]">
        <h2 className="section-title">Who I am</h2>
        <div className="max-w-[34em] space-y-5 text-[19px] leading-7 md:text-[22px] md:leading-8">
          {siteConfig.about_text.split("\n\n").map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
        </div>
      </section>

      {dailyPosts.length > 0 && (
        <section id="daily" className="section">
          <div className="mb-10 flex items-baseline justify-between gap-4">
            <h2 className="section-title">{DAILY_CATEGORY}</h2>
            <Link to={DAILY_PATH} className="shrink-0 underline-offset-4 hover:underline">
              See all
            </Link>
          </div>
          <PostList posts={dailyPosts.slice(0, RECENT_DAILY)} />
        </section>
      )}

      <section id="writing" className="section">
        <h2 className="section-title">Writing</h2>
        <p className="mb-10 mt-3 text-muted-foreground">Essays, notes, profiles, research</p>
        {featured && (
          <Link
            to={`/blog/${featured.slug}`}
            className="group mb-10 grid items-center gap-x-10 gap-y-5 md:grid-cols-[7fr_5fr]"
          >
            <img src={featured.featured_image} alt="" loading="lazy" className="aspect-[16/10] w-full rounded-xl object-cover" />
            <div>
              <h3 className="text-[28px] leading-8 tracking-[-0.02em] underline-offset-4 group-hover:underline md:text-[32px] md:leading-9">
                {featured.title}
              </h3>
              <p className="mt-2 text-muted-foreground">{featured.excerpt}</p>
              <PostMeta post={featured} />
            </div>
          </Link>
        )}
        <PostList posts={otherWriting} />
      </section>

      <Projects />
      <Watching />
    </main>
    <Footer />
  </>
);

export default Index;
