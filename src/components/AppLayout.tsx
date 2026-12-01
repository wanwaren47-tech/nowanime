import { ReactNode, useEffect } from "react";
import { useLocation } from "react-router-dom";
import TopBar from "./TopBar";
import DesktopSidebar from "./DesktopSidebar";
import BottomNav from "./BottomNav";
import Footer from "./Footer";
import InlineAdRow from "./InlineAdRow";
import PageBannerAd from "./PageBannerAd";

interface AppLayoutProps {
  children: ReactNode;
  hideNav?: boolean;
  hideFooter?: boolean;
}

const NO_END_AD = [
  "/my-downloads", "/profile", "/signin", "/welcome", "/onboarding",
  "/faq", "/investors", "/ways-to-watch", "/corporate", "/legal-notices",
  "/help", "/jobs", "/terms", "/contact", "/only-on-nowanime",
  "/redeem", "/privacy", "/speed-test", "/ad-choices", "/media",
  "/gift-cards", "/cookie-preferences", "/legal-guarantee", "/follow-us",
  "/install", "/search",
];

const AppLayout = ({ children, hideNav, hideFooter }: AppLayoutProps) => {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "auto" });
  }, [pathname]);

  if (hideNav) return <>{children}</>;

  const showEndAd = !NO_END_AD.some((p) => pathname.startsWith(p));
  const showTopAd = pathname === "/" || pathname === "/home" || pathname === "/search" || pathname.startsWith("/movie/") || pathname.startsWith("/tv/") || pathname.startsWith("/anime/");

  return (
    <div className="min-h-screen bg-nowanime-app">
      <TopBar />
      <DesktopSidebar />
      <div className="pt-12 md:ml-56 md:pt-16">
        <main className="mx-auto max-w-[1600px] pb-16 md:pb-0">
          {showTopAd && <PageBannerAd />}
          {children}
          {showEndAd && (
            <section aria-label="Advertisement" className="m-0 p-0 leading-none">
              <InlineAdRow count={4} />
            </section>
          )}
        </main>
      </div>
      {!hideFooter && (
        <div className="hidden md:ml-56 md:block">
          <Footer />
        </div>
      )}
      <BottomNav />
    </div>
  );
};

export default AppLayout;
