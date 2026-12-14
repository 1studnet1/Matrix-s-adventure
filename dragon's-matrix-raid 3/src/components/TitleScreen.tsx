import React from 'react';
import { RoleSkinsMap } from '../shared/types';
import { CustomSpritesMap } from '../utils/spriteStore';
import { PixelSprite } from './PixelSprite';
import { PixelTorch } from './PixelTorch';
import { PixelUiIcon } from './PixelUiIcon';

export type OrientationPref = 'auto' | 'portrait' | 'landscape';

interface TitleScreenProps {
  onEnterLobby: () => void;
  onOpenSkins?: () => void;
  onOpenMusicSettings?: () => void;
  orientationPref: OrientationPref;
  onCycleOrientation: () => void;
  muted: boolean;
  onToggleMute: () => void;
  musicMuted?: boolean;
  onToggleMusicMute?: () => void;
  customSprites: CustomSpritesMap;
  roleSkins?: RoleSkinsMap;
}

const TITLE_WALL_BG =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 16 16' shape-rendering='crispEdges'%3E%3Crect width='16' height='16' fill='%230D1018'/%3E%3Crect x='0' y='0' width='7' height='7' fill='%23151926'/%3E%3Crect x='8' y='0' width='8' height='7' fill='%23121622'/%3E%3Crect x='1' y='1' width='5' height='1' fill='%231E2436'/%3E%3Crect x='9' y='2' width='5' height='1' fill='%231A1F30'/%3E%3Crect x='0' y='8' width='3' height='7' fill='%23121622'/%3E%3Crect x='4' y='8' width='7' height='7' fill='%23151926'/%3E%3Crect x='12' y='8' width='4' height='7' fill='%23121622'/%3E%3Crect x='5' y='9' width='5' height='1' fill='%231E2436'/%3E%3Crect x='0' y='7' width='16' height='1' fill='%23080A10'/%3E%3Crect x='0' y='15' width='16' height='1' fill='%23080A10'/%3E%3C/svg%3E\")";

const TITLE_FLOOR_BG =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='8' viewBox='0 0 16 8' shape-rendering='crispEdges'%3E%3Crect width='16' height='8' fill='%23151926'/%3E%3Crect x='0' y='0' width='7' height='3' fill='%231E2438'/%3E%3Crect x='8' y='0' width='7' height='3' fill='%231A2030'/%3E%3Crect x='1' y='0' width='5' height='1' fill='%2329314B'/%3E%3Crect x='9' y='0' width='5' height='1' fill='%23242B42'/%3E%3Crect x='0' y='4' width='3' height='3' fill='%231A2030'/%3E%3Crect x='4' y='4' width='7' height='3' fill='%231E2438'/%3E%3Crect x='12' y='4' width='4' height='3' fill='%231A2030'/%3E%3Crect x='5' y='4' width='5' height='1' fill='%23272F47'/%3E%3C/svg%3E\")";

const TITLE_PILLAR_BG =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='6' height='8' viewBox='0 0 6 8' shape-rendering='crispEdges'%3E%3Crect width='6' height='8' fill='%2310131D'/%3E%3Crect x='1' y='0' width='4' height='3' fill='%23191E2E'/%3E%3Crect x='2' y='0' width='2' height='1' fill='%23252C42'/%3E%3Crect x='1' y='4' width='4' height='3' fill='%23161B29'/%3E%3Crect x='2' y='4' width='2' height='1' fill='%2321273B'/%3E%3C/svg%3E\")";

export const TitleScreen: React.FC<TitleScreenProps> = ({
  onEnterLobby,
  onOpenSkins,
  onOpenMusicSettings,
  orientationPref,
  onCycleOrientation,
  muted,
  onToggleMute,
  musicMuted = false,
  onToggleMusicMute,
  customSprites,
  roleSkins,
}) => {
  const bgScale = 5;

  return (
    <div className="relative min-h-screen w-full overflow-hidden bg-[#0D1018] flex flex-col justify-between">
      {/* Pixel-Scale-Matched Cavern Stone Wall Backdrop */}
      <div
        className="absolute inset-0 pointer-events-none pixelated"
        style={{
          backgroundImage: TITLE_WALL_BG,
          backgroundSize: `${16 * bgScale}px ${16 * bgScale}px`,
        }}
      />

      {/* Stepped Cavern Ceiling Archway & Stalactites (crispEdges) */}
      <svg
        viewBox="0 0 160 28"
        preserveAspectRatio="none"
        className="absolute inset-x-0 top-0 w-full h-24 sm:h-28 pointer-events-none pixelated"
        shapeRendering="crispEdges"
        aria-hidden="true"
      >
        <rect x="0" y="0" width="160" height="8" fill="#080A10" />
        <rect x="0" y="8" width="42" height="5" fill="#0A0D14" />
        <rect x="118" y="8" width="42" height="5" fill="#0A0D14" />
        <rect x="0" y="13" width="24" height="6" fill="#0C0F18" />
        <rect x="136" y="13" width="24" height="6" fill="#0C0F18" />
        <rect x="0" y="19" width="12" height="6" fill="#0F131D" />
        <rect x="148" y="19" width="12" height="6" fill="#0F131D" />
        {/* Hanging pixel stalactites */}
        <rect x="28" y="8" width="3" height="8" fill="#181D2B" />
        <rect x="29" y="16" width="1" height="4" fill="#181D2B" />
        <rect x="58" y="8" width="2" height="6" fill="#181D2B" />
        <rect x="102" y="8" width="2" height="7" fill="#181D2B" />
        <rect x="129" y="8" width="3" height="9" fill="#181D2B" />
        <rect x="130" y="17" width="1" height="3" fill="#181D2B" />
      </svg>

      {/* Left & Right Stone Pillars snapped to pixelScale */}
      <div
        className="hidden sm:block absolute left-0 top-0 pointer-events-none pixelated border-r-4 border-[#272F47]"
        style={{
          width: `${8 * bgScale}px`,
          bottom: `${22 * bgScale}px`,
          backgroundImage: TITLE_PILLAR_BG,
          backgroundSize: `${6 * bgScale}px ${8 * bgScale}px`,
        }}
      />
      <div
        className="hidden sm:block absolute right-0 top-0 pointer-events-none pixelated border-l-4 border-[#272F47]"
        style={{
          width: `${8 * bgScale}px`,
          bottom: `${22 * bgScale}px`,
          backgroundImage: TITLE_PILLAR_BG,
          backgroundSize: `${6 * bgScale}px ${8 * bgScale}px`,
        }}
      />

      {/* Stepped Pixel Flagstone Floor + Gold Hoard Mounds */}
      <div
        className="absolute inset-x-0 bottom-0 pointer-events-none pixelated"
        style={{
          height: `${22 * bgScale}px`,
          backgroundImage: TITLE_FLOOR_BG,
          backgroundSize: `${16 * bgScale}px ${8 * bgScale}px`,
          borderTop: `${bgScale}px solid #2C344F`,
        }}
      >
        <svg
          viewBox="0 0 160 24"
          preserveAspectRatio="none"
          className="w-full h-full pixelated"
          shapeRendering="crispEdges"
          aria-hidden="true"
        >
          {/* Left Gold Hoard Pile */}
          <rect x="6" y="14" width="28" height="10" fill="#B45309" />
          <rect x="10" y="10" width="20" height="6" fill="#D97706" />
          <rect x="14" y="7" width="12" height="4" fill="#F59E0B" />
          <rect x="17" y="5" width="6" height="2" fill="#FDE047" />
          <rect x="12" y="14" width="3" height="2" fill="#38BDF8" />
          <rect x="24" y="12" width="3" height="2" fill="#EF4444" />
          {/* Right Gold Hoard Pile */}
          <rect x="126" y="14" width="28" height="10" fill="#B45309" />
          <rect x="130" y="10" width="20" height="6" fill="#D97706" />
          <rect x="134" y="7" width="12" height="4" fill="#F59E0B" />
          <rect x="137" y="5" width="6" height="2" fill="#FDE047" />
          <rect x="132" y="13" width="3" height="2" fill="#10B981" />
          <rect x="145" y="14" width="3" height="2" fill="#FDE047" />
          {/* Center Hoard Glint */}
          <rect x="62" y="17" width="36" height="4" fill="#B45309" opacity="0.7" />
          <rect x="68" y="15" width="24" height="3" fill="#F59E0B" opacity="0.8" />
          <rect x="75" y="14" width="10" height="2" fill="#FDE047" opacity="0.9" />
        </svg>
      </div>

      {/* Stepped Pixel Torch Halos */}
      <div
        className="hidden md:block absolute pointer-events-none animate-torch"
        style={{
          left: `${10 * bgScale}px`,
          top: '36%',
          width: `${14 * bgScale}px`,
          height: `${14 * bgScale}px`,
          backgroundColor: 'rgba(245, 158, 11, 0.14)',
          boxShadow: `0 0 0 ${bgScale}px rgba(245, 158, 11, 0.08)`,
        }}
      />
      <div
        className="hidden md:block absolute pointer-events-none animate-torch"
        style={{
          right: `${10 * bgScale}px`,
          top: '36%',
          width: `${14 * bgScale}px`,
          height: `${14 * bgScale}px`,
          backgroundColor: 'rgba(245, 158, 11, 0.14)',
          boxShadow: `0 0 0 ${bgScale}px rgba(245, 158, 11, 0.08)`,
        }}
      />

      {/* Pixel Embers Snapped to bgScale */}
      <div
        className="hidden sm:block absolute left-1/4 bottom-24 bg-amber-300/80 animate-ember pointer-events-none"
        style={{ width: `${bgScale}px`, height: `${bgScale}px`, animationDelay: '0.2s' }}
      />
      <div
        className="hidden sm:block absolute right-1/4 bottom-28 bg-orange-400/80 animate-ember pointer-events-none"
        style={{ width: `${bgScale}px`, height: `${bgScale}px`, animationDelay: '1.1s' }}
      />

      {/* Top Navigation & Audio Toggles */}
      <header className="relative z-10 flex items-center justify-end gap-2 sm:gap-2.5 px-4 sm:px-6 pt-4 flex-wrap">
        {onOpenSkins && (
          <button
            type="button"
            onClick={onOpenSkins}
            className="min-h-[44px] px-3 bg-[#1C202E]/95 hover:bg-[#262B3D] text-amber-300 text-xs font-sans font-semibold pixel-btn flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
          >
            <PixelUiIcon name="sparkles" className="w-4 h-4" />
            <span>Skins</span>
          </button>
        )}

        {onOpenMusicSettings && (
          <button
            type="button"
            onClick={onOpenMusicSettings}
            className="min-h-[44px] px-3 bg-[#1C202E]/95 hover:bg-[#262B3D] text-emerald-300 text-xs font-sans font-semibold pixel-btn flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
          >
            <PixelUiIcon name="music" className="w-4 h-4" />
            <span>Music Settings</span>
          </button>
        )}

        <button
          type="button"
          onClick={onCycleOrientation}
          aria-label={`Orientation: ${orientationPref}`}
          className="min-h-[44px] min-w-[44px] px-3 bg-[#1C202E]/95 hover:bg-[#262B3D] text-[#F3EAD8] text-xs font-sans font-semibold pixel-btn flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
        >
          <PixelUiIcon name="device" className="w-4 h-4 text-amber-400" />
          <span className="capitalize">{orientationPref}</span>
        </button>

        {onToggleMusicMute && (
          <button
            type="button"
            onClick={onToggleMusicMute}
            aria-label={musicMuted ? 'Enable music' : 'Mute music'}
            className="min-h-[44px] px-3 bg-[#1C202E]/95 hover:bg-[#262B3D] text-[#F3EAD8] text-xs font-sans font-semibold pixel-btn flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
          >
            <PixelUiIcon
              name="music"
              className={`w-3.5 h-3.5 ${musicMuted || muted ? 'text-slate-400' : 'text-emerald-400'}`}
            />
            <span>{musicMuted ? 'BGM OFF' : 'BGM ON'}</span>
          </button>
        )}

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
          <PixelTorch className="hidden md:block absolute right-2 top-1/2 -translate-y-1/2" />

          {/* Unified 8x8 Characters & 16x16 Treasure Showcase (pixelScale=6 -> zero mixels) */}
          <div className="flex items-end justify-center gap-5 sm:gap-7 mb-6">
            <div className="animate-hero-idle">
              <PixelSprite
                slot="miner"
                skinId={roleSkins?.MINER}
                customSprites={customSprites}
                pixelScale={6}
              />
            </div>
            <div className="animate-hero-idle" style={{ animationDelay: '0.25s' }}>
              <PixelSprite
                slot="engineer"
                skinId={roleSkins?.ENGINEER}
                customSprites={customSprites}
                pixelScale={6}
              />
            </div>
            <div className="animate-hero-idle" style={{ animationDelay: '0.5s' }}>
              <PixelSprite
                slot="knight"
                skinId={roleSkins?.KNIGHT}
                customSprites={customSprites}
                pixelScale={6}
              />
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
              shapeRendering="crispEdges"
              role="img"
              aria-label="The Matrix's Adventure - Decode your way to the treasure"
            >
              <rect x="8" y="8" width="624" height="104" fill="#14161F" fillOpacity="0.92" />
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

