// Interactive vector garment drape overlay for realistic Virtual Try-On compositing

function adjustColor(hex, amount) {
  if (!hex || !hex.startsWith('#') || (hex.length !== 7 && hex.length !== 4)) {
    return '#18181b';
  }
  let fullHex = hex;
  if (hex.length === 4) {
    fullHex = `#${hex[1]}${hex[1]}${hex[2]}${hex[2]}${hex[3]}${hex[3]}`;
  }
  const num = parseInt(fullHex.slice(1), 16);
  const r = Math.min(255, Math.max(0, ((num >> 16) & 0xff) + amount));
  const g = Math.min(255, Math.max(0, ((num >> 8) & 0xff) + amount));
  const b = Math.min(255, Math.max(0, (num & 0xff) + amount));
  return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
}

export default function GarmentOverlay({
  garmentType = 'blazer',
  colorHex = '#111114',
  fitMode = 'Regular',
  opacity = 0.9,
  className = '',
}) {
  const base = colorHex || '#111114';
  const shade = adjustColor(base, -26);
  const highlight = adjustColor(base, 28);
  const stroke = base.toLowerCase() === '#ffffff' || base.toLowerCase() === '#fafafa'
    ? '#d4d4d8'
    : adjustColor(base, -42);

  const widthScale = fitMode === 'Slim' ? 0.93 : fitMode === 'Relaxed' ? 1.09 : 1;

  return (
    <svg
      viewBox="0 0 260 340"
      className={`pointer-events-none select-none drop-shadow-[0_18px_28px_rgba(17,17,20,0.28)] transition-all duration-300 ${className}`}
      style={{
        opacity,
        transform: `scaleX(${widthScale})`,
      }}
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <linearGradient id={`fabric-${garmentType}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={highlight} />
          <stop offset="55%" stopColor={base} />
          <stop offset="100%" stopColor={shade} />
        </linearGradient>
      </defs>

      {garmentType === 'dress' && (
        <g>
          {/* Straps */}
          <path d="M92 22 L95 72 M168 22 L165 72" stroke={stroke} strokeWidth="4.5" strokeLinecap="round" />
          {/* Bias-cut bodice & flowing midi skirt */}
          <path
            d="M84 68 Q130 82 176 68 L184 136 Q198 224 218 316 Q130 332 42 316 Q62 224 76 136 Z"
            fill={`url(#fabric-${garmentType})`}
            stroke={stroke}
            strokeWidth="2"
          />
          {/* Subtle silk drape folds */}
          <path
            d="M104 148 Q98 225 84 312 M132 146 Q130 230 132 318 M158 148 Q168 226 180 310"
            stroke={highlight}
            strokeOpacity="0.35"
            strokeWidth="2"
            fill="none"
          />
          {/* Waist seam */}
          <path d="M77 136 Q130 146 183 136" stroke={stroke} strokeOpacity="0.45" strokeWidth="1.5" fill="none" />
        </g>
      )}

      {garmentType === 'trench' && (
        <g>
          {/* Sleeves */}
          <path
            d="M66 50 L24 190 L52 198 L82 98 Z"
            fill={`url(#fabric-${garmentType})`}
            stroke={stroke}
            strokeWidth="2"
          />
          <path
            d="M194 50 L236 190 L208 198 L178 98 Z"
            fill={`url(#fabric-${garmentType})`}
            stroke={stroke}
            strokeWidth="2"
          />
          {/* Main coat body */}
          <path
            d="M66 48 Q130 34 194 48 L198 148 L216 318 Q130 330 44 318 L62 148 Z"
            fill={`url(#fabric-${garmentType})`}
            stroke={stroke}
            strokeWidth="2"
          />
          {/* Wide storm lapels */}
          <path d="M104 42 L130 112 L84 96 Z" fill={shade} stroke={stroke} strokeWidth="1.5" />
          <path d="M156 42 L130 112 L176 96 Z" fill={shade} stroke={stroke} strokeWidth="1.5" />
          {/* Waist belt */}
          <rect x="60" y="142" width="140" height="14" rx="4" fill={shade} stroke={stroke} strokeWidth="1.5" />
          <rect x="120" y="140" width="20" height="18" rx="3" fill="#e4e4e7" stroke="#52525b" strokeWidth="1.5" />
          {/* Double breasted buttons */}
          {[116, 178, 212].map((y) => (
            <g key={y}>
              <circle cx="114" cy={y} r="3.5" fill="#d4d4d8" />
              <circle cx="146" cy={y} r="3.5" fill="#d4d4d8" />
            </g>
          ))}
        </g>
      )}

      {(garmentType === 'blazer' || garmentType === 'jacket') && (
        <g>
          {/* Sleeves */}
          <path
            d="M68 48 L26 186 L54 194 L84 98 Z"
            fill={`url(#fabric-${garmentType})`}
            stroke={stroke}
            strokeWidth="2"
          />
          <path
            d="M192 48 L234 186 L206 194 L176 98 Z"
            fill={`url(#fabric-${garmentType})`}
            stroke={stroke}
            strokeWidth="2"
          />
          {/* Structured torso */}
          <path
            d="M68 48 Q130 36 192 48 L184 148 L192 246 Q130 254 68 246 L76 148 Z"
            fill={`url(#fabric-${garmentType})`}
            stroke={stroke}
            strokeWidth="2"
          />
          {/* Tailored notched lapels */}
          <path d="M106 42 L130 132 L88 102 L94 64 Z" fill={shade} stroke={stroke} strokeWidth="1.5" />
          <path d="M154 42 L130 132 L172 102 L166 64 Z" fill={shade} stroke={stroke} strokeWidth="1.5" />
          {/* Center placket & pockets */}
          <line x1="130" y1="132" x2="130" y2="248" stroke={stroke} strokeWidth="1.5" />
          <circle cx="130" cy="156" r="4" fill="#d8b4fe" stroke={stroke} strokeWidth="1" />
          <circle cx="130" cy="192" r="4" fill="#d8b4fe" stroke={stroke} strokeWidth="1" />
          <line x1="86" y1="196" x2="112" y2="196" stroke={stroke} strokeWidth="2.5" strokeLinecap="round" />
          <line x1="148" y1="196" x2="174" y2="196" stroke={stroke} strokeWidth="2.5" strokeLinecap="round" />
        </g>
      )}

      {(garmentType === 'knit' || garmentType === 'shirt') && (
        <g>
          {/* Sleeves */}
          <path
            d="M70 50 L28 182 L56 190 L86 98 Z"
            fill={`url(#fabric-${garmentType})`}
            stroke={stroke}
            strokeWidth="2"
          />
          <path
            d="M190 50 L232 182 L204 190 L174 98 Z"
            fill={`url(#fabric-${garmentType})`}
            stroke={stroke}
            strokeWidth="2"
          />
          {/* Torso */}
          <path
            d="M70 50 Q130 34 190 50 L182 228 Q130 238 78 228 Z"
            fill={`url(#fabric-${garmentType})`}
            stroke={stroke}
            strokeWidth="2"
          />
          {/* Collar / Mock Neck */}
          {garmentType === 'knit' ? (
            <rect x="104" y="28" width="52" height="22" rx="6" fill={shade} stroke={stroke} strokeWidth="1.5" />
          ) : (
            <g>
              <path d="M104 38 L130 68 L98 62 Z" fill={highlight} stroke={stroke} strokeWidth="1.5" />
              <path d="M156 38 L130 68 L162 62 Z" fill={highlight} stroke={stroke} strokeWidth="1.5" />
              <line x1="130" y1="68" x2="130" y2="230" stroke={stroke} strokeOpacity="0.45" strokeWidth="1.5" />
            </g>
          )}
        </g>
      )}

      {garmentType === 'trousers' && (
        <g>
          {/* Waistband */}
          <rect x="74" y="128" width="112" height="18" rx="3" fill={shade} stroke={stroke} strokeWidth="2" />
          {/* Left & Right Wide Legs */}
          <path
            d="M74 146 L130 146 L124 324 L62 324 Z"
            fill={`url(#fabric-${garmentType})`}
            stroke={stroke}
            strokeWidth="2"
          />
          <path
            d="M130 146 L186 146 L198 324 L136 324 Z"
            fill={`url(#fabric-${garmentType})`}
            stroke={stroke}
            strokeWidth="2"
          />
          {/* Center pleats */}
          <line x1="98" y1="152" x2="92" y2="318" stroke={highlight} strokeOpacity="0.4" strokeWidth="2" />
          <line x1="162" y1="152" x2="168" y2="318" stroke={highlight} strokeOpacity="0.4" strokeWidth="2" />
        </g>
      )}
    </svg>
  );
}
