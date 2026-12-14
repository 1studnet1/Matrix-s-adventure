import React, { useState } from 'react';
import { ROLE_SKINS, Role, RoleSkinsMap } from '../shared/types';
import { soundFX } from '../utils/sound';
import {
  CustomSpritesMap,
  SpriteSlotId,
  readValidatedSpriteFile,
} from '../utils/spriteStore';
import { PixelSprite } from './PixelSprite';
import { PixelUiIcon } from './PixelUiIcon';

interface SkinSelectorModalProps {
  open: boolean;
  onClose: () => void;
  roleSkins: RoleSkinsMap;
  onSelectSkin: (role: Role, skinId: string) => void;
  customSprites: CustomSpritesMap;
  onUpdateSprite: (slot: SpriteSlotId, dataUrl: string | null) => void;
}

const ROLE_TABS: Array<{ role: Role; slot: SpriteSlotId; label: string; accent: string }> = [
  { role: 'MINER', slot: 'miner', label: 'Miner', accent: 'text-amber-300' },
  { role: 'ENGINEER', slot: 'engineer', label: 'Engineer', accent: 'text-emerald-300' },
  { role: 'KNIGHT', slot: 'knight', label: 'Knight', accent: 'text-rose-300' },
];

export const SkinSelectorModal: React.FC<SkinSelectorModalProps> = ({
  open,
  onClose,
  roleSkins,
  onSelectSkin,
  customSprites,
  onUpdateSprite,
}) => {
  const [activeRole, setActiveRole] = useState<Role>('MINER');
  const [uploadError, setUploadError] = useState<string | null>(null);

  if (!open) return null;

  const activeTab = ROLE_TABS.find((t) => t.role === activeRole) ?? ROLE_TABS[0];
  const skins = ROLE_SKINS[activeRole];
  const currentSkinId = roleSkins[activeRole] ?? 'classic';
  const currentSkin = skins.find((s) => s.id === currentSkinId) ?? skins[0];
  const hasCustomOverride = Boolean(customSprites[activeTab.slot]);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadError(null);
    try {
      const dataUrl = await readValidatedSpriteFile(file);
      onUpdateSprite(activeTab.slot, dataUrl);
      soundFX.minerLock();
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Failed to load sprite.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Role Skin Selector"
    >
      <div className="pixel-panel-gold max-w-xl w-full p-4 sm:p-5 space-y-4 my-auto">
        <div className="flex items-center justify-between gap-3 pb-3 border-b-2 border-[#2A3045]">
          <div className="flex items-center gap-2.5">
            <PixelUiIcon name="sparkles" className="w-4 h-4 text-amber-400" />
            <h2 className="font-pixel text-sm sm:text-base text-amber-400">
              Role Skins &amp; Sprites
            </h2>
          </div>
          <button
            type="button"
            onClick={() => {
              soundFX.tap();
              onClose();
            }}
            aria-label="Close Skin Selector"
            className="min-h-[40px] min-w-[40px] bg-[#262B3D] hover:bg-[#323850] pixel-btn flex items-center justify-center cursor-pointer"
          >
            <PixelUiIcon name="x" className="w-4 h-4" />
          </button>
        </div>

        {/* Role Selector Tabs */}
        <div className="grid grid-cols-3 gap-2">
          {ROLE_TABS.map((t) => {
            const active = t.role === activeRole;
            return (
              <button
                key={t.role}
                type="button"
                onClick={() => {
                  soundFX.tap();
                  setActiveRole(t.role);
                  setUploadError(null);
                }}
                className={`min-h-[46px] px-2.5 flex items-center justify-center gap-2 font-pixel text-xs cursor-pointer ${
                  active
                    ? 'bg-amber-500 text-[#14161F] pixel-btn-gold'
                    : 'bg-[#14161F] hover:bg-[#23283B] text-[#E2E8F0] pixel-btn'
                }`}
              >
                <PixelSprite
                  slot={t.slot}
                  skinId={roleSkins[t.role]}
                  customSprites={customSprites}
                  pixelScale={3}
                />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>

        {/* Live Animated Preview Stage */}
        <div className="bg-[#10121A] border-2 border-[#2E354D] p-4 flex flex-col sm:flex-row items-center gap-4">
          <div className="w-24 h-24 bg-[#171B28] pixel-border flex items-center justify-center shrink-0">
            <div className="animate-hero-idle">
              <PixelSprite
                slot={activeTab.slot}
                skinId={currentSkinId}
                customSprites={customSprites}
                pixelScale={8}
                alt={`${activeTab.label} preview`}
              />
            </div>
          </div>
          <div className="flex-1 text-center sm:text-left space-y-1">
            <div className={`font-pixel text-sm ${activeTab.accent}`}>
              {activeTab.label} · {hasCustomOverride ? 'Custom Sprite' : currentSkin.name}
            </div>
            <p className="text-xs sm:text-sm text-[#CBD5E1] leading-snug">
              Synced live across your party, the dungeon floor, and the Main Screen whenever you take the {activeTab.label} role.
            </p>
          </div>
        </div>

        {/* 4 Palette Skins for Active Role */}
        <div>
          <div className="text-xs font-sans font-bold text-[#E2E8F0] mb-2">
            Palette Skins ({activeTab.label})
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {skins.map((skin) => {
              const selected = currentSkinId === skin.id && !hasCustomOverride;
              return (
                <button
                  key={skin.id}
                  type="button"
                  onClick={() => {
                    soundFX.tap();
                    if (hasCustomOverride) {
                      onUpdateSprite(activeTab.slot, null);
                    }
                    onSelectSkin(activeRole, skin.id);
                  }}
                  className={`min-h-[82px] p-2.5 flex flex-col items-center justify-center gap-1.5 cursor-pointer ${
                    selected
                      ? 'bg-amber-500/20 pixel-border-gold text-amber-200'
                      : 'bg-[#14161F] hover:bg-[#23283B] pixel-btn text-[#E2E8F0]'
                  }`}
                >
                  <PixelSprite slot={activeTab.slot} skinId={skin.id} pixelScale={4} />
                  <div className="flex items-center gap-1.5">
                    <span
                      className="w-2.5 h-2.5 inline-block border border-black"
                      style={{ backgroundColor: skin.swatch }}
                    />
                    <span className="text-[11px] font-sans font-bold leading-tight text-center">
                      {skin.name}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Custom Base Sprite Upload + Clear Instructions */}
        <div className="bg-[#10121A] border-2 border-[#2E354D] p-3.5 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-xs font-sans font-bold text-emerald-300">
                Custom Base Sprite (8×8 PNG / WebP / GIF)
              </div>
              <div className="text-[11px] text-[#CBD5E1]">
                Replaces the base {activeTab.label} character sprite locally.
              </div>
            </div>
            <div className="flex items-center gap-2">
              <label className="min-h-[38px] px-3 bg-[#262B3D] hover:bg-[#323850] text-xs font-sans font-bold text-white pixel-btn flex items-center gap-1.5 cursor-pointer">
                <PixelUiIcon name="upload" className="w-3.5 h-3.5 text-amber-400" />
                <span>Upload 8×8</span>
                <input
                  type="file"
                  accept="image/png,image/webp,image/gif"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>
              {hasCustomOverride && (
                <button
                  type="button"
                  onClick={() => {
                    soundFX.tap();
                    onUpdateSprite(activeTab.slot, null);
                  }}
                  className="min-h-[38px] px-2.5 bg-rose-950/70 hover:bg-rose-900 text-xs font-sans font-bold text-rose-200 pixel-btn cursor-pointer"
                >
                  Reset
                </button>
              )}
            </div>
          </div>

          {uploadError && (
            <div className="text-xs text-rose-300 font-sans">{uploadError}</div>
          )}

          <div className="text-[11px] text-[#94A3B8] border-t border-[#262B3D] pt-2 leading-relaxed">
            <strong className="text-[#E2E8F0]">How to swap base character sprites:</strong>{' '}
            Upload an 8×8 PNG above (or press <span className="font-mono text-amber-300">Shift+Alt+D</span> for all character &amp; monster slots). To change built-in code sprites permanently, edit <span className="font-mono text-emerald-300">SPRITE_8X8</span> and <span className="font-mono text-emerald-300">PALETTE</span> in <span className="font-mono text-slate-300">src/components/PixelSprite.tsx</span>.
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            soundFX.tap();
            onClose();
          }}
          className="w-full min-h-[44px] bg-amber-500 hover:bg-amber-400 text-[#14161F] font-pixel text-xs sm:text-sm pixel-btn-gold cursor-pointer"
        >
          Done
        </button>
      </div>
    </div>
  );
};
