import { useParams, Link, useNavigate } from "react-router-dom";
import { ArrowLeft, Download, Check, ChevronDown } from "lucide-react";
import { useEffect, useLayoutEffect, useState } from "react";
import UpNextOverlay from "@/components/player/UpNextOverlay";
import { getNextEpisode, getAutoplayEnabled } from "@/lib/autoplay";
import MoviePlayer from "@/components/MoviePlayer";
import SEO from "@/components/SEO";
import InlineAdRow from "@/components/InlineAdRow";
import TmdbRow from "@/components/TmdbRow";
import Footer from "@/components/Footer";
import PageBannerAd from "@/components/PageBannerAd";
import WatchAdSidebar from "@/components/WatchAdSidebar";
import { useTvDetail, useTvSeason, useTvExternalIds } from "@/hooks/useTmdb";
import { useTrendingAnime, usePopularAnime, useTopRatedAnime } from "@/hooks/useAnimeContent";
import { img, type TmdbItem } from "@/lib/tmdb";
import { recordContinue } from "@/components/TmdbContinueRow";

interface TvSeasonSummary {
  id: number;
  season_number: number;
}

interface TvEpisode {
  id: number;
  episode_number: number;
  name?: string | null;
  still_path?: string | null;
  runtime?: number | null;
}

interface CastMember {
  credit_id?: string;
  id: number;
  name: string;
  profile_path: string | null;
}

const TvWatchPage = () => {
  const { tmdbId, season, episode } = useParams<{ tmdbId: string; season: string; episode: string }>();
  const navigate = useNavigate();
  const { data } = useTvDetail(tmdbId);
  const seasonNum = Number(season || 1);
  const episodeNum = Number(episode || 1);
  const [activeSeason, setActiveSeason] = useState<number>(seasonNum);
  useEffect(() => setActiveSeason(seasonNum), [seasonNum]);
  const seasonQuery = useTvSeason(tmdbId, activeSeason);
  const seasons = ((data?.seasons || []) as TvSeasonSummary[]).filter((s) => s.season_number > 0);
  const cast = ((data?.credits?.cast || []) as CastMember[]).slice(0, 15);
  const episodes = (seasonQuery.data?.episodes || []) as TvEpisode[];
  const trending = useTrendingAnime();
  const popular = usePopularAnime();
  const topRated = useTopRatedAnime();
  const ext = useTvExternalIds(tmdbId);

  useLayoutEffect(() => { window.scrollTo(0, 0); }, []);

  useEffect(() => {
    if (data) {
      recordContinue({
        id: data.id, type: "tv", title: data.name,
        poster_path: data.poster_path, backdrop_path: data.backdrop_path,
        season: seasonNum, episode: episodeNum, progress: 5,
      });
    }
  }, [data, seasonNum, episodeNum]);

  const upNextList: TmdbItem[] = (trending.data || []).slice(0, 15);
  const [upNext, setUpNext] = useState<{ season: number; episode: number } | null>(null);

  const handleEnded = async () => {
    if (!getAutoplayEnabled()) return;
    const nx = await getNextEpisode(tmdbId || "", seasonNum, episodeNum);
    if (nx) setUpNext({ season: nx.season, episode: nx.episode });
  };
  const goNext = async () => {
    if (upNext) {
      navigate(`/watch/tv/${tmdbId}/${upNext.season}/${upNext.episode}`);
      return;
    }
    const nx = await getNextEpisode(tmdbId || "", seasonNum, episodeNum);
    if (nx) navigate(`/watch/tv/${tmdbId}/${nx.season}/${nx.episode}`);
  };
  const goPrev = () => {
    if (episodeNum > 1) navigate(`/watch/tv/${tmdbId}/${seasonNum}/${episodeNum - 1}`);
  };

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <SEO
        title={data ? `${data.name} S${seasonNum}E${episodeNum} – NowAnime` : "Watch Anime – NowAnime"}
        description={data?.overview?.slice(0, 160) || "Stream anime episodes in HD on NowAnime."}
        type="video.episode"
      />
      <div className="flex-1 max-w-[1480px] mx-auto w-full">
        <header className="sticky top-0 z-30 flex items-center gap-3 px-4 h-12 bg-background/95 backdrop-blur border-b border-border">
          <Link to={tmdbId ? `/tv/${tmdbId}` : "/home"} className="p-1.5 -ml-1 rounded-full hover:bg-white/10">
            <ArrowLeft className="w-4 h-4 text-foreground" />
          </Link>
          <h1 className="text-[13px] font-semibold text-foreground truncate">
            {data ? `${data.name} · S${seasonNum} E${episodeNum}` : "Watch"}
          </h1>
        </header>
        <div className="md:grid md:grid-cols-[150px_minmax(0,1fr)_220px] xl:grid-cols-[190px_minmax(0,1fr)_300px] md:gap-4 xl:gap-6 md:px-4 md:pt-5">
          <WatchAdSidebar />
          <div className="min-w-0">
            <PageBannerAd className="md:hidden" />
            <div className="w-full relative">
              <MoviePlayer
                tmdbId={tmdbId || ""}
                imdbId={ext.data?.imdb_id || null}
                type="tv"
                season={seasonNum}
                episode={episodeNum}
                title={data?.name}
                year={(data?.first_air_date || "").slice(0, 4)}
                poster={data?.poster_path ? img(data.poster_path, "w500") : null}
                backdrop={data?.backdrop_path ? img(data.backdrop_path, "w780") : null}
                onEnded={handleEnded}
                onNext={goNext}
                onPrevious={episodeNum > 1 ? goPrev : undefined}
              />
              {upNext && data && (
                <UpNextOverlay
                  title={`${data.name} · S${upNext.season} E${upNext.episode}`}
                  subtitle="Next episode"
                  onPlay={() => navigate(`/watch/tv/${tmdbId}/${upNext.season}/${upNext.episode}`)}
                  onCancel={() => setUpNext(null)}
                />
              )}
            </div>

        {data && (
          <div className="px-4 pb-4 md:px-0">
            <div className="flex items-start justify-between gap-3 pt-3 flex-wrap">
              <div className="min-w-0">
                 <h2 className="text-base font-bold text-foreground">{data.name}</h2>
                 <p className="text-[10.5px] text-muted-foreground mt-0.5">Season {seasonNum} · Episode {episodeNum}</p>
              </div>
              {seasons.length > 0 && (
                <div className="relative md:hidden">
                  <select
                    value={activeSeason}
                    onChange={(e) => setActiveSeason(Number(e.target.value))}
                    className="appearance-none bg-muted text-foreground text-[11px] pl-3 pr-7 py-1.5 rounded-lg border border-border"
                  >
                    {seasons.map((s) => (
                      <option key={s.id} value={s.season_number} className="bg-background">
                        Season {s.season_number}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="w-3 h-3 text-muted-foreground absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>
              )}
            </div>

            <div className="mt-4 -mx-4 md:hidden">
              <InlineAdRow />
            </div>

            <section className="mt-4 md:hidden">
              <h3 className="text-[12px] font-semibold text-white mb-2">Episodes</h3>
              <div className="flex gap-2 overflow-x-auto scrollbar-hide pb-1 -mx-4 px-4">
                {seasonQuery.isLoading
                  ? Array.from({ length: 6 }).map((_, i) => (
                      <div key={i} className="flex-shrink-0 w-[110px] h-[68px] bg-white/5 rounded-lg animate-pulse" />
                    ))
                  : episodes.map((ep) => {
                      const isPlaying = activeSeason === seasonNum && ep.episode_number === episodeNum;
                      return (
                        <Link
                          key={ep.id}
                          to={`/watch/tv/${data.id}/${activeSeason}/${ep.episode_number}`}
                          className={`relative flex-shrink-0 w-[110px] aspect-video rounded-lg overflow-hidden bg-white/5 ${isPlaying ? "neon-playing" : "border border-white/10"}`}
                        >
                          {ep.still_path && (
                            <img src={img(ep.still_path, "w300")} alt={ep.name} loading="lazy" className="w-full h-full object-cover" />
                          )}
                          <span className="absolute top-1 left-1 text-[9px] font-extrabold text-white">E{ep.episode_number}</span>
                          {isPlaying && (
                            <span className="absolute bottom-1 right-1 grid place-items-center w-4 h-4 rounded-full bg-[hsl(var(--primary))]">
                              <Check className="w-2.5 h-2.5 text-white" strokeWidth={3} />
                            </span>
                          )}
                        </Link>
                      );
                    })}
              </div>
            </section>

            {data.overview && (
              <section className="mt-4">
                <h3 className="text-[12px] font-semibold text-white mb-1">Synopsis</h3>
                <p className="text-[12px] leading-relaxed text-muted-foreground md:text-[13px] md:leading-6">{data.overview}</p>
              </section>
            )}

            <div className="mt-3 -mx-4 md:hidden">
              <InlineAdRow />
            </div>

            {cast.length > 0 && (
              <div className="mt-4">
                <h3 className="text-[12px] font-semibold text-white mb-1.5">Cast</h3>
                <div className="flex gap-2 overflow-x-auto scrollbar-hide pb-1">
                  {cast.map((c) => (
                    <div key={c.credit_id || c.id} className="flex-shrink-0 w-11 text-center">
                      <div className="w-11 h-11 rounded-full overflow-hidden bg-white/5 mx-auto">
                        <img src={img(c.profile_path, "w200") || "/placeholder.svg"} alt={c.name} loading="lazy" className="w-full h-full object-cover" />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="mt-3 -mx-4 md:hidden">
              <InlineAdRow count={4} />
            </div>

            <div className="mt-2 -mx-4 space-y-0.5">
              <TmdbRow title="Trending Anime" items={trending.data} isLoading={trending.isLoading} type="tv" />
              <TmdbRow title="Popular Anime" items={popular.data} isLoading={popular.isLoading} type="tv" />
              <TmdbRow title="Top Rated Anime" items={topRated.data} isLoading={topRated.isLoading} type="tv" ranked />
            </div>

            <div className="mt-2 -mx-4">
              <InlineAdRow count={4} />
            </div>
          </div>
        )}
          </div>

          <aside className="hidden md:block min-w-0 pt-1">
            <div className="sticky top-16 max-h-[calc(100vh-5rem)] overflow-y-auto scrollbar-hide">
              <section className="mb-5">
                <div className="mb-2 flex items-center justify-between gap-2">
                  <h3 className="text-[13px] font-semibold text-foreground">Episodes</h3>
                  {seasons.length > 0 && (
                    <select
                      value={activeSeason}
                      onChange={(e) => setActiveSeason(Number(e.target.value))}
                      aria-label="Choose season"
                      className="max-w-28 appearance-none rounded-md border border-border bg-secondary px-2 py-1 text-[11px] text-foreground"
                    >
                      {seasons.map((s) => (
                        <option key={s.id} value={s.season_number} className="bg-background">
                          Season {s.season_number}
                        </option>
                      ))}
                    </select>
                  )}
                </div>
                <div className="max-h-[min(42vh,420px)] space-y-1 overflow-y-auto pr-1">
                  {seasonQuery.isLoading ? (
                    Array.from({ length: 5 }, (_, i) => (
                      <div key={i} className="h-[62px] animate-pulse rounded-lg bg-secondary/60" />
                    ))
                  ) : seasonQuery.isError ? (
                    <p className="rounded-lg border border-border px-3 py-4 text-xs text-muted-foreground">
                      Episodes could not be loaded.
                    </p>
                  ) : (
                    episodes.map((ep) => {
                      const isPlaying = activeSeason === seasonNum && ep.episode_number === episodeNum;
                      return (
                        <Link
                          key={ep.id}
                          to={`/watch/tv/${data?.id || tmdbId}/${activeSeason}/${ep.episode_number}`}
                          aria-current={isPlaying ? "page" : undefined}
                          className={`grid grid-cols-[88px_minmax(0,1fr)] items-center gap-2 rounded-lg p-1.5 transition-colors hover:bg-secondary/70 ${
                            isPlaying ? "bg-secondary ring-1 ring-accent/50" : ""
                          }`}
                        >
                          <div className="relative aspect-video overflow-hidden rounded-md bg-muted">
                            {ep.still_path && (
                              <img src={img(ep.still_path, "w300")} alt="" loading="lazy" className="h-full w-full object-cover" />
                            )}
                            <span className="absolute left-1 top-1 rounded bg-black/70 px-1 text-[9px] font-semibold text-white">
                              E{ep.episode_number}
                            </span>
                          </div>
                          <div className="min-w-0">
                            <p className="line-clamp-2 text-[11px] font-medium leading-snug text-foreground">
                              {ep.name || `Episode ${ep.episode_number}`}
                            </p>
                            <p className="mt-1 text-[10px] text-muted-foreground">
                              {ep.runtime ? `${ep.runtime} min` : `Episode ${ep.episode_number}`}
                            </p>
                          </div>
                        </Link>
                      );
                    })
                  )}
                </div>
              </section>
              <PageBannerAd className="!px-0 !pt-0 mb-3" />
              <h3 className="text-[13px] font-semibold text-foreground mb-2">Recommended</h3>
              <div className="space-y-3">
                {upNextList.map((m) => (
                  <Link key={m.id} to={`/watch/tv/${m.id}/1/1`} className="grid grid-cols-[minmax(88px,1.15fr)_minmax(0,1fr)] gap-2 group">
                    <div className="relative aspect-video rounded-md overflow-hidden bg-muted border border-border">
                      {(m.backdrop_path || m.poster_path) && (
                        <img src={img(m.backdrop_path || m.poster_path, "w300")} alt={m.title} loading="lazy" className="w-full h-full object-cover" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-[11.5px] font-semibold text-foreground line-clamp-2 leading-snug">{m.title}</p>
                      <p className="text-[10px] text-muted-foreground mt-1">{(m.first_air_date || "").slice(0, 4)}{m.vote_average ? ` · ★ ${m.vote_average.toFixed(1)}` : ""}</p>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          </aside>
        </div>
      </div>
      <div className="hidden md:block"><Footer /></div>
    </div>
  );
};

export default TvWatchPage;
