import { useParams } from "react-router-dom";
import { PostListPage } from "@/components/PostListPage";
import { blogPosts } from "@/data/posts";

const BlogTag = () => {
  const { tag = "" } = useParams();
  const posts = blogPosts.filter((post) => post.tags.some((t) => t.toLowerCase() === tag.toLowerCase()));

  return (
    <PostListPage
      title={tag}
      intro={`${posts.length} ${posts.length === 1 ? "post" : "posts"} with this tag.`}
      posts={posts}
      emptyText="Nothing here yet."
    />
  );
};

export default BlogTag;
