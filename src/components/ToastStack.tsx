import { X } from 'lucide-react';
import { useUniConnect } from '../context/UniConnectContext';

export function ToastStack() {
  const { toasts, dismissToast } = useUniConnect();

  if (toasts.length === 0) return null;

  return (
    <div
      className="fixed bottom-5 right-5 z-50 flex flex-col gap-2 max-w-sm w-[calc(100vw-2.5rem)]"
      aria-live="polite"
    >
      {toasts.map((toast) => {
        const toneClasses =
          toast.tone === 'success'
            ? 'bg-[#FFFFFF] border-[#BBF7D0] text-[#14532D]'
            : toast.tone === 'warning'
              ? 'bg-[#FFFFFF] border-[#FDE68A] text-[#78350F]'
              : 'bg-[#111827] border-[#1F2937] text-[#FFFFFF]';

        return (
          <div
            key={toast.id}
            className={`flex items-start justify-between gap-3 px-4 py-3 rounded-lg border shadow-md text-sm font-medium transition-all ${toneClasses}`}
          >
            <span>{toast.title}</span>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              className="opacity-70 hover:opacity-100 shrink-0 p-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A5F]"
              aria-label="Dismiss notification"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
