import { AlertCircle, CheckCircle2, Info } from 'lucide-react';

export type ToastTone = 'success' | 'warning' | 'info';

export interface ToastMessage {
  id: number;
  message: string;
  tone: ToastTone;
}

interface ToastProps {
  toast: ToastMessage | null;
}

export function Toast({ toast }: ToastProps) {
  if (!toast) return null;

  const styles =
    toast.tone === 'success'
      ? 'bg-[#2A211B] text-white border-[#3D3129]'
      : toast.tone === 'warning'
      ? 'bg-[#8F2D22] text-white border-[#A83B2E]'
      : 'bg-[#2A211B] text-white border-[#3D3129]';

  return (
    <div
      key={toast.id}
      role="status"
      aria-live="polite"
      className={`animate-toast-in fixed bottom-6 left-1/2 z-[60] flex max-w-[calc(100vw-2rem)] -translate-x-1/2 items-center gap-2 rounded-xl border px-4 py-3 text-sm font-medium shadow-lg ${styles}`}
    >
      {toast.tone === 'success' ? (
        <CheckCircle2 className="h-4 w-4 shrink-0 text-[#7AD0A8]" aria-hidden="true" />
      ) : toast.tone === 'warning' ? (
        <AlertCircle className="h-4 w-4 shrink-0 text-[#FFD0C8]" aria-hidden="true" />
      ) : (
        <Info className="h-4 w-4 shrink-0 text-[#F7C97E]" aria-hidden="true" />
      )}
      <span className="break-words">{toast.message}</span>
    </div>
  );
}
