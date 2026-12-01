import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Play, Info, Star } from "lucide-react";
import { TmdbItem, img } from "@/lib/tmdb";
import { useTrendingAnime } from "@/hooks/useAnimeContent";

interface TmdbHeroProps {
  item?: TmdbItem;
  type?: "movie" | "tv";
  isLoading?: boolean;
}

const SLIDE_DURATION = 12000;

const GENRE_NAMES: Record<number, string> = {
  10759: "Action",
  10765: "Fantasy",
  10749: "Romance",
  35: "Comedy",
  18: "Drama",
  9648: "Mystery",
  80: "Crime",
};

const TmdbHero = ({ isLoading }: TmdbHeroProps) => {
  const { data } = useTrendingAnime();
  const slides = (data || []).slice(0, 5);
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (slides.length === 0) return;
    const timer = setInterval(() => setIndex((current) => (current + 1) % slides.length), SLIDE_DURATION);
    return () => clearInterval(timer);
  }, [index, slides.length]);

  if (isLoading || slides.length === 0) {
    return <div className="relative w-full h-[42vh] sm:h-[55vh] md:h-[72vh] bg-gradient-to-br from-card to-background animate-pulse" />;
  }

  const item = slides[index] as any;
  const backdrop = img(item.backdrop_path, "original") || img(item.poster_path, "original");
  const title = item.name || item.title;
  const year = (item.first_air_date || item.release_date || "").slice(0, 4);
  const genres = (item.genre_ids || []).map((id: number) => GENRE_NAMES[id]).filter(Boolean).slice(0, 2);

  return (
    <section aria-label="Featured anime" className="relative w-full h-[min(70svh,620px)] min-h-[430px] overflow-hidden sm:min-h-[500px]">
      <img
        key={item.id}
        src={backdrop}
        alt={title}
        width={1920}
        height={1080}
        fetchPriority="high"
        decoding="async"
        className="absolute inset-0 h-full w-full scale-105 object-cover"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-background via-background/45 to-transparent" />
      <div className="absolute inset-0 bg-gradient-to-r from-background/85 via-background/35 to-transparent" />

      <div className="absolute bottom-12 left-0 right-0 max-w-3xl px-5 sm:bottom-16 sm:px-[5%] md:bottom-20">
        <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-primary sm:text-xs">
          Featured anime · {index + 1} of {slides.length}
        </span>
        <h1 key={`t-${item.id}`} className="mt-2 text-3xl font-bold leading-tight text-foreground drop-shadow-2xl sm:text-4xl md:text-5xl">
          {title}
        </h1>
        <div className="mt-3 flex flex-wrap items-center gap-1.5 text-[10px] text-foreground/90 sm:text-xs">
          {item.vote_average > 0 && (
            <span className="inline-flex items-center gap-1 rounded-sm bg-surface-2 px-2 py-0.5 font-semibold">
              <Star className="w-3 h-3 text-primary fill-primary" /> {item.vote_average.toFixed(1)}
            </span>
          )}
          {genres.map((genre: string) => (
            <span key={genre} className="inline-flex items-center rounded-sm bg-surface-2 px-2 py-0.5">{genre}</span>
          ))}
          {year && <span className="inline-flex items-center rounded-sm bg-surface-2 px-2 py-0.5">{year}</span>}
        </div>
        <p className="mt-3 max-w-xl line-clamp-2 text-xs leading-relaxed text-foreground/80 sm:text-sm md:line-clamp-3 md:text-base">{item.overview}</p>

        <div className="mt-4 flex flex-wrap gap-2 sm:mt-5 sm:gap-3">
          <Link
            to={`/watch/tv/${item.id}/1/1`}
            className="inline-flex min-h-11 items-center gap-2 rounded-md px-5 py-2.5 text-sm font-semibold text-primary-foreground transition hover:brightness-110 active:scale-[0.98] sm:px-6"
            style={{ background: "var(--gradient-primary)", boxShadow: "var(--shadow-primary)" }}
          >
            <Play className="h-4 w-4 fill-current" /> Watch Now
          </Link>
          <Link
            to={`/tv/${item.id}`}
            className="inline-flex min-h-11 items-center gap-2 rounded-md border border-white/20 bg-black/25 px-5 py-2.5 text-sm font-semibold text-foreground backdrop-blur transition hover:bg-white/10 sm:px-6"
          >
            <Info className="h-4 w-4" /> More Details
          </Link>
        </div>
      </div>

      <div className="absolute bottom-3 left-1/2 z-10 flex -translate-x-1/2 gap-1.5">
        {slides.map((_, i) => (
          <button
            key={i}
            onClick={() => setIndex(i)}
            aria-label={`Slide ${i + 1}`}
            className={`h-1 rounded-full transition-all ${i === index ? "w-6 bg-primary" : "w-1.5 bg-white/40"}`}
          />
        ))}
      </div>
    </section>
  );
};

export default TmdbHero;
