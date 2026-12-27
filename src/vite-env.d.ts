/// <reference types="vite/client" />

// Twitter Widget Types
interface Window {
  twttr?: {
    widgets: {
      load: () => void;
    };
  };
}

declare module "virtual:posts" {
  const posts: import("./data/posts").BlogPost[];
  export default posts;
}
