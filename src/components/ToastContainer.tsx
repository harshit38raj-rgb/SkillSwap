import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { useSkillSwap } from '../store/useSkillSwapStore';

export function ToastContainer() {
  const { toasts, dismissToast } = useSkillSwap();

  return (
    <div
      aria-live="polite"
      aria-atomic="false"
      className="fixed bottom-[calc(4.75rem+env(safe-area-inset-bottom))] lg:bottom-6 right-4 left-4 md:left-auto z-50 flex flex-col gap-2.5 md:w-96 pointer-events-none"
    >
      {toasts.map((toast) => {
        const isSuccess = toast.tone === 'success';
        const isError = toast.tone === 'error';
        const barColor = isSuccess
          ? 'border-l-[var(--neon)]'
          : isError
          ? 'border-l-[var(--red)]'
          : 'border-l-[var(--cyan)]';
        const iconColor = isSuccess
          ? 'text-[var(--neon)]'
          : isError
          ? 'text-[var(--red)]'
          : 'text-[var(--cyan)]';

        return (
          <div
            key={toast.id}
            role={isError ? 'alert' : 'status'}
            className={`toast-enter pointer-events-auto flex items-start gap-3 rounded-2xl bg-[var(--card)] border border-[var(--border-strong)] border-l-4 ${barColor} text-[var(--text)] px-4 py-3 shadow-[0_12px_30px_-10px_rgba(0,0,0,0.85)]`}
          >
            <div className={`shrink-0 mt-0.5 ${iconColor}`}>
              {isSuccess ? (
                <CheckCircle2 className="w-5 h-5 animate-check-pop" aria-hidden="true" />
              ) : isError ? (
                <AlertCircle className="w-5 h-5" aria-hidden="true" />
              ) : (
                <Info className="w-5 h-5" aria-hidden="true" />
              )}
            </div>
            <p className="text-sm font-medium leading-snug flex-1">{toast.message}</p>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              aria-label="Dismiss notification"
              className="inline-flex items-center justify-center w-11 h-11 -mr-2.5 -my-2 rounded-xl text-[var(--muted)] hover:text-[var(--text)] hover:bg-white/10 shrink-0 transition-colors"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
