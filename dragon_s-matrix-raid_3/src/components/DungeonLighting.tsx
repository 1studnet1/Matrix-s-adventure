import React from 'react';

/**
 * Atmospheric lighting for the dungeon battle scene.
 * - Warm, independently flickering light pools around each wall torch
 * - Warm glow washing along the floor beneath the torches
 * - Soft vignette that darkens the corners so the lit centre pops
 * Sits above the sprites (so they get tinted by torchlight) and below the HUD bars.
 */
export const DungeonLighting: React.FC<{ isPortrait?: boolean }> = ({ isPortrait = false }) => {
  const torchY = isPortrait ? 34 : 38; // % from top, roughly where the torch flames burn
  const poolSize = isPortrait ? '78% 95%' : '58% 82%';
  return (
    <>
      {/* Left torch light pool */}
      <div
        className="absolute inset-0 pointer-events-none z-[11] animate-light-flicker"
        style={{
          mixBlendMode: 'screen',
          background: `radial-gradient(ellipse ${poolSize} at 3% ${torchY}%, rgba(255,166,64,0.36) 0%, rgba(255,120,40,0.13) 42%, transparent 75%)`,
        }}
      />
      {/* Right torch light pool (offset flicker so they never pulse in sync) */}
      <div
        className="absolute inset-0 pointer-events-none z-[11] animate-light-flicker"
        style={{
          mixBlendMode: 'screen',
          animationDelay: '0.55s',
          animationDuration: '1.9s',
          background: `radial-gradient(ellipse ${poolSize} at 97% ${torchY}%, rgba(255,166,64,0.36) 0%, rgba(255,120,40,0.13) 42%, transparent 75%)`,
        }}
      />
      {/* Light washing across the floor */}
      <div
        className="absolute inset-x-0 bottom-0 h-1/3 pointer-events-none z-[11] animate-light-flicker"
        style={{
          mixBlendMode: 'screen',
          animationDelay: '0.2s',
          background:
            'radial-gradient(ellipse 45% 100% at 8% 100%, rgba(251,146,60,0.22), transparent 70%), radial-gradient(ellipse 45% 100% at 92% 100%, rgba(251,146,60,0.22), transparent 70%)',
        }}
      />
      {/* Vignette: dark corners, lit centre */}
      <div
        className="absolute inset-0 pointer-events-none z-[12]"
        style={{
          background:
            'radial-gradient(ellipse at 50% 46%, rgba(0,0,0,0) 42%, rgba(4,5,10,0.6) 100%)',
        }}
      />
    </>
  );
};
