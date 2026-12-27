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
    <div className="log-row mb-14 md:mb-[72px]">
      <div className="md:col-start-2">
        <h1 className="page-title break-words">{title}</h1>
        <p className="mb-10 text-muted-foreground">{intro}</p>
        {posts.length > 0 ? <PostList posts={posts} showExcerpts /> : <p>{emptyText}</p>}
      </div>
    </div>
  </Page>
);
