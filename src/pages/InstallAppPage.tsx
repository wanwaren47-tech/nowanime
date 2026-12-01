import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowLeft, Check, Copy, Download, ExternalLink, Users } from "lucide-react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import SEO from "@/components/SEO";

const REQUIRED_SHARES = 5;
const SHARE_COUNT_KEY = "nowanime-install-share-count";
const SITE_URL = "https://nowanime.store/";
const SHARE_MESSAGE =
  "Hey! 👋 I've been using this site for a while to watch and download anime for free and I thought I'd share it with you today, it's called NowAnime and you can watch different anime series, discover new titles and download your favourites to watch offline too with no annoying redirects or pop-ups, thought you might enjoy it too 😊 here is the\n\nOfficial Link: https://nowanime.store/\n\nhope you enjoy";
const ENCODED_MESSAGE = encodeURIComponent(SHARE_MESSAGE);
const ENCODED_SITE_URL = encodeURIComponent(SITE_URL);

const SHARE_PLATFORMS = [
  { label: "WhatsApp", href: `https://wa.me/?text=${ENCODED_MESSAGE}` },
  {
    label: "Instagram",
    href: "https://www.instagram.com/direct/inbox/",
    pasteMessage: true,
  },
  {
    label: "Facebook",
    href: `https://www.facebook.com/sharer/sharer.php?u=${ENCODED_SITE_URL}&quote=${ENCODED_MESSAGE}`,
  },
  { label: "X", href: `https://x.com/intent/post?text=${ENCODED_MESSAGE}` },
  { label: "Threads", href: "https://www.threads.net/", pasteMessage: true },
  {
    label: "Telegram",
    href: `https://t.me/share/url?url=${ENCODED_SITE_URL}&text=${ENCODED_MESSAGE}`,
  },
  {
    label: "Discord",
    href: "https://discord.com/channels/@me",
    pasteMessage: true,
  },
];

const InstallAppPage = () => {
  const [shareCount, setShareCount] = useState(0);
  const [pendingShare, setPendingShare] = useState(false);
  const [shareFeedback, setShareFeedback] = useState("");
  const [storageWarning, setStorageWarning] = useState("");
  const [copied, setCopied] = useState(false);
  const pendingRef = useRef(false);
  const leftPageRef = useRef(false);
  const shareCountRef = useRef(0);
  const canDownload = shareCount >= REQUIRED_SHARES;

  useEffect(() => {
    try {
      const savedCount = Number.parseInt(localStorage.getItem(SHARE_COUNT_KEY) || "0", 10);
      if (Number.isFinite(savedCount)) {
        const restoredCount = Math.min(REQUIRED_SHARES, Math.max(0, savedCount));
        shareCountRef.current = restoredCount;
        setShareCount(restoredCount);
      }
    } catch (error) {
      console.error("[InstallAppPage] read invitation progress", error);
      setStorageWarning("Invitation progress may reset if you leave or reload this page.");
    }
  }, []);

  useEffect(() => {
    if (shareCount === 0) return;
    try {
      localStorage.setItem(SHARE_COUNT_KEY, String(shareCount));
    } catch (error) {
      console.error("[InstallAppPage] save invitation progress", error);
      setStorageWarning("Invitation progress may reset if you leave or reload this page.");
    }
  }, [shareCount]);

  const countReturnedShare = useCallback(() => {
    if (!pendingRef.current || !leftPageRef.current) return;

    pendingRef.current = false;
    leftPageRef.current = false;
    setPendingShare(false);
    setCopied(false);

    const nextCount = Math.min(REQUIRED_SHARES, shareCountRef.current + 1);
    shareCountRef.current = nextCount;
    setShareCount(nextCount);
    setShareFeedback(
      nextCount === REQUIRED_SHARES
        ? "That's five invited friends. Your APK download is unlocked."
        : `Invitation counted: ${nextCount} of ${REQUIRED_SHARES} friends.`,
    );
  }, []);

  useEffect(() => {
    const markPageLeft = () => {
      if (pendingRef.current) leftPageRef.current = true;
    };
    const onVisibilityChange = () => {
      if (document.visibilityState === "hidden") markPageLeft();
      else countReturnedShare();
    };

    window.addEventListener("blur", markPageLeft);
    window.addEventListener("focus", countReturnedShare);
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => {
      window.removeEventListener("blur", markPageLeft);
      window.removeEventListener("focus", countReturnedShare);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [countReturnedShare]);

  const copyMessage = async () => {
    try {
      await navigator.clipboard.writeText(SHARE_MESSAGE);
      setCopied(true);
      toast.success("Invite message copied");
    } catch (error) {
      console.error("[InstallAppPage] copy invite message", error);
      toast.error("Could not copy automatically. Select and copy the message below.");
    }
  };

  const beginShare = () => {
    if (pendingRef.current || canDownload) return;
    pendingRef.current = true;
    leftPageRef.current = false;
    setPendingShare(true);
    setShareFeedback("Return to this page after opening the platform to count this friend invite.");
    void copyMessage();
  };

  return (
    <main className="min-h-svh bg-nowanime-app px-5 py-8 text-foreground sm:py-12">
      <SEO
        title="Download the NowAnime App"
        description="Invite five friends to NowAnime and download the Android app."
      />
      <div className="mx-auto w-full max-w-xl">
        <Link
          to="/home"
          className="mb-8 inline-flex min-h-10 items-center gap-2 text-sm text-foreground/70 transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to NowAnime
        </Link>

        <header className="mb-7 text-center">
          <div className="mx-auto mb-4 grid h-20 w-20 place-items-center rounded-2xl border border-border/60 bg-card p-2 shadow-lg">
            <img src="/logo.png" alt="NowAnime app icon" className="h-full w-full object-contain" />
          </div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-widest text-primary">NowAnime</p>
          <h1 className="text-2xl font-bold leading-tight">Get the NowAnime app</h1>
          <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-muted-foreground">
            Invite 5 friends to NowAnime to unlock the Android app download.
          </p>
        </header>

        <section className="rounded-2xl border border-border bg-card/80 p-4 shadow-xl sm:p-6">
          <div className="mb-5 flex items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold">Invite your friends</h2>
              <p className="mt-1 text-xs text-muted-foreground">
                {shareCount} of {REQUIRED_SHARES} friends invited
              </p>
            </div>
            <span className="rounded-full bg-secondary px-3 py-1 text-xs font-semibold text-foreground">
              {shareCount}/{REQUIRED_SHARES}
            </span>
          </div>

          <div
            role="progressbar"
            aria-label="Friend invitations completed"
            aria-valuemin={0}
            aria-valuemax={REQUIRED_SHARES}
            aria-valuenow={shareCount}
            className="mb-5 h-2 overflow-hidden rounded-full bg-secondary"
          >
            <div
              className="h-full rounded-full bg-primary transition-[width] duration-300"
              style={{ width: `${(shareCount / REQUIRED_SHARES) * 100}%` }}
            />
          </div>

          <label htmlFor="share-message" className="mb-2 block text-xs font-medium text-foreground">
            Invite message
          </label>
          <textarea
            id="share-message"
            readOnly
            rows={4}
            value={SHARE_MESSAGE}
            className="w-full resize-none rounded-xl border border-border bg-background px-3 py-2.5 text-sm leading-relaxed text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
          <button
            type="button"
            onClick={() => void copyMessage()}
            className="mt-2 inline-flex min-h-10 items-center gap-2 rounded-lg border border-border bg-secondary px-3 py-2 text-xs font-semibold text-foreground transition-colors hover:bg-secondary/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {copied ? <Check className="h-4 w-4" aria-hidden="true" /> : <Copy className="h-4 w-4" aria-hidden="true" />}
            {copied ? "Message copied" : "Copy message"}
          </button>

          <h3 className="mb-2 mt-6 text-xs font-semibold">Invite through</h3>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {SHARE_PLATFORMS.map((platform) => (
              <a
                key={platform.label}
                href={platform.href}
                target="_blank"
                rel="noopener noreferrer"
                onClick={beginShare}
                aria-disabled={pendingShare}
                className={`flex min-h-12 items-center justify-between gap-2 rounded-lg border border-border bg-background px-3 py-2 text-xs font-medium transition-colors hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                  pendingShare ? "pointer-events-none opacity-50" : ""
                }`}
              >
                <span>{platform.label}</span>
                <ExternalLink className="h-3.5 w-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
              </a>
            ))}
          </div>

          <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
            After opening a platform, return here to count the invite. Instagram, Threads, and Discord may require you to paste the copied message yourself.
          </p>
          <p className="mt-2 text-[11px] leading-relaxed text-muted-foreground">
            This page can count a return from a platform, but cannot verify that a message was sent or who received it.
          </p>
          {pendingShare && (
            <p role="status" className="mt-3 rounded-lg border border-border bg-secondary/60 px-3 py-2 text-xs text-foreground">
              Return to this page after inviting a friend to update your progress.
            </p>
          )}
          {shareFeedback && (
            <p role="status" className="mt-3 text-xs font-medium text-foreground">
              {shareFeedback}
            </p>
          )}
          {storageWarning && (
            <p role="status" className="mt-3 text-xs text-muted-foreground">
              {storageWarning}
            </p>
          )}

          <div className="mt-6 border-t border-border pt-5">
            {canDownload ? (
              <a
                href="/nowanime.apk"
                download="nowanime.apk"
                className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 text-sm font-bold text-primary-foreground transition hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <Download className="h-4 w-4" aria-hidden="true" />
                Download NowAnime APK
              </a>
            ) : (
              <button
                type="button"
                disabled
                className="flex min-h-12 w-full cursor-not-allowed items-center justify-center gap-2 rounded-xl bg-secondary px-4 py-3 text-sm font-semibold text-muted-foreground"
              >
                <Users className="h-4 w-4" aria-hidden="true" />
                Invite {REQUIRED_SHARES - shareCount} more friends to unlock
              </button>
            )}
            <p className="mt-3 text-center text-[11px] text-muted-foreground">
              Android app download · {SITE_URL}
            </p>
          </div>
        </section>
      </div>
    </main>
  );
};

export default InstallAppPage;
