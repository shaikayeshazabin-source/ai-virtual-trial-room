import { CheckCircle2, Info, AlertCircle } from 'lucide-react';
import { useApp } from '../context/AppContext';

export default function ToastContainer() {
  const { toast } = useApp();
  if (!toast) return null;

  const icon =
    toast.type === 'error' ? (
      <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
    ) : toast.type === 'info' ? (
      <Info className="w-4 h-4 text-purple-300 shrink-0" />
    ) : (
      <CheckCircle2 className="w-4 h-4 text-purple-300 shrink-0" />
    );

  return (
    <div className="fixed bottom-5 right-5 z-50 max-w-sm animate-[fadeIn_0.2s_ease-out]">
      <div className="flex items-center gap-3 rounded-2xl bg-zinc-950 text-white border border-purple-400/30 px-4 py-3 shadow-2xl">
        {icon}
        <p className="text-xs sm:text-sm font-medium">{toast.message}</p>
      </div>
    </div>
  );
}
