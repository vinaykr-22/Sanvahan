import React from 'react';

export default function SanvahanLogo({ height = 30, showSubtitle = true }) {
  // Calculated viewBox aspect ratio: 310 x 56 (with subtitle) or 310 x 38 (without subtitle)
  const viewBoxHeight = showSubtitle ? 56 : 38;
  const viewBoxWidth = 310;
  const width = (height / viewBoxHeight) * viewBoxWidth;

  return (
    <svg 
      width={width} 
      height={height} 
      viewBox={`0 0 ${viewBoxWidth} ${viewBoxHeight}`} 
      fill="none" 
      xmlns="http://www.w3.org/2000/svg"
      style={{ overflow: 'visible' }}
    >
      {/* --- LETTER S --- */}
      <g transform="translate(0, 0)">
        {/* Top orange/yellow pill */}
        <rect x="2" y="3" width="22" height="14" rx="7" fill="#E5A93C" />
        {/* Bottom teal pill */}
        <rect x="8" y="19" width="22" height="14" rx="7" fill="#10829B" />
        {/* Intersecting dark blue square */}
        <rect x="8" y="13" width="14" height="10" fill="#0A2240" />
      </g>

      {/* --- LETTER A --- */}
      <g transform="translate(36, 0)">
        {/* Left half cyan */}
        <polygon points="0,36 18,0 18,36" fill="#10829B" />
        {/* Right half green */}
        <polygon points="18,0 36,36 18,36" fill="#22C55E" />
        {/* Inner dark wedge */}
        <polygon points="12,18 18,30 24,18" fill="#070a13" />
      </g>

      {/* --- LETTER N --- */}
      <g transform="translate(78, 0)">
        {/* Left red bar */}
        <rect x="0" y="0" width="10" height="36" fill="#EF4444" />
        {/* Slanted blue bar connection */}
        <polygon points="10,0 24,36 14,36 10,14" fill="#0A2240" />
        {/* Slanted blue bar overlay */}
        <polygon points="10,0 24,36 24,0" fill="#0A2240" />
        {/* Right red bar */}
        <rect x="24" y="0" width="10" height="36" fill="#EF4444" />
      </g>

      {/* --- LETTER V --- */}
      <g transform="translate(118, 0)">
        {/* Left half orange */}
        <polygon points="0,0 18,36 18,0" fill="#E5A93C" />
        {/* Right half teal */}
        <polygon points="18,36 36,0 18,0" fill="#10829B" />
        {/* Inner dark wedge */}
        <polygon points="12,14 18,0 24,14" fill="#0A2240" />
      </g>

      {/* --- LETTER A --- */}
      <g transform="translate(160, 0)">
        {/* Left half cyan */}
        <polygon points="0,36 18,0 18,36" fill="#10829B" />
        {/* Right half green */}
        <polygon points="18,0 36,36 18,36" fill="#22C55E" />
        {/* Inner dark wedge */}
        <polygon points="12,18 18,30 24,18" fill="#070a13" />
      </g>

      {/* --- LETTER H --- */}
      <g transform="translate(202, 0)">
        {/* Left column (orange top, yellow bottom) */}
        <rect x="0" y="0" width="10" height="18" fill="#E5A93C" />
        <rect x="0" y="18" width="10" height="18" fill="#FFB800" />
        {/* Right column (light blue top, dark blue bottom) */}
        <rect x="16" y="0" width="10" height="18" fill="#10829B" />
        <rect x="16" y="18" width="10" height="18" fill="#0A2240" />
        {/* Middle red crossbar */}
        <rect x="10" y="14" width="6" height="8" fill="#EF4444" />
      </g>

      {/* --- LETTER A --- */}
      <g transform="translate(234, 0)">
        {/* Left half cyan */}
        <polygon points="0,36 18,0 18,36" fill="#10829B" />
        {/* Right half green */}
        <polygon points="18,0 36,36 18,36" fill="#22C55E" />
        {/* Inner dark wedge */}
        <polygon points="12,18 18,30 24,18" fill="#070a13" />
      </g>

      {/* --- LETTER N --- */}
      <g transform="translate(276, 0)">
        {/* Left red bar */}
        <rect x="0" y="0" width="10" height="36" fill="#EF4444" />
        {/* Slanted blue bar connection */}
        <polygon points="10,0 24,36 14,36 10,14" fill="#0A2240" />
        {/* Slanted blue bar overlay */}
        <polygon points="10,0 24,36 24,0" fill="#0A2240" />
        {/* Right red bar */}
        <rect x="24" y="0" width="10" height="36" fill="#EF4444" />
      </g>

      {/* --- SUBTITLE --- */}
      {showSubtitle && (
        <g transform="translate(0, 40)">
          {/* Left and Right lines */}
          <line x1="2" y1="10" x2="36" y2="10" stroke="#94a3b8" strokeWidth="1" opacity="0.4" />
          <line x1="274" y1="10" x2="308" y2="10" stroke="#94a3b8" strokeWidth="1" opacity="0.4" />
          {/* Subtitle Text */}
          <text 
            x="155" 
            y="13" 
            fill="#94a3b8" 
            fontSize="10" 
            fontWeight="600" 
            fontFamily="Inter, sans-serif" 
            letterSpacing="2.6" 
            textAnchor="middle"
          >
            LOGISTICS PRIVATE LIMITED
          </text>
        </g>
      )}
    </svg>
  );
}
