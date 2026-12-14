import React from 'react';
import { CustomSpritesMap } from '../utils/spriteStore';
import { PixelSprite, TITLE_BACKDROP_ART } from './PixelSprite';
import { PixelTorch } from './PixelTorch';
import { PixelUiIcon } from './PixelUiIcon';

export type OrientationPref = 'auto' | 'portrait' | 'landscape';

interface TitleScreenProps {
  onEnterLobby: () => void;
  orientationPref: OrientationPref;
  onCycleOrientation: () => void;
  muted: boolean;
  onToggleMute: () => void;
  customSprites: CustomSpritesMap;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  onEnterLobby,
  orientationPref,
  onCycleOrientation,
  muted,
  onToggleMute,
  customSprites,
}) => {
  return (
    <div className="relative min-h-screen w-full overflow-hidden bg-[#14161F] flex flex-col justify-between">
      {/* Pixel Key-Art Cavern Backdrop */}
      <img
        src={TITLE_BACKDROP_ART}
        alt="Cavern of the Dragon Hoard"
        referrerPolicy="no-referrer"
        className="absolute inset-0 w-full h-full object-cover pixelated opacity-70"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-[#14161F] via-[#14161F]/65 to-[#14161F]/50" />

      {/* Discreet Top-Right Orientation & Audio Toggles */}
      <header className="relative z-10 flex items-center justify-end gap-2.5 px-4 sm:px-6 pt-4">
        <button
          type="button"
          onClick={onCycleOrientation}
          aria-label={`Orientation: ${orientationPref}`}
          className="min-h-[44px] min-w-[44px] px-3 bg-[#1C202E]/95 hover:bg-[#262B3D] text-[#F3EAD8] text-xs font-sans font-semibold pixel-btn flex items-center justify-center gap-2 cursor-pointer"
        >
          <PixelUiIcon name="device" className="w-4 h-4 text-amber-400" />
          <span className="capitalize">{orientationPref}</span>
        </button>

        <button
          type="button"
          onClick={onToggleMute}
          aria-label={muted ? 'Unmute audio' : 'Mute audio'}
          className="min-h-[44px] min-w-[44px] bg-[#1C202E]/95 hover:bg-[#262B3D] text-[#F3EAD8] pixel-btn flex items-center justify-center cursor-pointer"
        >
          {muted ? (
            <PixelUiIcon name="volume-off" className="w-4 h-4 text-slate-400" />
          ) : (
            <PixelUiIcon name="volume-on" className="w-4 h-4 text-amber-400" />
          )}
        </button>
      </header>

      {/* Clean Hero Centerpiece */}
      <main className="relative z-10 flex-1 flex flex-col items-center justify-center px-4 py-8 text-center">
        {/* Anchored Cavern Wall Torches */}
        <div className="relative max-w-3xl w-full flex flex-col items-center">
          <PixelTorch className="hidden md:block absolute left-2 top-1/2 -translate-y-1/2" />
          <PixelTorch mirror className="hidden md:block absolute right-2 top-1/2 -translate-y-1/2" />

          {/* Unified 8x8 Characters & 16x16 Treasure Showcase (pixelScale=6 -> zero mixels) */}
          <div className="flex items-end justify-center gap-5 sm:gap-7 mb-6">
            <div className="animate-pixel-idle">
              <PixelSprite slot="miner" customSprites={customSprites} pixelScale={6} />
            </div>
            <div className="animate-pixel-idle" style={{ animationDelay: '0.25s' }}>
              <PixelSprite slot="engineer" customSprites={customSprites} pixelScale={6} />
            </div>
            <div className="animate-pixel-idle" style={{ animationDelay: '0.5s' }}>
              <PixelSprite slot="knight" customSprites={customSprites} pixelScale={6} />
            </div>
            <div className="hidden sm:block pl-4 border-l-2 border-[#3A415C]">
              <PixelSprite slot="treasure" customSprites={customSprites} pixelScale={5} />
            </div>
          </div>

          {/* Bespoke Pixel Title Lockup */}
          <div className="max-w-2xl w-full mb-7">
            <svg
              viewBox="0 0 640 120"
              className="w-full h-auto drop-shadow-[0_6px_0_rgba(0,0,0,0.9)]"
              role="img"
              aria-label="The Matrix's Adventure - Decode your way to the treasure"
            >
              <rect x="8" y="8" width="624" height="104" fill="#14161F" fillOpacity="0.88" />
              <rect x="8" y="8" width="624" height="4" fill="#F59E0B" />
              <rect x="8" y="108" width="624" height="4" fill="#B45309" />
              <rect x="8" y="8" width="4" height="104" fill="#D97706" />
              <rect x="628" y="8" width="4" height="104" fill="#D97706" />
              <text
                x="320"
                y="54"
                textAnchor="middle"
                fill="#F59E0B"
                fontFamily="Silkscreen, monospace"
                fontWeight="700"
                fontSize="28"
                letterSpacing="1.5"
              >
                THE MATRIX&apos;S ADVENTURE
              </text>
              <text
                x="320"
                y="88"
                textAnchor="middle"
                fill="#F3EAD8"
                fontFamily="Pixelify Sans, monospace"
                fontWeight="700"
                fontSize="18"
              >
                Decode your way to the treasure
              </text>
            </svg>
          </div>

          {/* Primary Start CTA */}
          <button
            type="button"
            onClick={onEnterLobby}
            className="min-h-[54px] px-9 bg-amber-500 hover:bg-amber-400 text-[#14161F] font-pixel text-base tracking-wide pixel-btn-gold flex items-center gap-3 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <PixelUiIcon name="play" className="w-5 h-5" />
            <span>Enter Lobby</span>
          </button>
        </div>
      </main>

      <div className="h-6" />
    </div>
  );
};
