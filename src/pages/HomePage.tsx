import { useEffect, useMemo, useState } from "react";
import { useQueries, useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { Clock3, Search, Trash2 } from "lucide-react";
import AppLayout from "@/components/AppLayout";
import SEO from "@/components/SEO";
import TmdbHero from "@/components/TmdbHero";
import TmdbRow from "@/components/TmdbRow";
import TmdbContinueRow from "@/components/TmdbContinueRow";
import InlineAdRow from "@/components/InlineAdRow";
import { fetchList, tmdb, tvRecommendations, type TmdbItem } from "@/lib/tmdb";
import TmdbCard from "@/components/TmdbCard";
import { usePopularAnime, useTopRatedAnime, useTrendingAnime } from "@/hooks/useAnimeContent";
import { clearLocalHistory, getRecentSearches, HISTORY_CHANGE_EVENT } from "@/lib/recentSearches";

// Discover anime with custom params (TMDB).
const animeDiscover = (extra: Record<string, string> = {}) => {
  const qs = new URLSearchParams({
    sort_by: "popularity.desc",
    with_genres: "16",
    with_original_language: "ja",
    include_adult: "false",
    ...extra,
  });
  return fetchList(`/discover/tv?${qs.toString()}`, "tv");
};

const GENRES = [
  { title: "Action & Adventure", params: { with_genres: "16,10759" } },
  { title: "Romance", params: { with_genres: "16,10749" } },
  { title: "Comedy", params: { with_genres: "16,35" } },
  { title: "Fantasy", params: { with_genres: "16,10765" } },
  { title: "Isekai", params: { with_keywords: "246716" } },
  { title: "Supernatural", params: { with_keywords: "6152" } },
  { title: "Thriller & Mystery", params: { with_genres: "16,9648" } },
  { title: "Horror", params: { with_keywords: "10292" } },
  { title: "Sci-Fi & Mecha", params: { with_keywords: "4344" } },
  { title: "Slice of Life & School", params: { with_keywords: "210024,6270" } },
  { title: "Sports", params: { with_keywords: "6075" } },
  { title: "Drama", params: { with_genres: "16,18" } },
];

const ANIME_GENRES: Record<number, string> = {
  10759: "Action & Adventure",
  10765: "Fantasy",
  10749: "Romance",
  35: "Comedy",
  18: "Drama",
  9648: "Mystery",
  80: "Crime",
};

const isAnime = (item: TmdbItem) =>
  item.genre_ids?.includes(16) && (item.original_language === "ja" || !item.original_language);

interface NewEpisodeItem extends TmdbItem {
  episode_number: number;
  season_number: number;
  episode_name: string;
}

const HomePage = () => {
  const trending = useTrendingAnime();
  const popular = usePopularAnime();
  const topRated = useTopRatedAnime();
  const [recentSearches, setRecentSearches] = useState(getRecentSearches);
  const [hasViewingHistory, setHasViewingHistory] = useState(() => {
    try {
      return Boolean(localStorage.getItem("bb-continue-watching") || localStorage.getItem("continue_watching"));
    } catch {
      return false;
    }
  });
  const searchQueries = useQueries({
    queries: recentSearches.slice(0, 3).map((query) => ({
      queryKey: ["anime", "homepage-search", query],
      queryFn: async () =>
        (await fetchList(`/search/tv?query=${encodeURIComponent(query)}&include_adult=false`, "tv")).filter(isAnime),
      staleTime: 1000 * 60 * 15,
    })),
  });

  useEffect(() => {
    const refresh = () => {
      setRecentSearches(getRecentSearches());
      try {
        setHasViewingHistory(Boolean(localStorage.getItem("bb-continue-watching") || localStorage.getItem("continue_watching")));
      } catch {
        setHasViewingHistory(false);
      }
    };
    window.addEventListener("storage", refresh);
    window.addEventListener(HISTORY_CHANGE_EVENT, refresh);
    return () => {
      window.removeEventListener("storage", refresh);
      window.removeEventListener(HISTORY_CHANGE_EVENT, refresh);
    };
  }, []);

  const searchedItems = useMemo(() => {
    const unique = new Map<number, TmdbItem>();
    searchQueries.forEach((query) => {
      query.data?.forEach((item) => unique.set(item.id, item));
    });
    return Array.from(unique.values());
  }, [searchQueries]);

  const genreCollections = useQueries({
    queries: GENRES.map((genre) => ({
      queryKey: ["anime", "homepage-genre", genre.title],
      queryFn: () => {
        const params = new URLSearchParams({
          sort_by: "popularity.desc",
          with_genres: "16",
          with_original_language: "ja",
          include_adult: "false",
          ...genre.params,
        });
        return fetchList(`/discover/tv?${params.toString()}`, "tv");
      },
      staleTime: 1000 * 60 * 30,
    })),
  });

  const preferredGenreId = useMemo(() => {
    const counts = new Map<number, number>();
    searchedItems.forEach((item) => {
      item.genre_ids?.forEach((genreId) => {
        if (ANIME_GENRES[genreId]) counts.set(genreId, (counts.get(genreId) || 0) + 1);
      });
    });
    return [...counts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
  }, [searchedItems]);

  const mostWatched = useQuery({
    queryKey: ["anime", "homepage-most-watched"],
    queryFn: () => animeDiscover({ sort_by: "popularity.desc", "vote_count.gte": "500" }),
    staleTime: 1000 * 60 * 30,
  });

  const trendingInInterests = useQuery({
    queryKey: ["anime", "homepage-interests", preferredGenreId],
    queryFn: () => animeDiscover({ with_genres: preferredGenreId ? `16,${preferredGenreId}` : "16" }),
    staleTime: 1000 * 60 * 30,
  });
  const newEpisodes = useQuery({
    queryKey: ["anime", "homepage-new-episodes", preferredGenreId],
    queryFn: async () => {
      const response = await tmdb<{
        results: Array<TmdbItem & {
          name?: string;
          last_episode_to_air?: { episode_number?: number; season_number?: number; name?: string } | null;
        }>;
      }>("/tv/on_the_air");

      return response.results
        .filter((item) =>
          item.genre_ids?.includes(16) &&
          item.original_language === "ja" &&
          item.last_episode_to_air?.episode_number !== undefined &&
          (!preferredGenreId || item.genre_ids.includes(preferredGenreId)),
        )
        .map((item): NewEpisodeItem => ({
          ...item,
          title: item.name || item.title,
          media_type: "tv",
          episode_number: item.last_episode_to_air!.episode_number!,
          season_number: item.last_episode_to_air!.season_number || 1,
          episode_name: item.last_episode_to_air!.name || "New episode",
        }));
    },
    staleTime: 1000 * 60 * 30,
  });
  const similarAnime = useQuery({
    queryKey: ["anime", "homepage-similar", searchedItems[0]?.id],
    queryFn: async () => (await tvRecommendations(searchedItems[0].id)).filter(isAnime),
    enabled: searchedItems.length > 0,
    staleTime: 1000 * 60 * 30,
  });
  const recommendationsBySearch = useQueries({
    queries: searchedItems.slice(0, 3).map((item) => ({
      queryKey: ["anime", "homepage-recommendations", item.id],
      queryFn: async () => (await tvRecommendations(item.id)).filter(isAnime),
      staleTime: 1000 * 60 * 30,
    })),
  });
  const moreForYouItems = useMemo(() => {
    const excludedIds = new Set(searchedItems.map((item) => item.id));
    const unique = new Map<number, TmdbItem>();
    recommendationsBySearch.forEach((query) => {
      query.data?.forEach((item) => {
        if (!excludedIds.has(item.id)) unique.set(item.id, item);
      });
    });
    return Array.from(unique.values());
  }, [recommendationsBySearch, searchedItems]);
  const nowAnimePicks = useQuery({
    queryKey: ["anime", "homepage-editor-picks"],
    queryFn: () => animeDiscover({
      sort_by: "vote_average.desc",
      "vote_average.gte": "7.5",
      "vote_count.gte": "500",
    }),
    staleTime: 1000 * 60 * 30,
  });
  const topPicksForYou = useQuery({
    queryKey: ["anime", "homepage-top-picks", preferredGenreId],
    queryFn: () => animeDiscover({
      sort_by: "vote_average.desc",
      "vote_average.gte": "7.0",
      "vote_count.gte": "100",
      ...(preferredGenreId ? { with_genres: `16,${preferredGenreId}` } : {}),
    }),
    staleTime: 1000 * 60 * 30,
  });
  const hiddenGems = useQuery({
    queryKey: ["anime", "homepage-hidden-gems"],
    queryFn: () => animeDiscover({
      sort_by: "vote_average.desc",
      "vote_average.gte": "7.2",
      "vote_count.gte": "20",
      "vote_count.lte": "500",
    }),
    staleTime: 1000 * 60 * 30,
  });
  const recentlyAdded = useQuery({
    queryKey: ["anime", "homepage-recently-added"],
    queryFn: () => animeDiscover({ sort_by: "first_air_date.desc" }),
    staleTime: 1000 * 60 * 30,
  });

  const heroItem = trending.data?.[0];

  return (
    <AppLayout>
      <SEO
        title="NowAnime — Watch Anime Free"
        description="Stream and download subbed & dubbed anime in HD. Trending, seasonal, and classic anime series and movies, always free."
      />

      <TmdbHero item={heroItem} type="tv" isLoading={trending.isLoading} />

      <TmdbContinueRow />
      <InlineAdRow count={4} />

      {/* Universal discovery */}
      <TmdbRow title="Trending Anime" items={trending.data} isLoading={trending.isLoading} type="tv" viewAll="/trending" ranked />
      <TmdbRow title="Popular Right Now" items={popular.data} isLoading={popular.isLoading} type="tv" viewAll="/anime" ranked />
      <TmdbRow title="Recently Added" items={recentlyAdded.data} isLoading={recentlyAdded.isLoading} type="tv" viewAll="/anime" />

      <InlineAdRow count={4} />

      <section aria-labelledby="new-episodes-heading" className="mb-7 md:mb-9">
        <h2 id="new-episodes-heading" className="mb-3 px-[4%] text-lg font-bold text-foreground sm:text-xl md:text-2xl">New Episodes</h2>
        <div className="flex snap-x snap-proximity gap-3 overflow-x-auto px-[4%] pb-3 scrollbar-hide md:gap-5">
          {newEpisodes.isLoading
            ? Array.from({ length: 6 }).map((_, index) => (
                <div key={index} className="aspect-[2/3] w-[112px] shrink-0 animate-pulse rounded-lg bg-card sm:w-[132px] md:w-[154px] lg:w-[172px]" />
              ))
            : (newEpisodes.data?.length ? newEpisodes.data : recentlyAdded.data)?.slice(0, 20).map((item) => (
                <div key={item.id} className="w-[112px] shrink-0 snap-start sm:w-[132px] md:w-[154px] lg:w-[172px]">
                  <TmdbCard item={item} type="tv" />
                  <p className="mt-1.5 truncate text-[11px] font-semibold text-primary">
                    {(item as NewEpisodeItem).episode_number
                      ? `NEW · S${(item as NewEpisodeItem).season_number} E${(item as NewEpisodeItem).episode_number}`
                      : "RECENT EPISODE"}
                  </p>
                </div>
              ))}
        </div>
      </section>

      <TmdbRow title="Top Rated Anime" items={topRated.data} isLoading={topRated.isLoading} type="tv" viewAll="/anime" ranked />
      <TmdbRow title="Most Watched" items={mostWatched.data} isLoading={mostWatched.isLoading} type="tv" ranked />
      <TmdbRow title="Hidden Gems" items={hiddenGems.data} isLoading={hiddenGems.isLoading} type="tv" />

      <InlineAdRow count={4} />

      {/* Made For You appears only after meaningful local activity. */}
      {hasViewingHistory || recentSearches.length > 0 ? (
        <section aria-labelledby="made-for-you" className="mb-7 border-y border-border/60 bg-card/20 py-7 md:mb-9 md:py-9">
          <div className="mb-4 flex items-center justify-between px-[4%]">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-primary">Personalized for you</p>
              <h2 id="made-for-you" className="mt-1 text-xl font-bold text-foreground md:text-2xl">Made For You</h2>
            </div>
            <button
              type="button"
              onClick={() => {
                clearLocalHistory();
                setRecentSearches([]);
                setHasViewingHistory(false);
              }}
              className="inline-flex min-h-10 items-center gap-2 rounded-md px-3 text-xs font-semibold text-muted-foreground transition hover:bg-secondary hover:text-foreground"
            >
              <Trash2 className="h-4 w-4" /> Clear history
            </button>
          </div>

          <TmdbRow
            title="Picked For You"
            items={topPicksForYou.data}
            isLoading={topPicksForYou.isLoading}
            type="tv"
            ranked
          />

          {recentSearches.length > 0 && (
            <TmdbRow
              title="Because You Searched For"
              items={searchedItems.length ? searchedItems : undefined}
              isLoading={searchQueries.some((query) => query.isLoading)}
              type="tv"
              viewAll={`/search?q=${encodeURIComponent(recentSearches[0])}`}
            />
          )}

          {similarAnime.data?.length ? (
            <TmdbRow title="More Like What You Love" items={similarAnime.data} isLoading={similarAnime.isLoading} type="tv" />
          ) : null}

          {preferredGenreId ? (
            <TmdbRow
              title="Your Anime Interests"
              items={trendingInInterests.data}
              isLoading={trendingInInterests.isLoading}
              type="tv"
              ranked
            />
          ) : null}

          {recentSearches.length > 0 && (
            <div className="px-[4%]">
              <div className="flex flex-wrap gap-2">
                {recentSearches.map((query) => (
                  <Link
                    key={query}
                    to={`/search?q=${encodeURIComponent(query)}`}
                    className="inline-flex min-h-10 items-center gap-2 rounded-md border border-border bg-card px-3 text-sm text-foreground transition hover:border-primary/50 hover:bg-secondary"
                  >
                    <Clock3 className="h-3.5 w-3.5 text-muted-foreground" /> {query}
                  </Link>
                ))}
              </div>
            </div>
          )}
        </section>
      ) : null}

      {/* Twelve genre collections */}
      {GENRES.map((genre, index) => (
        <div key={genre.title}>
          <TmdbRow
            title={genre.title}
            items={genreCollections[index]?.data}
            isLoading={genreCollections[index]?.isLoading}
            type="tv"
          />
          {(index === 3 || index === 8) && <InlineAdRow count={4} />}
        </div>
      ))}
    </AppLayout>
  );
};

export default HomePage;
