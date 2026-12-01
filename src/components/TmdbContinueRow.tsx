import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Play } from "lucide-react";
import { img } from "@/lib/tmdb";
import { HISTORY_CHANGE_EVENT } from "@/lib/recentSearches";

interface ContinueItem {
  id: number;
  type: "movie" | "tv";
  title: string;
  poster_path: string | null;
  backdrop_path?: string | null;
  progress?: number; // 0..100
  season?: number;
  episode?: number;
  updatedAt: number;
}

const STORAGE_KEY = "bb-continue-watching";

export const recordContinue = (item: Omit<ContinueItem, "updatedAt">) => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const list: ContinueItem[] = raw ? JSON.parse(raw) : [];
    const filtered = list.filter(
      i => !(i.id === item.id && i.type === item.type && i.season === item.season && i.episode === item.episode),
    );
    filtered.unshift({ ...item, updatedAt: Date.now() });
    localStorage.setItem(STORAGE_KEY, JSON.stringify(filtered.slice(0, 24)));
    window.dispatchEvent(new Event(HISTORY_CHANGE_EVENT));
  } catch {
    // ignore
  }
};

const TmdbContinueRow = () => {
  const [items, setItems] = useState<ContinueItem[]>([]);

  useEffect(() => {
    const refresh = () => {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        setItems(raw ? JSON.parse(raw) : []);
      } catch {
        setItems([]);
      }
    };

    refresh();
    window.addEventListener("storage", refresh);
    window.addEventListener("focus", refresh);
    window.addEventListener(HISTORY_CHANGE_EVENT, refresh);
    return () => {
      window.removeEventListener("storage", refresh);
      window.removeEventListener("focus", refresh);
      window.removeEventListener(HISTORY_CHANGE_EVENT, refresh);
    };
  }, []);

  if (items.length === 0) return null;

  return (
    <section className="mb-7 md:mb-9">
      <h2 className="mb-3 px-[4%] text-lg font-bold text-foreground sm:text-xl md:text-2xl">Continue Watching</h2>
      <div className="flex gap-3 px-[4%] pb-3 overflow-x-auto scrollbar-hide md:gap-5">
        {items.map(it => {
          const watchTo =
            it.type === "tv"
              ? `/watch/tv/${it.id}/${it.season ?? 1}/${it.episode ?? 1}`
              : `/watch/movie/${it.id}`;
          const poster = img(it.poster_path, "w500") || "/placeholder.svg";
          return (
            <Link
              key={`${it.type}-${it.id}-${it.season}-${it.episode}`}
              to={watchTo}
              className="group w-[190px] flex-shrink-0 sm:w-[210px] md:w-[230px]"
            >
              <div className="aspect-video rounded-lg overflow-hidden relative bg-card">
                <img src={poster} alt={it.title} className="w-full h-full object-cover" loading="lazy" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/85 to-transparent flex items-end justify-center pb-3">
                  <div className="w-10 h-10 rounded-full bg-white/25 backdrop-blur-sm flex items-center justify-center group-hover:scale-110 transition-transform">
                    <Play className="w-4 h-4 text-white fill-white ml-0.5" />
                  </div>
                </div>
                {typeof it.progress === "number" && (
                  <div className="absolute bottom-0 inset-x-0 h-1 bg-black/40">
                    <div className="h-full" style={{ width: `${it.progress}%`, background: "hsl(var(--primary))" }} />
                  </div>
                )}
              </div>
              <p className="mt-2 line-clamp-1 text-[12px] font-semibold text-foreground md:text-[13px]">{it.title}</p>
              {it.type === "tv" && (
                <p className="text-[11px] text-muted-foreground">S{it.season} · E{it.episode}</p>
              )}
            </Link>
          );
        })}
      </div>
    </section>
  );
};

export default TmdbContinueRow;
