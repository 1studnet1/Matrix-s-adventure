import React from 'react';
import {
  MusicPacePref,
  MusicTrackPref,
  soundFX,
} from '../utils/sound';
import { PixelUiIcon } from './PixelUiIcon';

interface MusicSettingsModalProps {
  open: boolean;
  onClose: () => void;
  muted: boolean;
  onToggleMute: () => void;
  musicMuted: boolean;
  onToggleMusicMute: () => void;
  musicVolume: number;
  onChangeMusicVolume: (val: number) => void;
  sfxVolume: number;
  onChangeSfxVolume: (val: number) => void;
  musicPacePref: MusicPacePref;
  onChangeMusicPacePref: (pref: MusicPacePref) => void;
  musicTrackPref: MusicTrackPref;
  onChangeMusicTrackPref: (pref: MusicTrackPref) => void;
  onResetDefaults: () => void;
}

const PACE_OPTIONS: Array<{ id: MusicPacePref; label: string; hint: string }> = [
  { id: 'auto', label: 'Auto', hint: 'Matches battle pace' },
  { id: 'calm', label: 'Calm', hint: 'Relaxed & steady' },
  { id: 'focused', label: 'Focused', hint: 'Crisp puzzle tempo' },
  { id: 'intense', label: 'Intense', hint: 'Upbeat boss energy' },
];

const TRACK_OPTIONS: Array<{ id: MusicTrackPref; label: string }> = [
  { id: 'auto', label: 'Auto (Scene)' },
  { id: 'title', label: 'Cavern Title' },
  { id: 'battle', label: 'Dungeon Raid' },
  { id: 'boss', label: 'Boss Tension' },
  { id: 'ghost', label: 'Ghost Drift' },
  { id: 'victory', label: 'Victory Hymn' },
];

const VOLUME_PRESETS = [
  { label: 'Quiet', val: 0.15 },
  { label: 'Balanced', val: 0.24 },
  { label: 'Medium', val: 0.5 },
  { label: 'Loud', val: 0.8 },
];

export const MusicSettingsModal: React.FC<MusicSettingsModalProps> = ({
  open,
  onClose,
  muted,
  onToggleMute,
  musicMuted,
  onToggleMusicMute,
  musicVolume,
  onChangeMusicVolume,
  sfxVolume,
  onChangeSfxVolume,
  musicPacePref,
  onChangeMusicPacePref,
  musicTrackPref,
  onChangeMusicTrackPref,
  onResetDefaults,
}) => {
  if (!open) return null;

  const musicPct = Math.round(musicVolume * 100);
  const sfxPct = Math.round(sfxVolume * 100);

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Music and Audio Settings"
    >
      <div className="pixel-panel-gold max-w-lg w-full p-4 sm:p-5 space-y-4 my-auto">
        <div className="flex items-center justify-between gap-3 pb-3 border-b-2 border-[#2A3045]">
          <div className="flex items-center gap-2.5">
            <PixelUiIcon name="music" className="w-4 h-4 text-amber-400" />
            <h2 className="font-pixel text-sm sm:text-base text-amber-400">
              Music &amp; Audio Settings
            </h2>
          </div>
          <button
            type="button"
            onClick={() => {
              soundFX.tap();
              onClose();
            }}
            aria-label="Close Music Settings"
            className="min-h-[40px] min-w-[40px] bg-[#262B3D] hover:bg-[#323850] pixel-btn flex items-center justify-center cursor-pointer"
          >
            <PixelUiIcon name="x" className="w-4 h-4" />
          </button>
        </div>

        {/* Quick Audio Switches */}
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={onToggleMusicMute}
            className={`min-h-[46px] px-3 text-xs sm:text-sm font-sans font-bold flex items-center justify-between gap-2 cursor-pointer ${
              !musicMuted && !muted
                ? 'bg-emerald-500 text-[#14161F] pixel-btn-emerald'
                : 'bg-[#14161F] text-[#E2E8F0] hover:bg-[#23283B] pixel-btn'
            }`}
          >
            <span className="flex items-center gap-2">
              <PixelUiIcon name="music" className="w-4 h-4 shrink-0" />
              <span>Music (BGM)</span>
            </span>
            <span className="px-2 py-0.5 text-xs bg-[#14161F] text-white">
              {musicMuted ? 'OFF' : 'ON'}
            </span>
          </button>

          <button
            type="button"
            onClick={onToggleMute}
            className={`min-h-[46px] px-3 text-xs sm:text-sm font-sans font-bold flex items-center justify-between gap-2 cursor-pointer ${
              !muted
                ? 'bg-amber-500 text-[#14161F] pixel-btn-gold'
                : 'bg-[#14161F] text-rose-300 hover:bg-[#23283B] pixel-btn'
            }`}
          >
            <span className="flex items-center gap-2">
              <PixelUiIcon
                name={muted ? 'volume-off' : 'volume-on'}
                className="w-4 h-4 shrink-0"
              />
              <span>All Audio</span>
            </span>
            <span className="px-2 py-0.5 text-xs bg-[#14161F] text-white">
              {muted ? 'MUTED' : 'ON'}
            </span>
          </button>
        </div>

        {/* Music Volume Slider & Presets */}
        <div className="bg-[#10121A] border-2 border-[#2E354D] p-3.5 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="music-volume-slider"
              className="text-xs sm:text-sm font-sans font-bold text-[#F3EAD8]"
            >
              Music Volume
            </label>
            <span className="font-pixel text-xs text-amber-300 tabular-nums">
              {musicPct}%
            </span>
          </div>
          <input
            id="music-volume-slider"
            type="range"
            min={0}
            max={100}
            step={1}
            value={musicPct}
            onChange={(e) => {
              soundFX.unlock();
              onChangeMusicVolume(Number(e.target.value) / 100);
            }}
            className="w-full accent-amber-400 cursor-pointer"
          />
          <div className="grid grid-cols-4 gap-1.5">
            {VOLUME_PRESETS.map((p) => {
              const active = Math.abs(musicVolume - p.val) < 0.03;
              return (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => {
                    soundFX.unlock();
                    soundFX.tap();
                    onChangeMusicVolume(p.val);
                  }}
                  className={`min-h-[34px] px-2 text-xs font-sans font-semibold cursor-pointer ${
                    active
                      ? 'bg-amber-500 text-[#14161F] font-bold pixel-btn-gold'
                      : 'bg-[#1C202E] hover:bg-[#262B3D] text-[#E2E8F0] pixel-btn'
                  }`}
                >
                  {p.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Sound Effects Volume */}
        <div className="bg-[#10121A] border-2 border-[#2E354D] p-3.5 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="sfx-volume-slider"
              className="text-xs sm:text-sm font-sans font-bold text-[#F3EAD8]"
            >
              Sound Effects Volume
            </label>
            <div className="flex items-center gap-2">
              <span className="font-pixel text-xs text-emerald-300 tabular-nums">
                {sfxPct}%
              </span>
              <button
                type="button"
                onClick={() => {
                  soundFX.unlock();
                  soundFX.minerLock();
                }}
                className="px-2 py-1 bg-[#262B3D] hover:bg-[#323850] text-xs font-sans font-semibold text-emerald-300 pixel-btn cursor-pointer"
              >
                Test
              </button>
            </div>
          </div>
          <input
            id="sfx-volume-slider"
            type="range"
            min={0}
            max={100}
            step={1}
            value={sfxPct}
            onChange={(e) => {
              soundFX.unlock();
              onChangeSfxVolume(Number(e.target.value) / 100);
            }}
            className="w-full accent-emerald-400 cursor-pointer"
          />
        </div>

        {/* Music Pace Preference */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="text-xs sm:text-sm font-sans font-bold text-[#E2E8F0]">
              Music Pace
            </span>
            <span className="text-xs text-[#CBD5E1]">
              {PACE_OPTIONS.find((p) => p.id === musicPacePref)?.hint}
            </span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
            {PACE_OPTIONS.map((p) => {
              const active = musicPacePref === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    soundFX.unlock();
                    soundFX.tap();
                    onChangeMusicPacePref(p.id);
                  }}
                  className={`min-h-[40px] px-2 text-xs font-sans font-semibold cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-sky-400 text-[#14161F] font-bold pixel-btn'
                      : 'bg-[#14161F] hover:bg-[#23283B] text-[#E2E8F0] pixel-btn'
                  }`}
                >
                  {p.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Track Selection */}
        <div className="space-y-1.5">
          <span className="block text-xs sm:text-sm font-sans font-bold text-[#E2E8F0]">
            Theme Track
          </span>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
            {TRACK_OPTIONS.map((t) => {
              const active = musicTrackPref === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    soundFX.unlock();
                    soundFX.tap();
                    onChangeMusicTrackPref(t.id);
                  }}
                  className={`min-h-[40px] px-2.5 text-xs font-sans font-semibold cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-emerald-500 text-[#14161F] font-bold pixel-btn-emerald'
                      : 'bg-[#14161F] hover:bg-[#23283B] text-[#E2E8F0] pixel-btn'
                  }`}
                >
                  {t.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex items-center justify-between gap-3 pt-2 border-t-2 border-[#2A3045]">
          <button
            type="button"
            onClick={() => {
              soundFX.unlock();
              soundFX.tap();
              onResetDefaults();
            }}
            className="min-h-[42px] px-3.5 bg-[#262B3D] hover:bg-[#323850] text-xs font-sans font-semibold text-[#CBD5E1] pixel-btn cursor-pointer"
          >
            Reset Defaults
          </button>
          <button
            type="button"
            onClick={() => {
              soundFX.tap();
              onClose();
            }}
            className="min-h-[42px] px-5 bg-amber-500 hover:bg-amber-400 text-[#14161F] font-pixel text-xs pixel-btn-gold cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
