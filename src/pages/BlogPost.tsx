import { Link, useParams } from "react-router-dom";
import { toast } from "sonner";
import { Page } from "@/components/Page";
import { PostDate } from "@/components/PostList";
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
      <article>
        <header className="mx-auto max-w-[1000px] text-center">
          <p className="label">{post.category}</p>
          <h1 className="page-title mt-6">{post.title}</h1>
          <p className="mx-auto mt-6 max-w-[48ch] text-muted-foreground">{post.excerpt}</p>
          {post.author && <p className="label mt-6">By {post.author}</p>}
          <p className={post.author ? "label mt-2" : "label mt-6"}>
            <PostDate post={post} />, {post.reading_time} min read
          </p>
        </header>
        {post.featured_image && (
          <figure className="mt-12">
            <img src={post.featured_image} alt="" className="aspect-[16/10] w-full object-cover" />
            {post.image_caption && (
              <figcaption className="mt-2 text-label text-muted-foreground">{post.image_caption}</figcaption>
            )}
          </figure>
        )}
        <div className="prose-reading mx-auto mt-12 max-w-[640px]" dangerouslySetInnerHTML={{ __html: post.body_html }} />

        <footer className="mx-auto mt-12 max-w-[640px] flex flex-wrap justify-between gap-x-12 gap-y-4 border-t pt-6">
          <p className="flex flex-wrap gap-x-6 gap-y-2">
            <Link to={isDaily ? DAILY_PATH : "/#writing"} className="link">
              {isDaily ? "More Daily Deposits" : "More writing"}
            </Link>
            <button type="button" onClick={handleShare} className="link">
              Share this
            </button>
          </p>
          {post.tags.length > 0 && (
            <ul className="flex flex-wrap gap-x-4 gap-y-2 label">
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
