import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Footer } from "@/components/Footer";
import { PostList } from "@/components/PostList";
import type { BlogPost } from "@/data/posts";

interface PostListPageProps {
  title: string;
  intro: string;
  posts: BlogPost[];
  emptyText: string;
}

export const PostListPage = ({ title, intro, posts, emptyText }: PostListPageProps) => (
  <>
    <main className="min-h-screen">
      <header className="py-8 px-4 border-b border-border bg-background/95 backdrop-blur sticky top-0 z-10">
        <div className="w-full max-w-[1100px] mx-auto">
          <Button asChild variant="ghost" size="sm">
            <Link to="/">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Home
            </Link>
          </Button>
        </div>
      </header>
      <div className="w-full max-w-[1100px] mx-auto px-5 md:px-10 py-16 md:py-24">
        <h1 className="text-4xl md:text-6xl font-black tracking-[-0.03em] leading-[0.95] text-foreground break-words">
          {title}
        </h1>
        <p className="mt-4 mb-12 text-muted-foreground">{intro}</p>
        {posts.length > 0 ? <PostList posts={posts} /> : <p className="text-muted-foreground">{emptyText}</p>}
      </div>
    </main>
    <Footer />
  </>
);
