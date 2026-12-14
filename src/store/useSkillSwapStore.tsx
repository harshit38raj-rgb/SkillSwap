import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import {
  bookSlot as ruleBookSlot,
  cancelBooking as ruleCancelBooking,
  completeBooking as ruleCompleteBooking,
  createOffer as ruleCreateOffer,
  rateBooking as ruleRateBooking,
  type BookSlotData,
  type CancelBookingData,
  type CompleteBookingData,
  type CreateOfferData,
  type CreateOfferInput,
  type RateBookingData,
} from '../domain/rules';
import { createSeedState } from '../domain/seed';
import { getMemberBalance } from '../domain/selectors';
import { loadAppState, saveAppState } from '../domain/storage';
import { type AppState, type RouteKey, type RuleResult } from '../domain/types';

export interface ToastItem {
  id: string;
  tone: 'success' | 'error' | 'info';
  message: string;
}

const VALID_ROUTES: readonly RouteKey[] = [
  'marketplace',
  'wallet',
  'sessions',
  'mentor',
  'leaderboard',
  'how-it-works',
];
const ROUTE_TITLES: Record<RouteKey, string> = {
  marketplace: 'Marketplace · Skill Swap',
  wallet: 'Wallet · Skill Swap',
  sessions: 'My Sessions · Skill Swap',
  mentor: 'Mentor Desk · Skill Swap',
  leaderboard: 'Mentor League Leaderboard · Skill Swap',
  'how-it-works': 'How It Works · Skill Swap',
};

function parseRouteFromHash(): RouteKey {
  const raw = window.location.hash.replace(/^#\/?/, '').split('?')[0].toLowerCase();
  if (VALID_ROUTES.includes(raw as RouteKey)) {
    return raw as RouteKey;
  }
  return 'marketplace';
}

function getInitialTheme(): 'light' | 'dark' {
  try {
    const saved = window.localStorage.getItem('skillswap_theme');
    if (saved === 'light' || saved === 'dark') return saved;
  } catch {
    // Ignore storage read errors
  }
  if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
    return 'dark';
  }
  return 'light';
}

interface SkillSwapContextValue {
  state: AppState;
  route: RouteKey;
  navigate: (next: RouteKey) => void;
  actingMemberId: string;
  actingBalance: number;
  balancePulse: number;
  setActingMember: (memberId: string, silent?: boolean) => void;
  resetDemo: () => void;
  storageWarning: string | null;
  dismissStorageWarning: () => void;
  toasts: ToastItem[];
  dismissToast: (id: string) => void;
  pushToast: (tone: ToastItem['tone'], message: string) => void;
  theme: 'light' | 'dark';
  toggleTheme: () => void;
  bookSlot: (offerId: string, slotId: string) => RuleResult<BookSlotData>;
  cancelBooking: (bookingId: string) => RuleResult<CancelBookingData>;
  completeBooking: (bookingId: string) => RuleResult<CompleteBookingData>;
  rateBooking: (bookingId: string, rating: number) => RuleResult<RateBookingData>;
  createOffer: (
    input: Omit<CreateOfferInput, 'mentorId'>
  ) => RuleResult<CreateOfferData>;
  clockNow: number;
}

const SkillSwapContext = createContext<SkillSwapContextValue | null>(null);

export function SkillSwapProvider({ children }: { children: ReactNode }) {
  const [init] = useState(() => loadAppState(Date.now()));
  const [state, setState] = useState<AppState>(init.state);
  const [route, setRoute] = useState<RouteKey>(() => parseRouteFromHash());
  const [storageWarning, setStorageWarning] = useState<string | null>(
    init.recoveredFromCorruption
      ? 'Saved browser data looked invalid or corrupted, so Skill Swap safely restored fresh demo data.'
      : null
  );
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [theme, setTheme] = useState<'light' | 'dark'>(() => getInitialTheme());
  const [balancePulse, setBalancePulse] = useState(0);
  const [clockNow, setClockNow] = useState(() => Date.now());

  const prevBalanceRef = useRef<number>(
    getMemberBalance(init.state, init.state.actingMemberId)
  );
  const toastTimersRef = useRef<Map<string, number>>(new Map());
  const stateRef = useRef<AppState>(state);
  stateRef.current = state;

  useEffect(() => {
    const id = window.setInterval(() => setClockNow(Date.now()), 30_000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      window.localStorage.setItem('skillswap_theme', theme);
    } catch {
      // Ignore storage error for UI preference
    }
  }, [theme]);

  useEffect(() => {
    document.title = ROUTE_TITLES[route];
    if (window.location.hash !== `#${route}`) {
      window.history.replaceState(null, '', `#${route}`);
    }
  }, [route]);

  useEffect(() => {
    const onHashChange = () => setRoute(parseRouteFromHash());
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  useEffect(() => {
    const res = saveAppState(init.state);
    if (!res.ok && res.error) setStorageWarning(res.error);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key !== 'skillswap_v1') return;
      const loaded = loadAppState(Date.now());
      stateRef.current = loaded.state;
      setState(loaded.state);
      prevBalanceRef.current = getMemberBalance(
        loaded.state,
        loaded.state.actingMemberId
      );
      if (loaded.recoveredFromCorruption) {
        setStorageWarning(
          'Saved browser data looked invalid or corrupted, so Skill Swap safely restored fresh demo data.'
        );
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  useEffect(() => {
    const timers = toastTimersRef.current;
    return () => {
      timers.forEach((t) => window.clearTimeout(t));
      timers.clear();
    };
  }, []);

  const dismissToast = useCallback((id: string) => {
    const timer = toastTimersRef.current.get(id);
    if (timer !== undefined) {
      window.clearTimeout(timer);
      toastTimersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback((tone: ToastItem['tone'], message: string) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev.slice(-3), { id, tone, message }]);
    const timer = window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
      toastTimersRef.current.delete(id);
    }, 6500);
    toastTimersRef.current.set(id, timer);
  }, []);

  const commitState = useCallback((next: AppState) => {
    stateRef.current = next;
    setState(next);
    const saved = saveAppState(next);
    if (!saved.ok && saved.error) setStorageWarning(saved.error);
    const nextBalance = getMemberBalance(next, next.actingMemberId);
    if (nextBalance !== prevBalanceRef.current) {
      prevBalanceRef.current = nextBalance;
      setBalancePulse((p) => p + 1);
    }
  }, []);

  const navigate = useCallback((next: RouteKey) => {
    setRoute(next);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const setActingMember = useCallback(
    (memberId: string, silent = false) => {
      const current = stateRef.current;
      if (!current.members.some((m) => m.id === memberId)) return;
      const next: AppState = { ...current, actingMemberId: memberId };
      prevBalanceRef.current = getMemberBalance(next, memberId);
      commitState(next);
      if (!silent) {
        const name = current.members.find((m) => m.id === memberId)?.name ?? 'member';
        pushToast('info', `Now acting as ${name}.`);
      }
    },
    [commitState, pushToast]
  );

  const resetDemo = useCallback(() => {
    const fresh = createSeedState(Date.now());
    setStorageWarning(null);
    commitState(fresh);
    setClockNow(Date.now());
    pushToast('success', 'Demo data restored to original seed state.');
  }, [commitState, pushToast]);

  const bookSlot = useCallback(
    (offerId: string, slotId: string): RuleResult<BookSlotData> => {
      const current = stateRef.current;
      const now = Date.now();
      setClockNow(now);
      const res = ruleBookSlot(current, { learnerId: current.actingMemberId, offerId, slotId }, now);
      if (res.ok) {
        commitState(res.state);
        pushToast('success', res.message);
      } else {
        pushToast('error', res.error);
      }
      return res;
    },
    [commitState, pushToast]
  );

  const cancelBooking = useCallback(
    (bookingId: string): RuleResult<CancelBookingData> => {
      const current = stateRef.current;
      const now = Date.now();
      setClockNow(now);
      const res = ruleCancelBooking(current, { bookingId, actorId: current.actingMemberId }, now);
      if (res.ok) {
        commitState(res.state);
        pushToast('success', res.message);
      } else {
        pushToast('error', res.error);
      }
      return res;
    },
    [commitState, pushToast]
  );

  const completeBooking = useCallback(
    (bookingId: string): RuleResult<CompleteBookingData> => {
      const current = stateRef.current;
      const now = Date.now();
      setClockNow(now);
      const res = ruleCompleteBooking(current, { bookingId, actorId: current.actingMemberId }, now);
      if (res.ok) {
        commitState(res.state);
        pushToast('success', res.message);
      } else {
        pushToast('error', res.error);
      }
      return res;
    },
    [commitState, pushToast]
  );

  const rateBooking = useCallback(
    (bookingId: string, rating: number): RuleResult<RateBookingData> => {
      const current = stateRef.current;
      const res = ruleRateBooking(current, { bookingId, actorId: current.actingMemberId, rating }, Date.now());
      if (res.ok) {
        commitState(res.state);
        pushToast('success', res.message);
      } else {
        pushToast('error', res.error);
      }
      return res;
    },
    [commitState, pushToast]
  );

  const createOffer = useCallback(
    (input: Omit<CreateOfferInput, 'mentorId'>): RuleResult<CreateOfferData> => {
      const current = stateRef.current;
      const now = Date.now();
      setClockNow(now);
      const res = ruleCreateOffer(current, { ...input, mentorId: current.actingMemberId }, now);
      if (res.ok) {
        commitState(res.state);
        pushToast('success', res.message);
      } else {
        pushToast('error', res.error);
      }
      return res;
    },
    [commitState, pushToast]
  );

  const toggleTheme = useCallback(() => setTheme((t) => (t === 'dark' ? 'light' : 'dark')), []);
  const dismissStorageWarning = useCallback(() => setStorageWarning(null), []);
  const actingBalance = useMemo(() => getMemberBalance(state, state.actingMemberId), [state]);

  const value = useMemo<SkillSwapContextValue>(
    () => ({
      state,
      route,
      navigate,
      actingMemberId: state.actingMemberId,
      actingBalance,
      balancePulse,
      setActingMember,
      resetDemo,
      storageWarning,
      dismissStorageWarning,
      toasts,
      dismissToast,
      pushToast,
      theme,
      toggleTheme,
      bookSlot,
      cancelBooking,
      completeBooking,
      rateBooking,
      createOffer,
      clockNow,
    }),
    [state, route, navigate, actingBalance, balancePulse, setActingMember, resetDemo, storageWarning, dismissStorageWarning, toasts, dismissToast, pushToast, theme, toggleTheme, bookSlot, cancelBooking, completeBooking, rateBooking, createOffer, clockNow]
  );

  return <SkillSwapContext.Provider value={value}>{children}</SkillSwapContext.Provider>;
}

export function useSkillSwap(): SkillSwapContextValue {
  const ctx = useContext(SkillSwapContext);
  if (!ctx) throw new Error('useSkillSwap must be used within SkillSwapProvider');
  return ctx;
}
