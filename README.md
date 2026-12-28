# Steve Chranowski — Personal Hub & Blog

A calm, minimalist personal website. Built with React, TypeScript, and Tailwind CSS.

**Live URL**: https://stevechranowski.com

---

## Hosting Stack

- **Domain & DNS**: Cloudflare
- **Hosting**: Vercel
- **Source Control**: GitHub
- **Development**: Lovable (visual editor) + Claude Code (AI pair programming)

---

## Features

- ✅ **Hero section** with confident CTAs
- ✅ **Blog system** with featured posts, tags, reading time, clean reading layout
- ✅ **Projects grid** (portfolio showcase)
- ✅ **YouTube feed** (pulls latest videos from playlist)
- ✅ **Contact links** (email, social)
- ✅ **SEO metadata** (Open Graph, Twitter cards)
- ✅ **Mobile-first responsive design**

---

## Content Management

Blog posts are Markdown files in **`src/content/posts/`**. Everything else is in **`src/data/siteData.ts`**.

### Site Configuration

Edit basic site info:

```typescript
export const siteConfig = {
  site_name: "Steve Chranowski",
  hero_headline: "Doing things. Shamelessly sharing them.",
  about_text: "Your bio here...",
  social_links: [...],
  // ... more fields
};
```

### Adding Blog Posts

Each post is one Markdown file in **`src/content/posts/`**. Copy `_template.md`, name it `YYYY-MM-DD-some-title.md`, and fill it in. The file name sets the date and the link, so `2027-01-05-tiny-timer.md` becomes `/blog/tiny-timer`.

- `title`, `category` and `excerpt` are required. Keep the quotes around the title and excerpt.
- `category: Daily Deposits` lists the post on `/daily-deposits` instead of in the main Writing section.
- The counter on the homepage and `/daily-deposits` counts these posts by itself. Drafts are left out.
- The counter is a flat picture (`counter.webp`) with live numbers drawn on top, up to 999. A longer count shows as a plain number.
- To change how the counter looks, edit `blender/build.py`, then run `blender -b --factory-startup -P blender/build.py -- model` and `blender -b blender/counter.blend --factory-startup -P blender/blank.py`. Give `blender/out/blank.png` and the prompt in `blender/prompt.md` to an image editor, then run `python3 blender/photo.py` on the result.
- `tags` become links to `/blog/tag/<tag>`.
- Optional: `featured_image` (a file in `public/images/`, written as `/images/name.png`), `image_caption` (a line under that picture), `author` (shown as "By ..."), `featured: true`, `reading_time` (worked out for you if left out), `draft: true` (keeps the post off the site).
- The Daily Deposits lists show `featured_image` beside each title, at 3:2. Add a copy 1000 pixels wide named `name-small.webp` next to it so the lists load fast. Without one, they use the full picture.
- To run a small page inside a post, put it in its own folder in `public/` and add `<figure class="demo"><iframe src="/folder/" title="..." loading="lazy"></iframe></figure>` to the post. `public/airport-board/` is an example: `?embed` hides everything but the board, which stops moving when it is scrolled out of view.

The build stops with a message naming the file if a post is missing something or uses a long dash.

### Adding Micro-Updates

```typescript
export const microUpdates: MicroUpdate[] = [
  {
    id: "mu-9",
    text: "Your short update here...",
    date: "2025-10-15T14:30:00Z",
    tags: ["tag"],
    published: true
  },
  // ... existing updates
];
```

### Adding Projects

```typescript
export const projects: Project[] = [
  {
    id: "proj-4",
    title: "New Project",
    slug: "new-project",
    label: "In progress",
    images: [picture], // imported from src/assets/pictures
    excerpt: "Short description...",
    link: "https://project-url.com",
    featured: true,
    tags: ["tag1", "tag2"]
  },
  // ... existing projects
];
```

### Adding Events

```typescript
export const events: Event[] = [
  {
    id: "evt-4",
    date: "2025-12-01T19:00:00Z",
    title: "Event Title",
    location: "San Diego",
    link: "https://event-link.com",
    past: false
  },
  // ... existing events
];
```

---

## Design System

Defined in `src/index.css` and `tailwind.config.ts`:

**Colors:** warm off-white pages, a near-black homepage top, no accent color.

**Homepage top:** the headline is a paper billboard that visitors tear off, by wiping over it with a mouse or swiping on a phone, to find the posters under it. The posters are listed in `src/components/poster-wall/art.ts`.

**Typography:** Newsreader for headlines and titles, IBM Plex Sans for reading text, IBM Plex Mono in small capitals for labels and dates. All free. One weight for headlines, no italics.

**Layout:** magazine style, with thin rules, square picture corners and ruled rows for lists.
- Mobile-first breakpoints: 420, 768, 1024, 1440px

---

## SEO & Metadata

Page titles, descriptions and share pictures are in `src/data/meta.ts`. Blog posts use their own title, excerpt and picture.

`npm run build` also saves every page as finished HTML (`plugins/prerender.ts`), because the crawlers behind ChatGPT and Claude don't run JavaScript. It writes `sitemap.xml` and `404.html` too, and stops if a post's words are missing from its page. A new page needs a route in `src/App.tsx` and an entry in `src/data/meta.ts`, or it will show as "not found".

Each blog post automatically includes:
- Reading time calculation
- Social share functionality
- Semantic HTML structure

---

## Environment Variables

Required in `.env`:

```
VITE_YOUTUBE_API_KEY=your_youtube_api_key
```

Optional (not currently used):
```
contact_form_webhook_url (set in siteData.ts if you want form submissions)
ga_measurement_id (set in siteData.ts for Google Analytics)
```

---

## Publishing Workflow

1. **Add a post** in `src/content/posts/`, or edit other content in `src/data/siteData.ts`
2. **Commit & push** to GitHub
3. **Vercel auto-deploys** from main branch

Alternative (visual editing):
1. Open project in Lovable
2. Make changes visually
3. Lovable commits to GitHub → Vercel deploys

---

## Local Development

```bash
npm install
npm run dev
```

Build for production:
```bash
npm run build
```

Output directory: `dist/`

---

## Tech Stack

- **React 18** + TypeScript
- **Vite** (build tool)
- **Tailwind CSS** (styling)
- **shadcn/ui** (components)
- **Lucide React** (icons)
- **date-fns** (date formatting)
- **React Router** (navigation)

---

## Contact

Email: stevenchranowski3@gmail.com

Built with [Lovable](https://lovable.dev) + [Claude Code](https://claude.ai/code)
