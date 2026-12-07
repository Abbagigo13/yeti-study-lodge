import React from 'react';
import { AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';
import { ToastMessage } from '../types/lodge';

interface ToastContainerProps {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}

export const ToastContainer: React.FC<ToastContainerProps> = ({ toasts, onDismiss }) => {
  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="fixed bottom-16 md:bottom-5 right-4 z-50 flex flex-col gap-2 w-[calc(100vw-2rem)] max-w-sm pointer-events-none"
    >
      {toasts.map((toast) => {
        const isWarn = toast.tone === 'coral' || toast.tone === 'amber';
        const isGood = toast.tone === 'emerald';

        const iconColor = isWarn
          ? 'text-[#B45309]'
          : isGood
            ? 'text-[#1F4E3D]'
            : 'text-[#1F4E3D]';

        const Icon = isGood ? CheckCircle2 : isWarn ? AlertTriangle : Info;

        return (
          <div
            key={toast.id}
            className="pointer-events-auto flex items-start gap-3 p-3.5 rounded-[4px] bg-[#FFFFFF] border border-[#E2DDD2] shadow-md"
          >
            <Icon className={`w-4 h-4 shrink-0 mt-0.5 ${iconColor}`} strokeWidth={1.75} />
            <div className="flex-1 min-w-0">
              <div className="text-xs font-semibold text-[#16221D]">{toast.title}</div>
              {toast.description && (
                <div className="text-[11px] text-[#52605A] mt-0.5 leading-snug">
                  {toast.description}
                </div>
              )}
            </div>
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              aria-label="Dismiss notification"
              className="text-[#52605A] hover:text-[#16221D] p-0.5"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
};
