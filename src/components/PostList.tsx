import { Link } from "react-router-dom";
import { format } from "date-fns";
import { Entry } from "@/components/Section";
import type { BlogPost } from "@/data/posts";

interface PostListProps {
  posts: BlogPost[];
  showExcerpts?: boolean;
}

export const PostList = ({ posts, showExcerpts = false }: PostListProps) => (
  <ul>
    {posts.map((post) => (
      <Entry key={post.slug} note={<time dateTime={post.date.slice(0, 10)}>{format(new Date(post.date), "MMM d, yyyy")}</time>}>
        <Link to={`/blog/${post.slug}`} className="link">
          {post.title}
        </Link>
        {showExcerpts && <p className="text-muted-foreground">{post.excerpt}</p>}
      </Entry>
    ))}
  </ul>
);
