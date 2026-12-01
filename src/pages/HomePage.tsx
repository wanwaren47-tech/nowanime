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
import { useTrendingAnime } from "@/hooks/useAnimeContent";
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
  { label: "Action", slug: "action" },
  { label: "Adventure", slug: "adventure" },
  { label: "Romance", slug: "romance" },
  { label: "Comedy", slug: "comedy" },
  { label: "Fantasy", slug: "fantasy" },
  { label: "Isekai", slug: "isekai" },
  { label: "Horror", slug: "horror" },
  { label: "Supernatural", slug: "supernatural" },
  { label: "Thriller", slug: "thriller" },
  { label: "School", slug: "school" },
  { label: "Slice of Life", slug: "slice-of-life" },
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
  const [recentSearches, setRecentSearches] = useState(getRecentSearches);
  const searchQueries = useQueries({
    queries: recentSearches.slice(0, 3).map((query) => ({
      queryKey: ["anime", "homepage-search", query],
      queryFn: async () =>
        (await fetchList(`/search/tv?query=${encodeURIComponent(query)}&include_adult=false`, "tv")).filter(isAnime),
      staleTime: 1000 * 60 * 15,
    })),
  });

  useEffect(() => {
    const refresh = () => setRecentSearches(getRecentSearches());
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

  const preferredGenreId = useMemo(() => {
    const counts = new Map<number, number>();
    searchedItems.forEach((item) => {
      item.genre_ids?.forEach((genreId) => {
        if (ANIME_GENRES[genreId]) counts.set(genreId, (counts.get(genreId) || 0) + 1);
      });
    });
    return [...counts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
  }, [searchedItems]);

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

      <InlineAdRow count={4} />

      {recentSearches.length > 0 && (
        <TmdbRow
          title={`Because You Searched For ${recentSearches[0]}`}
          items={searchedItems}
          isLoading={searchQueries.some((query) => query.isLoading)}
          type="tv"
          viewAll={`/search?q=${encodeURIComponent(recentSearches[0])}`}
        />
      )}

      <TmdbRow
        title={preferredGenreId ? `Trending in ${ANIME_GENRES[preferredGenreId]}` : "Trending in Your Interests"}
        items={trendingInInterests.data}
        isLoading={trendingInInterests.isLoading}
        type="tv"
        viewAll="/trending"
        ranked
      />

      <TmdbContinueRow />

      <section aria-labelledby="new-episodes-heading" className="mb-6 md:mb-8">
        <h2 id="new-episodes-heading" className="mb-3 px-[4%] text-lg font-semibold text-foreground sm:text-xl">
          New Episodes for You
        </h2>
        <div className="flex snap-x snap-proximity gap-2.5 overflow-x-auto px-[4%] pb-2 scrollbar-hide sm:gap-4">
          {newEpisodes.isLoading
            ? Array.from({ length: 6 }).map((_, index) => (
                <div key={index} className="aspect-[2/3] w-[104px] shrink-0 animate-pulse rounded-xl bg-card sm:w-[124px] md:w-[146px]" />
              ))
            : newEpisodes.data?.map((item) => (
                <div key={item.id} className="w-[104px] shrink-0 snap-start sm:w-[124px] md:w-[146px]">
                  <TmdbCard item={item} type="tv" />
                  <p className="mt-1 truncate text-[10px] font-medium text-primary sm:text-xs">
                    NEW · S{item.season_number} E{item.episode_number}
                  </p>
                  <p className="truncate text-[10px] text-muted-foreground" title={item.episode_name}>{item.episode_name}</p>
                </div>
              ))}
        </div>
      </section>

      <InlineAdRow count={4} />

      {recentSearches.length > 0 && (
        <TmdbRow title="More Like What You Love" items={similarAnime.data} isLoading={similarAnime.isLoading} type="tv" />
      )}

      {recentSearches.length > 0 && (
        <section className="mb-7 px-[4%]">
          <div className="mb-3 flex items-center justify-between gap-3">
            <h2 className="flex items-center gap-2 text-lg font-semibold text-foreground sm:text-xl">
              <Search className="h-4 w-4 text-primary" /> Your Recent Searches
            </h2>
            <button
              type="button"
              onClick={() => {
                clearLocalHistory();
                setRecentSearches([]);
              }}
              className="inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-md px-2 text-xs font-medium text-muted-foreground transition hover:bg-secondary hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <Trash2 className="h-3.5 w-3.5" /> Clear history
            </button>
          </div>
          <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide">
            {recentSearches.map((query) => (
              <Link
                key={query}
                to={`/search?q=${encodeURIComponent(query)}`}
                className="inline-flex min-h-10 shrink-0 items-center gap-2 rounded-md border border-border bg-card px-3 text-sm text-foreground transition hover:border-primary/50 hover:bg-secondary"
              >
                <Clock3 className="h-3.5 w-3.5 text-muted-foreground" /> {query}
              </Link>
            ))}
          </div>
        </section>
      )}

      <TmdbRow title="Hidden Gems for You" items={hiddenGems.data} isLoading={hiddenGems.isLoading} type="tv" />

      <TmdbRow title="NowAnime Picks" items={nowAnimePicks.data} isLoading={nowAnimePicks.isLoading} type="tv" ranked />

      <TmdbRow
        title={preferredGenreId ? `Top Picks For You · ${ANIME_GENRES[preferredGenreId]}` : "Top Picks For You"}
        items={topPicksForYou.data}
        isLoading={topPicksForYou.isLoading}
        type="tv"
        ranked
      />

      {recentSearches.length > 0 && (
        <TmdbRow
          title="More For You"
          items={moreForYouItems}
          isLoading={recommendationsBySearch.some((query) => query.isLoading)}
          type="tv"
        />
      )}

      <InlineAdRow count={4} />

      <TmdbRow title="Popular This Week" items={trending.data} isLoading={trending.isLoading} type="tv" viewAll="/trending" ranked />
      <TmdbRow title="Recently Added" items={recentlyAdded.data} isLoading={recentlyAdded.isLoading} type="tv" viewAll="/anime" />

      <section aria-labelledby="explore-genres" className="mb-8">
        <h2 id="explore-genres" className="mb-3 px-[4%] text-lg font-semibold text-foreground sm:text-xl">Explore by Genre</h2>
        <div className="grid grid-cols-2 gap-2 px-[4%] sm:grid-cols-3 lg:grid-cols-4">
          {GENRES.map(({ label, slug }, index) => (
            <Link
              key={slug}
              to={`/genre/${slug}`}
              className="flex min-h-14 items-center justify-between rounded-md border border-border/70 bg-card/70 px-3 text-sm font-medium text-foreground transition hover:border-primary/50 hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:min-h-16 sm:px-4"
            >
              <span>{label}</span>
              <span className="font-serif text-xl text-primary/70">{String(index + 1).padStart(2, "0")}</span>
            </Link>
          ))}
        </div>
      </section>
    </AppLayout>
  );
};

export default HomePage;
