import { Link } from "react-router-dom";
import { format } from "date-fns";
import type { BlogPost } from "@/data/posts";

export const PostList = ({ posts }: { posts: BlogPost[] }) => (
  <ul className="border-t border-border">
    {posts.map((post) => (
      <li key={post.slug} className="border-b border-border">
        <Link to={`/blog/${post.slug}`} className="group grid md:grid-cols-[9rem_1fr] gap-x-8 gap-y-2 py-6">
          <time className="text-sm text-muted-foreground md:pt-1">{format(new Date(post.date), "MMM d, yyyy")}</time>
          <div>
            <h3 className="text-xl font-semibold tracking-tight text-foreground transition-colors group-hover:text-accent">
              {post.title}
            </h3>
            <p className="mt-1 text-muted-foreground leading-relaxed max-w-[65ch]">{post.excerpt}</p>
          </div>
        </Link>
      </li>
    ))}
  </ul>
);
