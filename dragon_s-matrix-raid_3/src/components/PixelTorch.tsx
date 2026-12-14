import React from 'react';
import { TORCH_SPRITE } from '../assets/sprites/monsterSprites';

interface PixelTorchProps {
  className?: string;
  /** Flip horizontally so the flame leans toward the room on right-hand walls. */
  mirror?: boolean;
}

// Where the flame sits inside the 8x8 sprite (top-right), used to anchor the glow.
const FLAME_X_PCT = 69;
const FLAME_Y_PCT = 19;

export const PixelTorch: React.FC<PixelTorchProps> = ({ className = '', mirror = false }) => {
  const fx = mirror ? 100 - FLAME_X_PCT : FLAME_X_PCT;
  return (
    <div
      className={`relative w-10 h-10 pointer-events-none select-none ${className}`}
      aria-hidden="true"
    >
      {/* Wide warm halo cast onto the wall */}
      <div
        className="absolute w-36 h-36 rounded-full animate-torch-light"
        style={{
          left: `${fx}%`,
          top: `${FLAME_Y_PCT}%`,
          transform: 'translate(-50%, -50%)',
          background:
            'radial-gradient(circle, rgba(255,170,70,0.38) 0%, rgba(251,146,60,0.16) 38%, transparent 70%)',
        }}
      />
      {/* Tight bright core right on the flame */}
      <div
        className="absolute w-10 h-10 rounded-full animate-torch-light"
        style={{
          left: `${fx}%`,
          top: `${FLAME_Y_PCT}%`,
          transform: 'translate(-50%, -50%)',
          animationDelay: '0.35s',
          background:
            'radial-gradient(circle, rgba(255,230,150,0.75) 0%, rgba(255,190,80,0.25) 50%, transparent 75%)',
          mixBlendMode: 'screen',
        }}
      />
      {/* Torch sprite (transparent background) */}
      <img
        src={TORCH_SPRITE}
        alt=""
        draggable={false}
        className="relative w-full h-full pixelated animate-torch-flame"
        style={{ transform: mirror ? 'scaleX(-1)' : undefined }}
      />
    </div>
  );
};
