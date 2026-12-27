import { useEffect, useState } from "react";

const PLAYLIST_ID = "PLFRRQCWz9XkBc-oeOwBak5NulA0wpXt1y";
const PLAYLIST_URL = `https://www.youtube.com/playlist?list=${PLAYLIST_ID}`;
const SHOWN = 3;

interface PlaylistItem {
  id: string;
  snippet: {
    title: string;
    /** When the video was added to the playlist. */
    publishedAt: string;
    resourceId?: { videoId?: string };
    thumbnails?: Partial<Record<"medium" | "high", { url: string }>>;
  };
}

const isPublic = ({ snippet }: PlaylistItem) =>
  Boolean(snippet.resourceId?.videoId) && !["Private video", "Deleted video"].includes(snippet.title);

/** The newest videos in the YouTube playlist. Shows only the playlist link if they can't load. */
export const Watching = () => {
  const [videos, setVideos] = useState<PlaylistItem[]>([]);

  useEffect(() => {
    const key = import.meta.env.VITE_YOUTUBE_API_KEY;
    if (!key) return;
    const controller = new AbortController();

    fetch(
      `https://www.googleapis.com/youtube/v3/playlistItems?part=snippet&maxResults=15&playlistId=${PLAYLIST_ID}&key=${key}`,
      { signal: controller.signal },
    )
      .then((response) => {
        if (!response.ok) throw new Error(`YouTube answered ${response.status}`);
        return response.json();
      })
      .then(({ items }: { items: PlaylistItem[] }) =>
        setVideos(
          items
            .filter(isPublic)
            .sort((a, b) => b.snippet.publishedAt.localeCompare(a.snippet.publishedAt))
            .slice(0, SHOWN),
        ),
      )
      .catch((error) => {
        if (!controller.signal.aborted) console.error("Couldn't load the YouTube playlist:", error);
      });

    return () => controller.abort();
  }, []);

  return (
    <section id="watching" className="section">
      <h2 className="section-title">Now watching</h2>
      <p className="mt-3 text-muted-foreground">Cool content I've been watching on YouTube.</p>
      {videos.length > 0 && (
        <ul className="mt-10 grid gap-x-5 gap-y-8 sm:grid-cols-3">
          {videos.map(({ id, snippet }) => (
            <li key={id}>
              <a
                href={`https://www.youtube.com/watch?v=${snippet.resourceId?.videoId}`}
                target="_blank"
                rel="noopener noreferrer"
                className="group block"
              >
                <img
                  src={(snippet.thumbnails?.high ?? snippet.thumbnails?.medium)?.url}
                  alt=""
                  loading="lazy"
                  className="aspect-video w-full rounded-xl bg-muted object-cover"
                />
                <h3 className="mt-3 text-base underline-offset-4 group-hover:underline">{snippet.title}</h3>
              </a>
            </li>
          ))}
        </ul>
      )}
      <a
        href={PLAYLIST_URL}
        target="_blank"
        rel="noopener noreferrer"
        className="button mt-8 bg-foreground text-background"
      >
        View the playlist
      </a>
    </section>
  );
};
