import { useEffect, useRef } from 'react';
import { AlertTriangle, X } from 'lucide-react';
import { Footer } from './components/Footer';
import { HeaderAndNav } from './components/HeaderAndNav';
import { MeteorBackground } from './components/MeteorBackground';
import { ToastContainer } from './components/ToastContainer';
import { HowItWorksPage } from './pages/HowItWorksPage';
import { LeaderboardPage } from './pages/LeaderboardPage';
import { MarketplacePage } from './pages/MarketplacePage';
import { MentorDeskPage } from './pages/MentorDeskPage';
import { MySessionsPage } from './pages/MySessionsPage';
import { WalletPage } from './pages/WalletPage';
import { SkillSwapProvider, useSkillSwap } from './store/useSkillSwapStore';

function AppShell() {
  const { route, storageWarning, dismissStorageWarning } = useSkillSwap();
  const spotlightRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const touchDevice = window.matchMedia('(hover: none), (pointer: coarse)').matches;
    if (reduceMotion || touchDevice) return;

    const handleMouseMove = (e: MouseEvent) => {
      if (spotlightRef.current) {
        spotlightRef.current.style.transform = `translate(${e.clientX}px, ${e.clientY}px) translate(-50%, -50%)`;
      }
    };

    window.addEventListener('mousemove', handleMouseMove, { passive: true });
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg)] text-[var(--text)] dark:bg-[var(--bg)] dark:text-[var(--text)] relative overflow-x-hidden">
      {/* Background falling meteors sky animation */}
      <MeteorBackground />

      {/* Background interactive mouse hover spotlight */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
        <div
          ref={spotlightRef}
          className="absolute w-[600px] h-[600px] rounded-full bg-[var(--neon)] opacity-12 blur-[120px] transition-transform duration-75 ease-out -translate-x-1/2 -translate-y-1/2"
          style={{ left: '50%', top: '50%' }}
        />
      </div>
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      <HeaderAndNav />

      {storageWarning && (
        <div
          role="alert"
          className="relative z-10 bg-[var(--card)] border-b border-[var(--amber)]/60 text-[var(--text)]"
        >
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-2.5 flex items-center justify-between gap-3 text-sm font-medium">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 text-[var(--amber)]" aria-hidden="true" />
              <span>{storageWarning}</span>
            </div>
            <button
              type="button"
              onClick={dismissStorageWarning}
              aria-label="Dismiss storage warning"
              className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-xl hover:bg-white/10 shrink-0 transition-colors"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      <main
        id="main-content"
        tabIndex={-1}
        className="relative z-10 flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-10 outline-none"
      >
        {route === 'marketplace' && <MarketplacePage />}
        {route === 'wallet' && <WalletPage />}
        {route === 'sessions' && <MySessionsPage />}
        {route === 'mentor' && <MentorDeskPage />}
        {route === 'leaderboard' && <LeaderboardPage />}
        {route === 'how-it-works' && <HowItWorksPage />}
      </main>

      <Footer />
      <ToastContainer />
    </div>
  );
}

export default function App() {
  return (
    <SkillSwapProvider>
      <AppShell />
    </SkillSwapProvider>
  );
}
