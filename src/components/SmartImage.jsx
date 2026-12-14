import { useState } from 'react';
import { Sparkles } from 'lucide-react';

export default function SmartImage({
  src,
  alt,
  className = '',
  fallbackLabel = 'AI Studio Asset',
  variant = 'garment',
}) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-purple-50 via-white to-zinc-100 text-zinc-700 border border-purple-100 ${className}`}
      >
        <div className="w-12 h-12 rounded-full bg-purple-100/80 flex items-center justify-center mb-2">
          <Sparkles className="w-5 h-5 text-purple-600" />
        </div>
        <span className="text-[11px] uppercase tracking-[0.2em] font-semibold text-zinc-500 px-3 text-center">
          {variant === 'model' ? 'Studio Model Silhouette' : fallbackLabel}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      onError={() => setFailed(true)}
      className={className}
      loading="lazy"
    />
  );
}
