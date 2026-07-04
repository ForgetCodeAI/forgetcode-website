import { useMemo, useState } from "react";
import {
  CATALOG,
  FEATURED_ID,
  DEFAULT_WATCH_ID,
  DEFAULT_ARTICLE_ID,
  DEFAULT_PRESENTATION_ID,
} from "./data";
import type { CatalogItem, Theme, View } from "./types";
import Header from "./components/Header";
import Footer from "./components/Footer";
import Home from "./components/Home";
import Watch from "./components/Watch";
import Article from "./components/Article";
import Presentation from "./components/Presentation";

// Default props mirroring the prototype's editor controls.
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

  // Monochrome accent: chrome elements (buttons, underlines, badges) use the
  // theme's own text color, so they invert cleanly between light and dark.
  const primary = "var(--text)";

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
      {showChrome && <Header isDark={theme === "dark"} toggleTheme={toggleTheme} goHome={goHome} />}

      {view === "home" && <Home featured={featured} onOpen={openItem} />}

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
        <Presentation key={presItem.id} item={presItem} goHome={goHome} />
      )}

      {showChrome && <Footer />}
    </div>
  );
}
