import { useEffect, useRef } from "react";

// Native ad. Each placement has its own document so four compact
// placements can coexist without duplicate container ids.

const AD_KEY = "ca7a2b2c8c62f0a066879d3eeafee21a";
const AD_SRC = `https://bauval.org/21/${AD_KEY}`;

const HTML = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>html,body{margin:0;padding:0;width:100%;height:100%;overflow:hidden;background:transparent;font-family:system-ui,sans-serif;color:#fff}#container-${AD_KEY}{width:100%;height:100%;overflow:hidden}img{max-width:100%;height:auto}*{box-sizing:border-box}</style></head><body><script async data-cfasync="false" src="${AD_SRC}"></script><div id="container-${AD_KEY}"></div></body></html>`;

function isBlockedInApp(): boolean {
  if (typeof navigator === "undefined") return false;
  return /FBAN|FBAV|Instagram|Line\//.test(navigator.userAgent || "");
}
const NativeAd = ({
  className = "",
  compact = false,
  inline = false,
}: {
  className?: string;
  compact?: boolean;
  inline?: boolean;
}) => {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = ref.current;
    if (!host) return;
    if (isBlockedInApp()) return;

    let retried = false;
    const build = () => {
      host.innerHTML = "";
      const iframe = document.createElement("iframe");
      iframe.scrolling = "no";
      iframe.frameBorder = "0";
      iframe.title = "Sponsored";
      iframe.referrerPolicy = "no-referrer-when-downgrade";
      iframe.setAttribute("allow", "autoplay; clipboard-write");
      iframe.setAttribute("sandbox", "allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox allow-forms");
      iframe.style.cssText =
        "border:0;display:block;width:100%;height:100%;background:transparent;";
      iframe.srcdoc = HTML;
      host.appendChild(iframe);
      // Retry once if empty after 2.5s on slow connections.
      window.setTimeout(() => {
        if (retried) return;
        try {
          const doc = iframe.contentDocument;
          const hasAd = doc?.querySelector("iframe, ins, a, img");
          if (!hasAd) { retried = true; iframe.srcdoc = HTML; }
        } catch { /* cross-origin child */ }
      }, 2500);
    };
    build();
    return () => { host.innerHTML = ""; };
  }, []);

  const h = inline && compact
    ? "h-[104px] sm:h-[128px] lg:h-[180px]"
    : inline
      ? "h-[188px] sm:h-[210px] lg:h-[250px]"
      : compact
        ? "h-[112px] sm:h-36 lg:h-[220px]"
        : "h-[128px] sm:h-[168px] lg:h-[280px]";

  return (
    <article
      role="complementary"
      aria-label="Sponsored native advertisement"
      className={`min-w-0 w-full ${inline ? "" : "my-3 px-3 sm:px-[4%]"} ${className}`}
    >
      {!inline && (
        <span className="mb-2 block text-[9px] font-semibold uppercase tracking-[0.14em] text-muted-foreground/70">
          Sponsored
        </span>
      )}
      <div className={`group relative w-full overflow-hidden rounded-lg border border-border/70 bg-card ${h} shadow-[0_10px_28px_-20px_rgba(0,0,0,0.95)] transition duration-300 hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-[0_16px_32px_-18px_rgba(0,0,0,0.95)]`}>
        <span className="absolute right-2 top-2 z-10 rounded-sm border border-white/10 bg-black/55 px-1.5 py-0.5 text-[8px] font-semibold uppercase tracking-wider text-white/70 backdrop-blur-sm">
          Ad
        </span>
        <div ref={ref} className="h-full w-full overflow-hidden" />
      </div>
    </article>
  );
};

export default NativeAd;
