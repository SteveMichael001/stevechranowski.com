import { Page } from "@/components/Page";
import { PostList } from "@/components/PostList";
import type { BlogPost } from "@/data/posts";

interface PostListPageProps {
  title: string;
  intro: string;
  posts: BlogPost[];
  emptyText: string;
}

export const PostListPage = ({ title, intro, posts, emptyText }: PostListPageProps) => (
  <Page>
    <h1 className="page-title break-words">{title}</h1>
    <p className="mb-10 mt-3 text-muted-foreground">{intro}</p>
    {posts.length > 0 ? <PostList posts={posts} showExcerpts /> : <p className="border-t pt-6">{emptyText}</p>}
  </Page>
);
