import { Link } from "react-router-dom";
import { format } from "date-fns";
import type { BlogPost } from "@/data/posts";

interface PostListProps {
  posts: BlogPost[];
  showExcerpts?: boolean;
}

export const PostMeta = ({ post }: { post: BlogPost }) => (
  <p className="mt-2 text-small text-muted-foreground">
    {post.category}, <time dateTime={post.date.slice(0, 10)}>{format(new Date(post.date), "MMM d, yyyy")}</time>
  </p>
);

export const PostList = ({ posts, showExcerpts = false }: PostListProps) => (
  <ul>
    {posts.map((post) => (
      <li key={post.slug} className="group/row border-t">
        <Link to={`/blog/${post.slug}`} className="group block py-6 group-last/row:pb-0">
          <h3 className="item-title group-hover:underline">{post.title}</h3>
          {showExcerpts && <p className="mt-2 max-w-[65ch] text-muted-foreground">{post.excerpt}</p>}
          <PostMeta post={post} />
        </Link>
      </li>
    ))}
  </ul>
);
