import { AlertCircle, CheckCircle2, Info, Loader2, X } from 'lucide-react';

export function AlertBanner({
  type = 'error',
  title,
  message,
  onDismiss,
  className = '',
}) {
  if (!message) return null;

  const styles = {
    error: {
      wrap: 'bg-red-50 border-red-200 text-red-900',
      icon: <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />,
    },
    success: {
      wrap: 'bg-purple-50 border-purple-200 text-zinc-900',
      icon: <CheckCircle2 className="w-5 h-5 text-purple-600 shrink-0 mt-0.5" />,
    },
    info: {
      wrap: 'bg-zinc-50 border-zinc-200 text-zinc-900',
      icon: <Info className="w-5 h-5 text-purple-600 shrink-0 mt-0.5" />,
    },
  }[type];

  return (
    <div
      role="alert"
      className={`flex items-start gap-3 rounded-2xl border px-4 py-3.5 text-sm ${styles.wrap} ${className}`}
    >
      {styles.icon}
      <div className="flex-1">
        {title && <p className="font-semibold mb-0.5">{title}</p>}
        <p className="leading-relaxed opacity-90">{message}</p>
      </div>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss alert"
          className="p-1 rounded-lg hover:bg-black/5 transition"
        >
          <X className="w-4 h-4" />
        </button>
      )}
    </div>
  );
}

export function LoadingSpinner({ label = 'Processing...', sublabel }) {
  return (
    <div className="flex flex-col items-center justify-center py-8 px-4 text-center">
      <div className="relative mb-4">
        <div className="w-14 h-14 rounded-full border-2 border-purple-200 bg-purple-50 flex items-center justify-center">
          <Loader2 className="w-7 h-7 text-purple-600 animate-spin" />
        </div>
        <span className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full bg-zinc-950 border-2 border-white" />
      </div>
      <p className="text-sm font-semibold text-zinc-950">{label}</p>
      {sublabel && <p className="text-xs text-zinc-500 mt-1 max-w-xs">{sublabel}</p>}
    </div>
  );
}
