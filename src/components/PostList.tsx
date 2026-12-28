import { Link } from "react-router-dom";
import { format } from "date-fns";
import type { BlogPost } from "@/data/posts";

export const PostDate = ({ post }: { post: BlogPost }) => (
  <time dateTime={post.date.slice(0, 10)}>{format(new Date(post.date), "MMM d, yyyy")}</time>
);

/** Ruled rows, like a magazine's contents page. */
export const PostList = ({ posts }: { posts: BlogPost[] }) => (
  <ul>
    {posts.map((post) => (
      <li key={post.slug} className="border-t">
        <Link to={`/blog/${post.slug}`} className="group columns !gap-y-2 py-6 md:grid-cols-2">
          <div>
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
