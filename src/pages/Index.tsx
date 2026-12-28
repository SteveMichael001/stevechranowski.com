import { Link } from "react-router-dom";
import { DepositTicker } from "@/components/deposit-ticker/DepositTicker";
import { Footer } from "@/components/Footer";
import { Hero } from "@/components/Hero";
import { PostDate, PostList } from "@/components/PostList";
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
      <section id="about" className="section columns !gap-y-4 md:grid-cols-2">
        <h2 className="section-title">Who I am</h2>
        <div className="space-y-4">
          {siteConfig.about_text.split("\n\n").map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
        </div>
      </section>

      <section id="writing" className="section">
        {featured && (
          <Link to={`/blog/${featured.slug}`} className="mb-12 grid gap-y-8 md:grid-cols-2">
            <img
              src={featured.featured_image}
              alt=""
              loading="lazy"
              className="aspect-[4/5] h-full w-full object-cover"
            />
            <div className="flex flex-col items-center justify-center text-center md:px-8 lg:px-12">
              <p className="label">{featured.category}</p>
              <h3 className="page-title mt-6">{featured.title}</h3>
              <p className="mt-6 max-w-[34ch] text-muted-foreground">{featured.excerpt}</p>
              <p className="label mt-6">
                <PostDate post={featured} />
              </p>
            </div>
          </Link>
        )}
        <h2 className="section-title mb-6">Writing</h2>
        <PostList posts={otherWriting} />
      </section>

      <section id="daily" className="section">
        <div className="columns items-center border-y py-6 !gap-y-0 md:grid-cols-2">
          <div className="py-6 text-center">
            <h2 className="section-title">{DAILY_CATEGORY}</h2>
            <p className="section-intro mx-auto max-w-[30ch]">{DAILY_INTRO}</p>
            <p className="label mt-4">
              {dailyPosts.length > 0 ? (
                <Link to={DAILY_PATH} className="link">
                  See all
                </Link>
              ) : (
                DAILY_EMPTY
              )}
            </p>
          </div>
          <DepositTicker count={dailyPosts.length} className="!aspect-[5/4]" />
        </div>
        {dailyPosts.length > 0 && <PostList posts={dailyPosts.slice(0, RECENT_DAILY)} />}
      </section>

      <Projects />
      <Watching />
    </main>
    <Footer />
  </>
);

export default Index;
