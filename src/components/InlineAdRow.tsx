import NativeAd from "./NativeAd";

/** Four larger fixed-size native placements that stay stable on phones. */
const InlineAdRow = ({ count = 4, compact = false }: { count?: number; compact?: boolean }) => (
  <section aria-label="Sponsored native advertisements" className="my-5 w-full px-3 sm:my-6 sm:px-[4%]">
    <div className="mx-auto w-full max-w-6xl">
      <span className="mb-2 block text-[9px] font-semibold uppercase tracking-[0.14em] text-muted-foreground/70">Sponsored</span>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 lg:gap-4">
        {Array.from({ length: Math.min(4, Math.max(1, count)) }).map((_, index) => (
          <div key={index} className="min-w-0">
            <NativeAd compact={compact} inline />
          </div>
        ))}
      </div>
    </div>
  </section>
);

export default InlineAdRow;
