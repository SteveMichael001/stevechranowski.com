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
        <div className="log-row mb-14 md:mb-[72px]">
          <h1 className="page-title md:col-start-2">Post not found</h1>
        </div>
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
      <article className="log-row mb-14 gap-y-6 md:mb-[72px]">
        <div className="text-muted-foreground">
          <time dateTime={post.date.slice(0, 10)}>{format(new Date(post.date), "MMM d, yyyy")}</time>
          <p>{post.category}</p>
          <p>{post.reading_time} min read</p>
          {post.tags.length > 0 && (
            <ul className="mt-4 flex flex-wrap gap-x-4 md:block">
              {post.tags.map((tag) => (
                <li key={tag}>
                  <Link to={tagPath(tag)} className="link">
                    {tag}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="min-w-0">
          <h1 className="page-title mb-8">{post.title}</h1>
          {post.featured_image && (
            <img src={post.featured_image} alt="" className="mb-8 aspect-[16/9] w-full object-cover" />
          )}
          <div className="prose-reading" dangerouslySetInnerHTML={{ __html: post.body_html }} />
          <p className="mt-12 flex flex-wrap gap-x-6 gap-y-2">
            <Link to={isDaily ? DAILY_PATH : "/#writing"} className="link">
              {isDaily ? "More Daily Deposits" : "More writing"}
            </Link>
            <button type="button" onClick={handleShare} className="link">
              Share this
            </button>
          </p>
        </div>
      </article>
    </Page>
  );
};

export default BlogPost;
