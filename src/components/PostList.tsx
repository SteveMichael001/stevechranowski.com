import { Link } from "react-router-dom";
import { format } from "date-fns";
import type { BlogPost } from "@/data/posts";
import { cn } from "@/lib/utils";

export const PostDate = ({ post }: { post: BlogPost }) => (
  <time dateTime={post.date.slice(0, 10)}>{format(new Date(post.date), "MMM d, yyyy")}</time>
);

interface PostListProps {
  posts: BlogPost[];
  /** Show each post's picture beside its title, or above it on phones. */
  pictures?: boolean;
}

/** Ruled rows, like a magazine's contents page. */
export const PostList = ({ posts, pictures = false }: PostListProps) => (
  <ul>
    {posts.map((post) => (
      <li key={post.slug} className="border-t">
        <Link to={`/blog/${post.slug}`} className={cn("group columns !gap-y-2 py-6", pictures ? "md:grid-cols-3" : "md:grid-cols-2")}>
          {pictures && post.list_image && (
            <img
              src={post.list_image}
              alt=""
              loading="lazy"
              className="mb-4 aspect-[3/2] w-full object-cover md:mb-0"
            />
          )}
          <div className={cn(pictures && !post.list_image && "md:col-span-2")}>
            <p className="label">{post.category}</p>
            <h3 className="item-title mt-2 group-hover:underline">{post.title}</h3>
          </div>
          <div>
            <p className="text-muted-foreground">{post.excerpt}</p>
            <p className="label mt-2">
              <PostDate post={post} />
            </p>
          </div>
        </Link>
      </li>
    ))}
  </ul>
);
