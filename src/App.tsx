import { useMemo, useState } from "react";
import {
  ACCENT_MAP,
  CATALOG,
  TOPICS,
  FEATURED_ID,
  DEFAULT_WATCH_ID,
  DEFAULT_ARTICLE_ID,
  DEFAULT_PRESENTATION_ID,
} from "./data";
import type { Accent, CatalogItem, FilterKey, Theme, View } from "./types";
import Header from "./components/Header";
import Footer from "./components/Footer";
import Home from "./components/Home";
import Watch from "./components/Watch";
import Article from "./components/Article";
import Presentation from "./components/Presentation";

// Default props mirroring the prototype's editor controls.
const ACCENT: Accent = "purple";
const START_THEME: Theme = "dark";
const SHOW_MATH = true;

const isVid = (v: CatalogItem) => !v.type || v.type === "video";

export default function App() {
  const [theme, setTheme] = useState<Theme>(START_THEME);
  const [view, setView] = useState<View>("home");
  const [currentId, setCurrentId] = useState(DEFAULT_WATCH_ID);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentArticleId, setCurrentArticleId] = useState(DEFAULT_ARTICLE_ID);
  const [presId, setPresId] = useState(DEFAULT_PRESENTATION_ID);
  const [filter, setFilter] = useState<FilterKey>("all");

  const primary = ACCENT_MAP[ACCENT] ?? "";

  const byId = useMemo(() => {
    const m: Record<string, CatalogItem> = {};
    CATALOG.forEach((v) => (m[v.id] = v));
    return m;
  }, []);

  const current = byId[currentId] ?? CATALOG.find(isVid) ?? CATALOG[0];
  const articleItem = byId[currentArticleId] ?? byId[DEFAULT_ARTICLE_ID] ?? CATALOG[0];
  const presItem = byId[presId] ?? CATALOG.find((v) => v.type === "presentation") ?? CATALOG[0];
  const related = CATALOG.filter((v) => v.id !== current.id && isVid(v)).slice(0, 5);
  const featured = byId[FEATURED_ID] ?? CATALOG[0];

  const gridVideos = useMemo(() => {
    let grid = CATALOG.filter((v) => v.id !== FEATURED_ID);
    if (filter === "video") grid = grid.filter(isVid);
    else if (filter === "article") grid = grid.filter((v) => v.type === "article");
    else if (filter === "presentation") grid = grid.filter((v) => v.type === "presentation");
    return grid;
  }, [filter]);

  const goHome = () => {
    setView("home");
    window.scrollTo(0, 0);
  };

  const openItem = (v: CatalogItem) => {
    if (v.type === "article") {
      setCurrentArticleId(v.id);
      setView("article");
    } else if (v.type === "presentation") {
      setPresId(v.id);
      setView("presentation");
    } else {
      setCurrentId(v.id);
      setIsPlaying(false);
      setView("watch");
    }
    window.scrollTo(0, 0);
  };

  const watchFeatured = () => {
    setCurrentId(FEATURED_ID);
    setIsPlaying(false);
    setView("watch");
    window.scrollTo(0, 0);
  };

  const toggleTheme = () => setTheme((t) => (t === "dark" ? "light" : "dark"));

  const showChrome = view !== "presentation";

  return (
    <div
      data-sx-theme={theme}
      style={
        {
          "--primary": primary,
          background: "var(--bg)",
          color: "var(--text)",
          fontFamily: "'IBM Plex Sans', system-ui, sans-serif",
          minHeight: "100vh",
          WebkitFontSmoothing: "antialiased",
        } as React.CSSProperties
      }
    >
      {showChrome && (
        <Header isDark={theme === "dark"} primary={primary} toggleTheme={toggleTheme} goHome={goHome} />
      )}

      {view === "home" && (
        <Home
          featured={featured}
          gridVideos={gridVideos}
          topics={TOPICS}
          filter={filter}
          setFilter={setFilter}
          onOpen={openItem}
          watchFeatured={watchFeatured}
        />
      )}

      {view === "watch" && (
        <Watch
          current={current}
          related={related}
          isPlaying={isPlaying}
          showMath={SHOW_MATH}
          play={() => setIsPlaying(true)}
          togglePlay={() => setIsPlaying((p) => !p)}
          onOpen={openItem}
          goHome={goHome}
        />
      )}

      {view === "article" && <Article key={articleItem.id} item={articleItem} goHome={goHome} />}

      {view === "presentation" && (
        <Presentation key={presItem.id} item={presItem} primary={primary} goHome={goHome} />
      )}

      {showChrome && <Footer />}
    </div>
  );
}
