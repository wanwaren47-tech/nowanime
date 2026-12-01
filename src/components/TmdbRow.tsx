import { ChevronRight } from "lucide-react";
import { Link } from "react-router-dom";
import { TmdbItem } from "@/lib/tmdb";
import TmdbCard from "./TmdbCard";

interface TmdbRowProps {
  title: string;
  items?: TmdbItem[];
  isLoading?: boolean;
  type?: "movie" | "tv";
  viewAll?: string;
  ranked?: boolean;
}

const TmdbRow = ({ title, items, isLoading, type, viewAll, ranked }: TmdbRowProps) => {
  if (!isLoading && (!items || items.length === 0)) return null;

  return (
    <section className="mb-7 md:mb-9">
      <div className="mb-3 flex items-center justify-between px-[4%] md:mb-4">
        <h2 className="text-lg font-bold tracking-tight text-foreground sm:text-xl md:text-2xl">{title}</h2>
        {viewAll && (
          <Link to={viewAll} className="inline-flex min-h-9 items-center gap-1 rounded-md px-2 text-xs font-semibold text-primary hover:bg-primary/10 hover:underline">
            View all <ChevronRight className="h-3.5 w-3.5" />
          </Link>
        )}
      </div>
      <div className="flex snap-x snap-proximity gap-3 overflow-x-auto px-[4%] pb-3 scrollbar-hide md:gap-5">
        {isLoading
          ? Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="aspect-[2/3] w-[112px] flex-shrink-0 animate-pulse rounded-lg bg-card sm:w-[132px] md:w-[154px] lg:w-[172px]" />
            ))
          : items!.slice(0, 20).map((item, idx) => (
              <TmdbCard
                key={`${item.id}-${item.media_type ?? type}`}
                item={item}
                type={type}
                rank={ranked ? idx + 1 : undefined}
              />
            ))}
      </div>
    </section>
  );
};

export default TmdbRow;
