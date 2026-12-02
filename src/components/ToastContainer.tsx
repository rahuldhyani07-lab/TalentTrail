import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { ToastMessage } from '../types/ats';

interface ToastContainerProps {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}

export function ToastContainer({ toasts, onDismiss }: ToastContainerProps) {
  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      aria-label="Notifications"
      className="no-print fixed bottom-5 right-5 z-50 flex w-full max-w-sm flex-col gap-2.5 px-4 sm:px-0"
    >
      {toasts.map((toast) => {
        const isError = toast.type === 'error';
        const isSuccess = toast.type === 'success';
        const borderClass = isError
          ? 'border-[#DC2626] dark:border-red-500/70'
          : isSuccess
            ? 'border-[#16A34A] dark:border-emerald-500/70'
            : 'border-[#0A6ED1] dark:border-blue-500/70';
        const iconColor = isError
          ? 'text-[#DC2626] dark:text-red-400'
          : isSuccess
            ? 'text-[#16A34A] dark:text-emerald-400'
            : 'text-[#0A6ED1] dark:text-blue-400';

        return (
          <div
            key={toast.id}
            role="status"
            className={`flex items-start gap-3 rounded-lg border bg-white p-3.5 shadow-md transition-all dark:bg-[#16202A] ${borderClass}`}
          >
            <div className={`mt-0.5 shrink-0 ${iconColor}`}>
              {isError ? (
                <AlertCircle className="h-5 w-5" />
              ) : isSuccess ? (
                <CheckCircle2 className="h-5 w-5" />
              ) : (
                <Info className="h-5 w-5" />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-[#1D2D3E] dark:text-slate-100">
                {toast.title}
              </p>
              {toast.message && (
                <p className="mt-0.5 text-xs leading-relaxed text-[#556B82] dark:text-slate-300">
                  {toast.message}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              aria-label="Dismiss notification"
              className="shrink-0 rounded p-1 text-[#556B82] hover:bg-[#F5F6F7] hover:text-[#1D2D3E] dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
