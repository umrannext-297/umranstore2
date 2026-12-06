import React from 'react';

interface GarmentGraphicProps {
  type: 'blouse' | 'knit' | 'skirt' | 'hijab' | 'kurta' | 'jacket' | 'pants' | 'tote';
  colorHex?: string;
  code?: string;
  className?: string;
  isHovered?: boolean;
}

export const GarmentGraphic: React.FC<GarmentGraphicProps> = ({
  type,
  colorHex = '#F3E398',
  code = 'UMR-MOD-01',
  className = '',
  isHovered = false,
}) => {
  // Determine stroke contrast based on fill color brightness
  const isDark = ['#4A3B32', '#232220', '#6E6359', '#7D876E'].includes(colorHex.toUpperCase());
  const strokeColor = isDark ? 'rgba(255,255,255,0.28)' : 'rgba(24,23,21,0.28)';
  const detailStroke = isDark ? 'rgba(255,255,255,0.45)' : 'rgba(24,23,21,0.45)';

  return (
    <div
      className={`relative w-full h-full bg-[#F2EDE4] flex items-center justify-center overflow-hidden transition-transform duration-500 select-none ${className}`}
    >
      {/* Background Architectural Swiss Grid Lines */}
      <div className="absolute inset-0 opacity-30 pointer-events-none">
        <svg className="w-full h-full" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <pattern id={`grid-${code}`} width="28" height="28" patternUnits="userSpaceOnUse">
              <path d="M 28 0 L 0 0 0 28" fill="none" stroke="#4A3B32" strokeWidth="0.4" strokeOpacity="0.25" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill={`url(#grid-${code})`} />
        </svg>
      </div>

      {/* Swiss Crosshairs & Coordinate Accents */}
      <div className="absolute top-3 left-3 text-[9px] font-mono-code text-[#4A3B32]/50 tracking-wider">
        + MODEST SPEC
      </div>
      <div className="absolute top-3 right-3 text-[9px] font-mono-code text-[#4A3B32]/50 tracking-widest uppercase">
        {code}
      </div>
      <div className="absolute bottom-3 left-3 text-[9px] font-jp text-[#4A3B32]/45 tracking-widest">
        礼節と美学
      </div>
      <div className="absolute bottom-3 right-3 flex items-center gap-1 opacity-40">
        <div className="h-3.5 flex items-end gap-[1.5px]">
          {[2, 1, 3, 1, 4, 2, 3, 1, 2, 2, 4, 1].map((w, i) => (
            <div key={i} className="bg-[#181715]" style={{ width: `${w}px`, height: '12px' }} />
          ))}
        </div>
      </div>

      {/* Garment Silhouette Vector Rendering */}
      <div
        className={`relative z-10 transition-transform duration-500 ease-out ${
          isHovered ? 'scale-105 -translate-y-0.5' : 'scale-100'
        }`}
      >
        {type === 'blouse' && (
          <div className="relative w-44 h-44 flex items-center justify-center">
            {/* Long-sleeve Modest Scallop Blouse */}
            <svg viewBox="0 0 200 200" className="w-40 h-40 drop-shadow-[0_12px_20px_rgba(74,59,50,0.16)]">
              {/* Long sleeves + relaxed A-line body */}
              <path
                d="M 65 40 L 85 36 L 115 36 L 135 40 L 178 115 L 158 122 L 138 75 L 142 168 L 58 168 L 62 75 L 42 122 L 22 115 Z"
                fill={colorHex}
                stroke={strokeColor}
                strokeWidth="2"
                strokeLinejoin="round"
              />
              {/* Closed modest collar */}
              <path d="M 85 36 Q 100 44 115 36" fill="none" stroke={detailStroke} strokeWidth="2.5" />
              {/* Scalloped front placket line */}
              <path
                d="M 100 42 Q 106 50 100 58 Q 106 66 100 74 Q 106 82 100 90 Q 106 98 100 106 Q 106 114 100 122 Q 106 130 100 138 Q 106 146 100 154 L 100 168"
                fill="none"
                stroke={detailStroke}
                strokeWidth="1.5"
              />
              {/* Minimalist buttons */}
              {[54, 72, 90, 108, 126, 144].map((y) => (
                <circle key={y} cx="96" cy={y} r="2" fill={detailStroke} />
              ))}
            </svg>
          </div>
        )}

        {type === 'knit' && (
          <div className="relative w-44 h-44 flex items-center justify-center">
            {/* Modest Asymmetric Button High-Neck Knit */}
            <svg viewBox="0 0 200 200" className="w-40 h-40 drop-shadow-[0_12px_20px_rgba(74,59,50,0.16)]">
              {/* High neck collar */}
              <rect x="82" y="28" width="36" height="14" rx="2" fill={colorHex} stroke={strokeColor} strokeWidth="2" />
              {/* Loose long-sleeve knit body */}
              <path
                d="M 62 42 L 138 42 L 176 116 L 156 123 L 138 78 L 138 166 L 62 166 L 62 78 L 44 123 L 24 116 Z"
                fill={colorHex}
                stroke={strokeColor}
                strokeWidth="2"
                strokeLinejoin="round"
              />
              {/* Asymmetric side placket */}
              <line x1="118" y1="42" x2="124" y2="166" stroke={detailStroke} strokeWidth="1.5" />
              {[54, 74, 94, 114, 134, 154].map((y, idx) => (
                <circle key={y} cx={118 + idx * 1} cy={y} r="2.2" fill={detailStroke} />
              ))}
              {/* Ribbed hem */}
              <line x1="62" y1="156" x2="138" y2="156" stroke={strokeColor} strokeWidth="1.5" />
            </svg>
          </div>
        )}

        {type === 'skirt' && (
          <div className="relative w-44 h-44 flex items-center justify-center">
            {/* Full-Length Pleated Modest Maxi Skirt */}
            <svg viewBox="0 0 200 200" className="w-40 h-40 drop-shadow-[0_12px_20px_rgba(74,59,50,0.16)]">
              {/* Waistband */}
              <rect x="70" y="30" width="60" height="12" fill={colorHex} stroke={strokeColor} strokeWidth="2" />
              {/* Long flowing A-line zero-slit skirt */}
              <path
                d="M 70 42 L 130 42 L 154 174 L 46 174 Z"
                fill={colorHex}
                stroke={strokeColor}
                strokeWidth="2"
                strokeLinejoin="round"
              />
              {/* Fine pleats */}
              {[80, 90, 100, 110, 120].map((x, idx) => (
                <line
                  key={x}
                  x1={x}
                  y1="42"
                  x2={62 + idx * 19}
                  y2="174"
                  stroke={detailStroke}
                  strokeWidth="1"
                  strokeOpacity="0.5"
                />
              ))}
            </svg>
          </div>
        )}

        {type === 'hijab' && (
          <div className="relative w-44 h-44 flex items-center justify-center">
            {/* Labuh Shawl / Bawal Folded Silhouette */}
            <svg viewBox="0 0 200 200" className="w-40 h-40 drop-shadow-[0_12px_20px_rgba(74,59,50,0.16)]">
              {/* Draping hijab frame covering chest */}
              <path
                d="M 100 32 C 125 32 138 54 138 82 C 138 106 150 132 152 158 C 124 166 76 166 48 158 C 50 132 62 106 62 82 C 62 54 75 32 100 32 Z"
                fill={colorHex}
                stroke={strokeColor}
                strokeWidth="2"
              />
              {/* Inner face oval */}
              <ellipse cx="100" cy="70" rx="22" ry="27" fill="#F2EDE4" stroke={detailStroke} strokeWidth="1.5" />
              {/* Chest-covering drape fold */}
              <path
                d="M 66 96 Q 100 124 134 96"
                fill="none"
                stroke={detailStroke}
                strokeWidth="1.5"
              />
              <path
                d="M 56 135 Q 100 155 144 135"
                fill="none"
                stroke={detailStroke}
                strokeWidth="1"
                strokeDasharray="3 3"
              />
            </svg>
          </div>
        )}

        {type === 'kurta' && (
          <div className="relative w-44 h-44 flex items-center justify-center">
            {/* Longline Boxy Modest Kurta Tee for Men */}
            <svg viewBox="0 0 200 200" className="w-40 h-40 drop-shadow-[0_12px_20px_rgba(74,59,50,0.16)]">
              <path
                d="M 60 38 L 86 38 C 89 47 111 47 114 38 L 140 38 L 176 74 L 154 94 L 140 82 L 140 172 L 60 172 L 60 82 L 46 94 L 24 74 Z"
                fill={colorHex}
                stroke={strokeColor}
                strokeWidth="2"
              />
              {/* Mandarin collar placket */}
              <line x1="100" y1="45" x2="100" y2="85" stroke={detailStroke} strokeWidth="2" />
              <circle cx="100" cy="56" r="1.8" fill={detailStroke} />
              <circle cx="100" cy="72" r="1.8" fill={detailStroke} />
              {/* Side slits for movement/rukuk comfort */}
              <line x1="60" y1="150" x2="60" y2="172" stroke={detailStroke} strokeWidth="2.5" />
              <line x1="140" y1="150" x2="140" y2="172" stroke={detailStroke} strokeWidth="2.5" />
            </svg>
          </div>
        )}

        {type === 'pants' && (
          <div className="relative w-44 h-44 flex items-center justify-center">
            <svg viewBox="0 0 200 200" className="w-40 h-40 drop-shadow-[0_12px_20px_rgba(74,59,50,0.16)]">
              <path d="M 65 32 L 135 32 L 135 44 L 65 44 Z" fill={colorHex} stroke={strokeColor} strokeWidth="2" />
              <path
                d="M 65 44 L 135 44 L 146 172 L 106 172 L 100 94 L 94 172 L 54 172 Z"
                fill={colorHex}
                stroke={strokeColor}
                strokeWidth="2"
              />
              <line x1="82" y1="44" x2="76" y2="172" stroke={detailStroke} strokeWidth="1.2" />
              <line x1="118" y1="44" x2="124" y2="172" stroke={detailStroke} strokeWidth="1.2" />
            </svg>
          </div>
        )}

        {type === 'jacket' && (
          <div className="relative w-44 h-44 flex items-center justify-center">
            <svg viewBox="0 0 200 200" className="w-40 h-40 drop-shadow-[0_12px_20px_rgba(74,59,50,0.16)]">
              <path
                d="M 52 38 L 148 38 L 180 108 L 154 116 L 142 76 L 142 172 L 58 172 L 58 76 L 46 116 L 20 108 Z"
                fill={colorHex}
                stroke={strokeColor}
                strokeWidth="2"
              />
              <path d="M 76 38 L 112 106 L 112 172" fill="none" stroke={detailStroke} strokeWidth="2" />
              <path d="M 124 38 L 88 106" fill="none" stroke={detailStroke} strokeWidth="1.5" />
            </svg>
          </div>
        )}

        {type === 'tote' && (
          <div className="relative w-44 h-44 flex items-center justify-center">
            <svg viewBox="0 0 200 200" className="w-40 h-40 drop-shadow-[0_12px_20px_rgba(74,59,50,0.16)]">
              <path
                d="M 75 76 L 75 34 C 75 24 125 24 125 34 L 125 76"
                fill="none"
                stroke={detailStroke}
                strokeWidth="4"
              />
              <rect x="55" y="76" width="90" height="94" rx="2" fill={colorHex} stroke={strokeColor} strokeWidth="2" />
              <text x="65" y="102" fill={isDark ? '#FAF9F6' : '#181715'} fontSize="8" fontWeight="bold" fontFamily="sans-serif">
                UMRAN
              </text>
              <text x="65" y="114" fill={detailStroke} fontSize="5" fontFamily="monospace">
                MODEST ARCHIVE
              </text>
            </svg>
          </div>
        )}
      </div>

      {/* Bottom Swiss Spec Label */}
      <div className="absolute bottom-2.5 left-1/2 -translate-x-1/2 text-[9px] font-mono-code text-[#4A3B32]/80 bg-[#FAF9F6]/90 px-2 py-0.5 border border-[#4A3B32]/20 uppercase tracking-wider">
        {type.toUpperCase()} · SYAR'I FIT
      </div>
    </div>
  );
};
