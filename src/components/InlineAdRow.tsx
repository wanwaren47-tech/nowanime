import NativeAd from "./NativeAd";

/** Four larger fixed-size native placements that stay stable on phones. */
const InlineAdRow = ({ count = 4, compact = false }: { count?: number; compact?: boolean }) => (
  <section aria-label="Sponsored" className="my-4 w-full px-2 sm:px-[4%]">
    <div className="mx-auto w-full max-w-6xl">
      <span className="mb-1 block text-[8px] font-medium uppercase text-muted-foreground/60">Sponsored</span>
      <div className="grid min-h-[250px] grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: Math.min(4, Math.max(1, count)) }).map((_, index) => (
          <div key={index} className="mx-auto min-w-0 w-full max-w-[300px]">
            <NativeAd compact={compact} inline />
          </div>
        ))}
      </div>
    </div>
  </section>
);

export default InlineAdRow;
