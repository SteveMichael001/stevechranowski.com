import { Link, useParams } from "react-router-dom";
import { format } from "date-fns";
import { toast } from "sonner";
import { Page } from "@/components/Page";
import { blogPosts, DAILY_CATEGORY, DAILY_PATH, tagPath } from "@/data/posts";

const BlogPost = () => {
  const { slug } = useParams();
  const post = blogPosts.find((p) => p.slug === slug);

  if (!post) {
    return (
      <Page>
        <h1 className="page-title">Post not found</h1>
      </Page>
    );
  }

  const handleShare = async () => {
    const url = window.location.href;
    if (navigator.share) {
      // Closing the share sheet rejects, and that isn't a failure.
      await navigator.share({ title: post.title, url }).catch(() => undefined);
      return;
    }
    try {
      await navigator.clipboard.writeText(url);
      toast.success("Link copied");
    } catch {
      toast.error("Couldn't copy the link");
    }
  };

  const isDaily = post.category === DAILY_CATEGORY;

  return (
    <Page>
      <article className="mx-auto max-w-[720px]">
        <p className="text-small text-muted-foreground">
          {post.category}, <time dateTime={post.date.slice(0, 10)}>{format(new Date(post.date), "MMM d, yyyy")}</time>,{" "}
          {post.reading_time} min read
        </p>
        <h1 className="page-title mt-4">{post.title}</h1>
        {post.featured_image && (
          <img src={post.featured_image} alt="" className="mt-12 aspect-[16/10] w-full rounded-xl object-cover" />
        )}
        <div className="prose-reading mt-12" dangerouslySetInnerHTML={{ __html: post.body_html }} />

        <footer className="mt-12 flex flex-wrap justify-between gap-x-12 gap-y-4 border-t pt-6">
          <p className="flex flex-wrap gap-x-6 gap-y-2">
            <Link to={isDaily ? DAILY_PATH : "/#writing"} className="link">
              {isDaily ? "More Daily Deposits" : "More writing"}
            </Link>
            <button type="button" onClick={handleShare} className="link">
              Share this
            </button>
          </p>
          {post.tags.length > 0 && (
            <ul className="flex flex-wrap gap-x-4 gap-y-2 text-muted-foreground">
              {post.tags.map((tag) => (
                <li key={tag}>
                  <Link to={tagPath(tag)} className="underline-offset-4 hover:underline">
                    {tag}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </footer>
      </article>
    </Page>
  );
};

export default BlogPost;
