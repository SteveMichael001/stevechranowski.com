import { createRoot } from "react-dom/client";
import { useEffect, useRef } from "react";
import { format } from "date-fns";
import "@fontsource-variable/geist";
import "@fontsource-variable/geist-mono";
import "@fontsource-variable/atkinson-hyperlegible-next";
import "@fontsource-variable/archivo/wdth.css";
import "./mocks.css";
import grid from "./portrait-grid.json";
import { blogPosts } from "@/data/posts";
import { siteConfig, projects } from "@/data/siteData";
import portrait from "@/assets/portrait.png";

const posts = [...blogPosts].sort((a, b) => +new Date(b.date) - +new Date(a.date));
const art = posts.find((p) => p.featured_image)!;
const day = (d: string) => format(new Date(d), "MMM d, yyyy");
const by = (id: string) => projects.find((p) => p.slug === id)!;
const rvo = by("rvo"), nm = by("nevermiss"), sh = by("shindig");
const clean = (s: string) => s.replace(" — anyone", ", and anyone").replace("family—now", "family. Now");
const status: Record<string, string> = { rvo: "In progress", nevermiss: "Early access", shindig: "Live events" };
const bio = siteConfig.about_text.split("\n\n");
const playlist = "https://www.youtube.com/playlist?list=PLFRRQCWz9XkBc-oeOwBak5NulA0wpXt1y";

const Nav = () => (
  <header className="nav">
    <a href="#top" className="name">Steve Chranowski</a>
    <nav><a href="#writing">Writing</a><a href="#projects">Projects</a><a href="#about">About</a></nav>
  </header>
);
const Links = () => (
  <>{siteConfig.social_links.filter((l) => l.name !== "Spotify").map((l) => <a key={l.name} href={l.url}>{l.name}</a>)}</>
);

const WORDS = "doingthingsshamelesslysharingthem";
const Face = () => {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current!;
    const draw = () => {
      const dpr = Math.min(devicePixelRatio, 2), w = c.clientWidth, h = c.clientHeight;
      c.width = w * dpr; c.height = h * dpr;
      const x = c.getContext("2d")!; x.scale(dpr, dpr);
      const cw = w / grid.cols, ch = h / grid.rows.length;
      x.font = `600 ${ch * 1.08}px "Geist Mono Variable", monospace`;
      x.textAlign = "center"; x.textBaseline = "middle"; x.fillStyle = "#f3efe6";
      let n = 0;
      grid.rows.forEach((r, j) => [...r].forEach((k, i) => {
        const v = (k.charCodeAt(0) - 48) / 42, g = WORDS[n++ % WORDS.length];
        if (v < 0.05) return;
        x.globalAlpha = Math.min(1, 0.06 + Math.pow(v, 1.15) * 0.95);
        x.fillText(g, (i + 0.5) * cw, (j + 0.5) * ch);
      }));
    };
    document.fonts.load('600 12px "Geist Mono Variable"').then(draw);
    addEventListener("resize", draw); return () => removeEventListener("resize", draw);
  }, []);
  return <canvas ref={ref} role="img" aria-label="Portrait of Steve Chranowski made of the words in the headline" />;
};

const One = () => (
  <div className="m1" id="top">
    <div className="hero">
      <Nav />
      <Face />
      <div className="say">
        <h1>Doing things.<br />Shamelessly sharing&nbsp;them.</h1>
        <p>Short notes, experiments, and an occasional musing by Steve Chranowski</p>
        <a className="btn" href="#writing">Read latest</a>
      </div>
    </div>
    <section id="about" className="split"><h2>Who I am</h2><div className="bio">{bio.map((b) => <p key={b}>{b}</p>)}</div></section>
    <section id="writing">
      <h2>Writing</h2><p className="sub">Essays, notes, profiles, research</p>
      <a className="lead" href="#">
        <img src={art.featured_image} alt="" />
        <div><h3>{art.title}</h3><p>{clean(art.excerpt)}</p><p className="meta">{art.category}, {day(art.date)}</p></div>
      </a>
      <ul>{posts.filter((p) => p !== art).map((p) => (
        <li key={p.slug}><a href="#"><h3>{p.title}</h3><p className="meta">{p.category}, {day(p.date)}</p></a></li>))}</ul>
    </section>
    <section id="projects">
      <h2>Projects</h2><p className="sub">Things I'm building. Experiments worth sharing.</p>
      <div className="two">{[rvo, nm].map((p) => (
        <article key={p.id}><img src={p.image} alt="" /><div className="cap"><h3>{p.title}</h3><p>{clean(p.excerpt)}</p><p className="meta">{status[p.slug]}</p></div></article>))}</div>
      <article>
        <div className="posters">{sh.images!.map((s) => <img key={s} src={s} alt="" />)}</div>
        <div className="cap"><h3>{sh.title}</h3><p>{sh.excerpt}</p><p className="meta">{status.shindig}</p></div>
      </article>
    </section>
    <section className="split"><h2>Now watching</h2><div className="bio"><p>Cool content I've been watching on YouTube.</p><a className="btn dark" href={playlist}>View the playlist</a></div></section>
    <footer><p>Let's build something.</p><div><Links /></div></footer>
  </div>
);

const Two = () => (
  <div className="m2" id="top">
    <header><img src={portrait} alt="Steve Chranowski" />
      <div><h1>Doing things. Shamelessly sharing them.</h1>
        <p>Short notes, experiments, and an occasional musing by Steve Chranowski</p></div></header>
    <section id="writing"><h2>Writing</h2><ul>{posts.map((p) => (
      <li key={p.slug}><time>{day(p.date)}</time><a href="#">{p.title}</a></li>))}</ul></section>
    <section id="projects"><h2>Projects</h2><ul>{[rvo, nm, sh].map((p) => (
      <li key={p.id}><time>{status[p.slug]}</time><div>{p.link ? <a href="#">{p.title}</a> : p.title}<p>{clean(p.excerpt)}</p></div></li>))}</ul></section>
    <section id="about"><h2>About</h2><div className="bio">{bio.map((b) => <p key={b}>{b}</p>)}</div></section>
    <section><h2>Elsewhere</h2><div className="else"><Links /><a href={playlist}>What I'm watching</a></div></section>
  </div>
);

const Pic = ({ src, t, s, c }: { src: string; t: string; s: string; c: string }) => (
  <a href="#" className={`pic ${c}`}><img src={src} alt="" /><span><b>{t}</b>{s}</span></a>
);
const Three = () => (
  <div className="m3" id="top">
    <Nav />
    <h1>Doing things. Shamelessly sharing&nbsp;them.</h1>
    <div className="wall">
      <Pic c="a" src={art.featured_image!} t={art.title} s={`${art.category}, ${day(art.date)}`} />
      <Pic c="b" src={sh.images![2]} t={sh.title} s="Session 003, listening party" />
      <Pic c="c" src={sh.images![1]} t={sh.title} s="Session 002" />
      <Pic c="d" src={nm.image!} t={nm.title} s="AI voicemail for contractors" />
      <Pic c="e" src={sh.images![4]} t={sh.title} s="Intentions" />
      <Pic c="f" src={sh.images![3]} t={sh.title} s="Sunset Session" />
      <Pic c="g" src={rvo.image!} t={rvo.title} s="Automated shipping invoice audit platform" />
      <Pic c="h" src={sh.images![0]} t={sh.title} s="Session 001" />
    </div>
    <div className="low">
      <section id="writing"><h2>Writing</h2><ul>{posts.map((p) => (
        <li key={p.slug}><a href="#">{p.title}</a><p>{p.category}, {day(p.date)}</p></li>))}</ul></section>
      <section id="about"><h2>About</h2><img src={portrait} alt="Steve Chranowski" />{bio.map((b) => <p key={b}>{b}</p>)}
        <div className="else"><Links /><a href={playlist}>What I'm watching</a></div></section>
    </div>
  </div>
);
const v = new URLSearchParams(location.search).get("v");
createRoot(document.getElementById("root")!).render(v === "1" ? <One /> : v === "2" ? <Two /> : <Three />);
