import { useEffect, useState } from "react";
import { format } from "date-fns";
import { Entry, Section } from "@/components/Section";

const PLAYLIST_ID = "PLFRRQCWz9XkBc-oeOwBak5NulA0wpXt1y";
const PLAYLIST_URL = `https://www.youtube.com/playlist?list=${PLAYLIST_ID}`;
const SHOWN = 5;

interface PlaylistItem {
  id: string;
  snippet: {
    title: string;
    /** When the video was added to the playlist. */
    publishedAt: string;
    resourceId?: { videoId?: string };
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
    <Section id="watching" label="Watching">
      {videos.length > 0 && (
        <ul className="mb-5 md:mb-4">
          {videos.map(({ id, snippet }) => (
            <Entry key={id} note={format(new Date(snippet.publishedAt), "MMM d, yyyy")}>
              <a
                href={`https://www.youtube.com/watch?v=${snippet.resourceId?.videoId}`}
                target="_blank"
                rel="noopener noreferrer"
                className="link"
              >
                {snippet.title}
              </a>
            </Entry>
          ))}
        </ul>
      )}
      <a href={PLAYLIST_URL} target="_blank" rel="noopener noreferrer" className="link">
        Full playlist on YouTube
      </a>
    </Section>
  );
};
