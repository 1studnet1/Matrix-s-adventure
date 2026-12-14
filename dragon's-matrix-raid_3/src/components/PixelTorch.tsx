import React from 'react';

interface PixelTorchProps {
  className?: string;
}

export const PixelTorch: React.FC<PixelTorchProps> = ({ className = '' }) => (
  <div
    className={`relative w-6 h-12 pointer-events-none select-none ${className}`}
    aria-hidden="true"
  >
    {/* Warm Radial Cavern Halo */}
    <div
      className="absolute -left-5 -top-5 w-16 h-16 rounded-full pointer-events-none animate-torch"
      style={{
        background:
          'radial-gradient(circle, rgba(251, 146, 60, 0.34) 0%, rgba(245, 158, 11, 0.12) 45%, transparent 72%)',
      }}
    />

    {/* Crisp Pixel-Art Torch & Iron Sconce (aligned to 2px pixel steps) */}
    <svg
      viewBox="0 0 12 24"
      className="relative w-full h-full pixelated"
      shapeRendering="crispEdges"
    >
      {/* Animated Flame Outer (Orange) */}
      <g className="animate-torch" style={{ transformOrigin: '6px 8px' }}>
        <rect x="5" y="1" width="2" height="2" fill="#F97316" />
        <rect x="4" y="3" width="4" height="3" fill="#EA580C" />
        <rect x="3" y="5" width="6" height="4" fill="#F97316" />
        {/* Flame Inner Core (Gold/Yellow) */}
        <rect x="5" y="4" width="2" height="4" fill="#FDE047" />
        <rect x="4" y="6" width="4" height="2" fill="#FEF08A" />
      </g>

      {/* Iron Cup / Sconce Rim */}
      <rect x="3" y="9" width="6" height="2" fill="#64748B" />
      <rect x="4" y="11" width="4" height="2" fill="#334155" />

      {/* Wooden Handle */}
      <rect x="5" y="13" width="2" height="8" fill="#78350F" />
      <rect x="5" y="15" width="1" height="4" fill="#B45309" />

      {/* Wall Bracket */}
      <rect x="2" y="14" width="8" height="2" fill="#475569" />
      <rect x="3" y="16" width="6" height="2" fill="#1E293B" />
    </svg>
  </div>
);
