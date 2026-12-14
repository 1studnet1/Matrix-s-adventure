import React, { useEffect, useState } from 'react';
import { soundFX } from '../utils/sound';
import { CustomSpritesMap, SpriteSlotId } from '../utils/spriteStore';
import { PixelSprite } from './PixelSprite';
import { PixelTorch } from './PixelTorch';
import { PixelUiIcon } from './PixelUiIcon';

interface MatchIntroModalProps {
  roomName: string;
  teamName: string;
  /** The first monster this team will face. */
  firstMonster?: SpriteSlotId;
  customSprites: CustomSpritesMap;
  onComplete: () => void;
}

interface StoryBeat {
  chapter: string;
  title: string;
  text: string;
  scene: 'vault' | 'oaths' | 'gate';
}

const STORY_BEATS: StoryBeat[] = [
  {
    chapter: 'Chapter I',
    title: 'The Sealed Dragon Vault',
    text: 'Deep beneath Mount Cypher, the Pyre Elder Dragon locked the Royal Hoard behind shifting Hill-Matrix gates.',
    scene: 'vault',
  },
  {
    chapter: 'Chapter II',
    title: 'Three Oaths of the Raid',
    text: 'The Miner unearths hidden numbers. The Engineer forges the modular inverse. The Knight hurls decoded runes into monster armor.',
    scene: 'oaths',
  },
  {
    chapter: 'Chapter III',
    title: 'Enter the Crystal Tunnels',
    text: 'Torchlight flickers along the damp stone. A Cave Kobold guards the first gate — decode your way to the treasure!',
    scene: 'gate',
  },
];

export const MatchIntroModal: React.FC<MatchIntroModalProps> = ({
  roomName,
  teamName,
  firstMonster = 'kobold',
  customSprites,
  onComplete,
}) => {
  const [beatIdx, setBeatIdx] = useState(0);

  useEffect(() => {
    soundFX.roleGuide();
  }, [beatIdx]);

  const beat = STORY_BEATS[beatIdx];
  const isLast = beatIdx === STORY_BEATS.length - 1;

  const handleNext = () => {
    soundFX.tap();
    if (isLast) {
      soundFX.minerLock();
      onComplete();
    } else {
      setBeatIdx((i) => i + 1);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#07080D]/95 flex flex-col justify-between p-4 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Match Story Intro"
    >
      {/* Top Cinematic Letterbox Header */}
      <div className="max-w-3xl w-full mx-auto flex items-center justify-between gap-3 pt-1">
        <div className="text-xs sm:text-sm font-sans text-amber-300 truncate">
          {roomName} · {teamName}
        </div>
        <button
          type="button"
          onClick={() => {
            soundFX.tap();
            onComplete();
          }}
          className="min-h-[40px] px-3.5 bg-[#1C202E] hover:bg-[#262B3D] text-xs sm:text-sm font-sans font-semibold text-[#E2E8F0] pixel-btn flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
        >
          <PixelUiIcon name="fast-forward" className="w-3.5 h-3.5 text-amber-400" />
          <span>Skip Intro</span>
        </button>
      </div>

      {/* Center Cinematic Pixel Diorama */}
      <div className="max-w-3xl w-full mx-auto my-auto py-4">
        <div className="pixel-panel-gold overflow-hidden">
          {/* Pixel Stage Canvas */}
          <div className="relative min-h-[230px] sm:min-h-[260px] bg-[#10121A] border-b-2 border-[#2E354D] flex flex-col items-center justify-center p-6 overflow-hidden">
            {/* Cavern Glow */}
            <div
              className="absolute inset-0 pointer-events-none"
              style={{
                background:
                  beat.scene === 'vault'
                    ? 'radial-gradient(circle at 50% 45%, rgba(239,68,68,0.16) 0%, rgba(16,18,26,0.96) 72%)'
                    : beat.scene === 'oaths'
                      ? 'radial-gradient(circle at 50% 50%, rgba(245,158,11,0.16) 0%, rgba(16,18,26,0.96) 72%)'
                      : 'radial-gradient(circle at 50% 45%, rgba(16,185,129,0.16) 0%, rgba(16,18,26,0.96) 72%)',
              }}
            />
            {/* Stone Floor */}
            <div className="absolute inset-x-0 bottom-0 h-14 bg-[#1B1F2E] border-t-4 border-[#2E354D] pointer-events-none" />

            {/* Properly Anchored Wall Torches */}
            <PixelTorch className="absolute left-4 sm:left-8 top-1/2 -translate-y-1/2" />
            <PixelTorch mirror className="absolute right-4 sm:right-8 top-1/2 -translate-y-1/2" />

            {/* Beat Scene Sprites (strict uniform pixelScale=5) */}
            <div className="relative z-10 flex items-end justify-center gap-5 sm:gap-8">
              {beat.scene === 'vault' && (
                <>
                  <div className="animate-pixel-idle">
                    <PixelSprite slot="dragon" customSprites={customSprites} pixelScale={5} />
                  </div>
                  <div className="animate-pixel-idle" style={{ animationDelay: '0.25s' }}>
                    <PixelSprite slot="treasure" customSprites={customSprites} pixelScale={5} />
                  </div>
                </>
              )}

              {beat.scene === 'oaths' && (
                <>
                  <div className="flex flex-col items-center gap-1.5 animate-pixel-idle">
                    <PixelSprite slot="miner" customSprites={customSprites} pixelScale={5} />
                    <span className="font-sans font-semibold text-xs sm:text-sm text-amber-300">Miner</span>
                  </div>
                  <div
                    className="flex flex-col items-center gap-1.5 animate-pixel-idle"
                    style={{ animationDelay: '0.2s' }}
                  >
                    <PixelSprite slot="engineer" customSprites={customSprites} pixelScale={5} />
                    <span className="font-sans font-semibold text-xs sm:text-sm text-emerald-300">Engineer</span>
                  </div>
                  <div
                    className="flex flex-col items-center gap-1.5 animate-pixel-idle"
                    style={{ animationDelay: '0.4s' }}
                  >
                    <PixelSprite slot="knight" customSprites={customSprites} pixelScale={5} />
                    <span className="font-sans font-semibold text-xs sm:text-sm text-rose-300">Knight</span>
                  </div>
                </>
              )}

              {beat.scene === 'gate' && (
                <>
                  <div className="animate-march">
                    <PixelSprite slot="knight" customSprites={customSprites} pixelScale={5} />
                  </div>
                  <div className="animate-pixel-idle">
                    <PixelSprite slot={firstMonster} customSprites={customSprites} pixelScale={5} />
                  </div>
                </>
              )}
            </div>
          </div>

          {/* RPG Narration Box */}
          <div className="p-5 sm:p-6 bg-[#1C202E] space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <div className="text-xs sm:text-sm font-sans font-semibold text-amber-400">
                  {beat.chapter}
                </div>
                <h2 className="font-pixel text-base sm:text-lg text-white mt-0.5">
                  {beat.title}
                </h2>
              </div>
              <span className="font-pixel text-xs sm:text-sm text-[#CBD5E1] tabular-nums">
                {beatIdx + 1} / {STORY_BEATS.length}
              </span>
            </div>

            <p className="text-sm sm:text-base text-[#F3EAD8] leading-relaxed bg-[#10121A] border border-[#2E354D] p-4">
              {beat.text}
            </p>

            <div className="flex items-center justify-between gap-3 pt-1">
              {/* Chapter Step Pips (pure progress indicators, not pill metadata) */}
              <div className="flex items-center gap-2" aria-hidden="true">
                {STORY_BEATS.map((_, idx) => (
                  <div
                    key={idx}
                    className={`h-2 transition-all ${
                      idx === beatIdx
                        ? 'w-6 bg-amber-400'
                        : idx < beatIdx
                          ? 'w-3 bg-emerald-400'
                          : 'w-3 bg-[#3A415C]'
                    }`}
                  />
                ))}
              </div>

              <button
                type="button"
                onClick={handleNext}
                className="min-h-[48px] px-6 bg-amber-500 hover:bg-amber-400 text-[#14161F] font-pixel text-sm pixel-btn-gold flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
              >
                {isLast ? (
                  <>
                    <PixelUiIcon name="play" className="w-4 h-4" />
                    <span>Enter Cavern</span>
                  </>
                ) : (
                  <>
                    <span>Continue</span>
                    <PixelUiIcon name="chevron-right" className="w-4 h-4" />
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="h-4" />
    </div>
  );
};
