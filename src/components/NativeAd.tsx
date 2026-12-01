// Native ad. Each placement has its own iframe document so it cannot collide
// with another ad placement or with the app's atOptions configuration.

const AD_KEY = "ca7a2b2c8c62f0a066879d3eeafee21a";
const AD_SRC = `https://bauval.org/21/${AD_KEY}`;

const HTML = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>html,body{margin:0;padding:0;width:100%;height:100%;overflow:hidden;background:transparent;font-family:system-ui,sans-serif}#container-${AD_KEY}{display:flex;width:100%;height:100%;align-items:center;justify-content:center;overflow:hidden}*{box-sizing:border-box}</style></head><body><script async fetchpriority="high" data-cfasync="false" src="${AD_SRC}"></script><div id="container-${AD_KEY}"></div></body></html>`;

const NativeAd = ({
  className = "",
  compact = false,
  inline = false,
}: {
  className?: string;
  compact?: boolean;
  inline?: boolean;
}) => {
  const h = inline && compact
    ? "h-[250px]"
    : inline
      ? "h-[250px]"
      : compact
        ? "h-[250px]"
        : "h-[280px]";

  return (
    <div
      role="complementary"
      aria-label="Sponsored"
      className={`min-w-0 w-full ${inline ? "" : "my-3 px-3 sm:px-[4%]"} ${className}`}
    >
      {!inline && (
        <span className="mb-1 block text-[9px] uppercase tracking-widest text-muted-foreground/60">
          Sponsored
        </span>
      )}
      <div className={`w-full ${h} overflow-hidden rounded bg-surface-2/30`}>
        <iframe
          title="Sponsored native advertisement"
          srcDoc={HTML}
          scrolling="no"
          frameBorder={0}
          loading="eager"
          referrerPolicy="no-referrer-when-downgrade"
          sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox allow-forms"
          className="block h-full w-full border-0 bg-transparent"
        />
      </div>
    </div>
  );
};

export default NativeAd;
