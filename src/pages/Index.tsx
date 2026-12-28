import { Link } from "react-router-dom";
import { DepositTicker } from "@/components/deposit-ticker/DepositTicker";
import { Footer } from "@/components/Footer";
import { Hero } from "@/components/Hero";
import { PostList, PostMeta } from "@/components/PostList";
import { Projects } from "@/components/Projects";
import { Watching } from "@/components/Watching";
import { blogPosts, dailyPosts, DAILY_CATEGORY, DAILY_EMPTY, DAILY_INTRO, DAILY_PATH } from "@/data/posts";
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
      <section id="about" className="section columns !gap-y-4 md:grid-cols-3">
        <h2 className="section-title">Who I am</h2>
        <div className="max-w-[36em] space-y-4 md:col-span-2">
          {siteConfig.about_text.split("\n\n").map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
        </div>
      </section>

      <section id="daily" className="section">
        <div className="columns !gap-y-4 md:grid-cols-3">
          <div>
            <h2 className="section-title">{DAILY_CATEGORY}</h2>
            <p className="section-intro max-w-[30ch]">{DAILY_INTRO}</p>
            <p className="mt-4">
              {dailyPosts.length > 0 ? (
                <Link to={DAILY_PATH} className="link">
                  See all
                </Link>
              ) : (
                DAILY_EMPTY
              )}
            </p>
          </div>
          <DepositTicker count={dailyPosts.length} className="md:col-span-2 md:-mb-[6%] md:-mt-[10%] md:-translate-x-[11%]" />
        </div>
        {dailyPosts.length > 0 && (
          <div className="mt-12">
            <PostList posts={dailyPosts.slice(0, RECENT_DAILY)} />
          </div>
        )}
      </section>

      <section id="writing" className="section">
        <h2 className="section-title">Writing</h2>
        <p className="section-intro mb-12">Essays, notes, profiles, research</p>
        {featured && (
          <Link
            to={`/blog/${featured.slug}`}
            className="group columns mb-12 items-center !gap-y-6 md:grid-cols-2"
          >
            <img src={featured.featured_image} alt="" loading="lazy" className="aspect-[16/10] w-full rounded-xl object-cover" />
            <div>
              <h3 className="item-title group-hover:underline">{featured.title}</h3>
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
