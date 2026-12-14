import React, { useEffect, useState } from 'react';
import { DevTelemetryEvent, MONSTERS } from '../shared/types';
import { soundFX } from '../utils/sound';
import {
  CustomSpritesMap,
  SPRITE_SLOTS,
  SpriteSlotId,
  readValidatedSpriteFile,
} from '../utils/spriteStore';
import { PixelSprite } from './PixelSprite';
import { PixelIconName, PixelUiIcon } from './PixelUiIcon';

interface DeveloperDebugModalProps {
  open: boolean;
  onClose: () => void;
  customSprites: CustomSpritesMap;
  onUpdateSprite: (slot: SpriteSlotId, dataUrl: string | null) => void;
  onResetSprites: () => void;
  onExportGodot: () => void;
  isExporting: boolean;
  inActiveMatch: boolean;
  onSendDebugAction: (
    token: string,
    action: string,
    extra?: Record<string, unknown>,
  ) => void;
  debugPeekResult: Record<string, unknown> | null;
  onClearDebugPeek: () => void;
  /** Ordered monster indexes for the current match (for the jump buttons). */
  encounters?: number[];
}

type DebugTab = 'sprites' | 'godot' | 'data' | 'sandbox';

export const DeveloperDebugModal: React.FC<DeveloperDebugModalProps> = ({
  open,
  onClose,
  customSprites,
  onUpdateSprite,
  onResetSprites,
  onExportGodot,
  isExporting,
  inActiveMatch,
  onSendDebugAction,
  debugPeekResult,
  onClearDebugPeek,
  encounters,
}) => {
  const [tab, setTab] = useState<DebugTab>('sprites');
  const [uploadError, setUploadError] = useState<string | null>(null);

  // Developer Auth & Private Telemetry State (token held strictly in React memory)
  const [status, setStatus] = useState<{
    configuredViaEnv: boolean;
    claimed: boolean;
  } | null>(null);
  const [passcode, setPasscode] = useState('');
  const [token, setToken] = useState<string | null>(null);
  const [events, setEvents] = useState<DevTelemetryEvent[]>([]);
  const [authError, setAuthError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const loadStatus = async () => {
    try {
      const res = await fetch('/api/dev/status');
      if (res.ok) {
        setStatus((await res.json()) as { configuredViaEnv: boolean; claimed: boolean });
      }
    } catch {
      // ignore
    }
  };

  const loadTelemetry = async (authToken: string) => {
    setLoading(true);
    try {
      const res = await fetch('/api/dev/telemetry', {
        headers: { Authorization: `Bearer ${authToken}` },
      });
      if (res.ok) {
        const data = (await res.json()) as { events: DevTelemetryEvent[] };
        setEvents(data.events || []);
        setAuthError(null);
      } else {
        setToken(null);
        setAuthError('Session expired. Sign in again.');
      }
    } catch {
      setAuthError('Failed to load telemetry.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (open) {
      void loadStatus();
      if (token) void loadTelemetry(token);
    }
  }, [open, token]);

  if (!open) return null;

  const needsClaim =
    status !== null && !status.configuredViaEnv && !status.claimed;

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    const endpoint = needsClaim ? '/api/dev/claim' : '/api/dev/login';
    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passcode }),
      });
      const data = (await res.json()) as { token?: string; error?: string };
      if (!res.ok || !data.token) {
        setAuthError(data.error || 'Authentication failed.');
        return;
      }
      setToken(data.token);
      setPasscode('');
      await loadStatus();
      await loadTelemetry(data.token);
    } catch {
      setAuthError('Network error while authenticating.');
    }
  };

  const handleFileChange = async (
    slot: SpriteSlotId,
    e: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadError(null);
    try {
      const dataUrl = await readValidatedSpriteFile(file);
      onUpdateSprite(slot, dataUrl);
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : 'Failed to load sprite file.',
      );
    }
  };

  const handleDownloadJson = () => {
    const blob = new Blob([JSON.stringify(events, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `matrix-adventure-telemetry-${Date.now()}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Developer Debug Menu"
    >
      <div className="pixel-panel-gold w-full max-w-4xl max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="p-4 border-b-2 border-[#2A3045] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 bg-[#10121A] pixel-border flex items-center justify-center shrink-0">
              <PixelUiIcon name="bug" className="w-5 h-5 text-amber-400" />
            </div>
            <div>
              <h2 className="font-pixel text-sm sm:text-base text-amber-400">
                Developer Debug Menu
              </h2>
              <p className="text-xs sm:text-sm font-sans text-[#CBD5E1]">
                Desktop: Shift+Alt+D / Ctrl+Shift+M · Mobile: Shake 10s
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              soundFX.tap();
              onClose();
            }}
            aria-label="Close Debug Menu"
            className="min-h-[44px] min-w-[44px] bg-[#262B3D] hover:bg-[#323850] pixel-btn flex items-center justify-center cursor-pointer"
          >
            <PixelUiIcon name="x" className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="px-4 pt-3 flex flex-wrap gap-2 border-b-2 border-[#2A3045] pb-3 bg-[#171A26]">
          {(
            [
              { id: 'sprites', label: 'Custom Sprites', icon: 'palette' },
              { id: 'godot', label: 'Godot 4 Scripts', icon: 'download' },
              { id: 'data', label: 'Developer Data', icon: 'lock' },
              { id: 'sandbox', label: 'Debug Sandbox', icon: 'bug' },
            ] as Array<{ id: DebugTab; label: string; icon: PixelIconName }>
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                soundFX.tap();
                setTab(item.id);
              }}
              className={`min-h-[40px] px-3 text-xs sm:text-sm font-sans flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 ${
                tab === item.id
                  ? 'bg-amber-500 text-[#14161F] font-bold pixel-btn-gold'
                  : 'bg-[#14161F] text-[#E2E8F0] font-semibold hover:bg-[#262B3D] pixel-btn'
              }`}
            >
              <PixelUiIcon name={item.icon} className="w-3.5 h-3.5" />
              <span>{item.label}</span>
            </button>
          ))}
        </div>

        {/* Tab Body */}
        <div className="p-4 overflow-y-auto flex-1 space-y-4">
          {/* TAB 1: CUSTOM SPRITES */}
          {tab === 'sprites' && (
            <>
              {uploadError && (
                <div className="p-2.5 bg-rose-950/80 border border-rose-500 text-rose-200 text-xs">
                  {uploadError}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {SPRITE_SLOTS.map((slot) => {
                  const hasCustom = Boolean(customSprites[slot.id]);
                  return (
                    <div
                      key={slot.id}
                      className="bg-[#14161F] border border-[#3A415C] p-3 flex flex-col justify-between gap-3"
                    >
                      <div className="flex items-center gap-3">
                        <div className="p-1.5 bg-[#262B3D] border border-[#3A415C]">
                          <PixelSprite
                            slot={slot.id}
                            customSprites={customSprites}
                            pixelScale={slot.gridSize === 8 ? 5 : 3}
                          />
                        </div>
                        <div className="min-w-0">
                          <div className="text-xs sm:text-sm font-sans font-bold text-white truncate">
                            {slot.label}
                          </div>
                          <div className="text-xs font-sans text-[#CBD5E1]">
                            {slot.recommendedSize}
                          </div>
                          <div className="text-xs font-sans font-semibold text-amber-300 mt-0.5">
                            {hasCustom ? 'Custom Active' : 'Built-in Default'}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <label className="flex-1 min-h-[40px] px-3 bg-[#262B3D] hover:bg-[#323850] text-xs sm:text-sm font-sans font-bold pixel-btn flex items-center justify-center gap-1.5 cursor-pointer">
                          <PixelUiIcon name="upload" className="w-3.5 h-3.5 text-amber-400" />
                          <span>Upload</span>
                          <input
                            type="file"
                            accept="image/png,image/webp,image/gif"
                            onChange={(e) => void handleFileChange(slot.id, e)}
                            className="sr-only"
                          />
                        </label>
                        {hasCustom && (
                          <button
                            type="button"
                            onClick={() => onUpdateSprite(slot.id, null)}
                            aria-label={`Reset ${slot.label}`}
                            className="min-h-[40px] min-w-[40px] bg-rose-950/60 hover:bg-rose-900 text-rose-200 pixel-btn flex items-center justify-center cursor-pointer"
                          >
                            <PixelUiIcon name="reset" className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="pt-2 flex justify-end">
                <button
                  type="button"
                  onClick={onResetSprites}
                  className="min-h-[40px] px-4 bg-[#262B3D] hover:bg-[#323850] text-xs sm:text-sm font-sans font-bold pixel-btn cursor-pointer"
                >
                  Reset All Sprites to Default
                </button>
              </div>
            </>
          )}

          {/* TAB 2: GODOT 4 EXPORT */}
          {tab === 'godot' && (
            <div className="bg-[#14161F] pixel-border p-5 space-y-4">
              <h3 className="font-pixel text-sm text-emerald-400">
                Download Godot 4.3+ Project Bundle
              </h3>
              <p className="text-sm text-[#CBD5E1] leading-relaxed">
                Packages a complete Godot 4 starter project (<code>project.godot</code>,{' '}
                <code>Main.tscn</code>, WebSocket <code>GameClient.gd</code>,{' '}
                <code>OrientationManager.gd</code>, <code>MatrixCipher.gd</code>, and{' '}
                <code>TouchArenaController.gd</code>) plus any custom 8×8 &amp; 16×16 sprites you uploaded.
              </p>
              <button
                type="button"
                onClick={onExportGodot}
                disabled={isExporting}
                className="min-h-[48px] px-6 bg-emerald-500 hover:bg-emerald-400 text-[#14161F] font-pixel text-sm pixel-btn-emerald flex items-center gap-2 cursor-pointer disabled:opacity-60"
              >
                <PixelUiIcon name="download" className="w-4 h-4" />
                <span>
                  {isExporting ? 'Packaging ZIP...' : 'Download Godot 4 Project (.zip)'}
                </span>
              </button>
            </div>
          )}

          {/* TAB 3 & 4 AUTH GUARD */}
          {(tab === 'data' || tab === 'sandbox') && !token && (
            <form
              onSubmit={handleAuth}
              className="max-w-md mx-auto bg-[#14161F] border border-[#3A415C] p-5 space-y-4"
            >
              <h3 className="font-pixel text-sm text-white">
                {needsClaim
                  ? 'First-Run Developer Passcode Setup'
                  : 'Developer Sign-In Required'}
              </h3>
              <p className="text-xs sm:text-sm text-[#CBD5E1]">
                {needsClaim
                  ? 'Set a private developer passcode (min 6 characters) to protect private telemetry and debug overrides.'
                  : 'Enter your developer passcode to access private telemetry and debug tools.'}
              </p>

              {authError && (
                <div className="p-2.5 bg-rose-950/80 border border-rose-500 text-xs text-rose-200">
                  {authError}
                </div>
              )}

              <input
                type="password"
                value={passcode}
                onChange={(e) => setPasscode(e.target.value)}
                placeholder={needsClaim ? 'Choose passcode (6+ chars)' : 'Developer passcode'}
                required
                minLength={needsClaim ? 6 : 1}
                className="w-full min-h-[44px] px-3 pixel-input text-sm text-white"
              />

              <button
                type="submit"
                className="w-full min-h-[44px] bg-sky-500 hover:bg-sky-400 text-[#14161F] font-pixel text-xs pixel-btn cursor-pointer"
              >
                {needsClaim ? 'Claim Developer Access' : 'Unlock Developer Tools'}
              </button>
            </form>
          )}

          {/* TAB 3: DEVELOPER DATA */}
          {tab === 'data' && token && (
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <span className="font-sans font-semibold text-xs sm:text-sm text-[#E2E8F0]">
                  Private Events:{' '}
                  <span className="font-pixel tabular-nums text-amber-300">{events.length}</span>
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void loadTelemetry(token)}
                    disabled={loading}
                    className="min-h-[40px] px-3 bg-[#262B3D] hover:bg-[#323850] text-xs sm:text-sm font-sans font-bold pixel-btn flex items-center gap-1.5 cursor-pointer"
                  >
                    <PixelUiIcon name="refresh" className="w-3.5 h-3.5" />
                    <span>Refresh</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleDownloadJson}
                    className="min-h-[40px] px-3 bg-emerald-500 hover:bg-emerald-400 text-[#14161F] font-sans font-bold text-xs sm:text-sm pixel-btn-emerald flex items-center gap-1.5 cursor-pointer"
                  >
                    <PixelUiIcon name="download" className="w-3.5 h-3.5" />
                    <span>Export JSON</span>
                  </button>
                </div>
              </div>

              <div className="border border-[#3A415C] bg-[#14161F] overflow-x-auto max-h-[50vh]">
                <table className="w-full text-left text-xs sm:text-sm font-sans tabular-nums">
                  <thead className="bg-[#262B3D] text-[#E2E8F0] sticky top-0">
                    <tr>
                      <th className="p-2.5">Time</th>
                      <th className="p-2.5">Room</th>
                      <th className="p-2.5">Event</th>
                      <th className="p-2.5">Team / Player</th>
                      <th className="p-2.5">Details</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#262B3D]">
                    {events.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="p-6 text-center text-[#CBD5E1]">
                          No match events recorded yet.
                        </td>
                      </tr>
                    ) : (
                      events.map((ev) => (
                        <tr key={ev.id} className="hover:bg-[#1C202E]">
                          <td className="p-2.5 text-[#CBD5E1] whitespace-nowrap">
                            {new Date(ev.timestamp).toLocaleTimeString()}
                          </td>
                          <td className="p-2.5 text-amber-300 whitespace-nowrap">
                            {ev.roomCode}
                          </td>
                          <td className="p-2.5 text-sky-300 whitespace-nowrap">
                            {ev.eventType}
                          </td>
                          <td className="p-2.5 text-white whitespace-nowrap">
                            {[ev.teamName, ev.playerName].filter(Boolean).join(' · ') || '—'}
                          </td>
                          <td className="p-2.5 text-[#CBD5E1]">{ev.details}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 4: DEBUG SANDBOX */}
          {tab === 'sandbox' && token && (
            <div className="space-y-4">
              {!inActiveMatch ? (
                <div className="bg-[#10121A] border-2 border-[#2E354D] p-4 text-xs sm:text-sm text-[#CBD5E1]">
                  Enter a room and start a raid to use live stage jumps, auto-solving, answer-key peek, and Ghost Mode toggles.
                </div>
              ) : (
                <>
                  {/* Auto-Solve Row */}
                  <div className="bg-[#10121A] border-2 border-emerald-500/60 p-3.5 space-y-2.5">
                    <div className="font-pixel text-xs text-emerald-400">
                      Auto-Solver Tools
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        onClick={() => {
                          soundFX.minerLock();
                          onSendDebugAction(token, 'auto_solve');
                        }}
                        className="min-h-[46px] px-4 bg-emerald-500 hover:bg-emerald-400 text-[#14161F] font-sans font-bold text-xs sm:text-sm pixel-btn-emerald flex items-center justify-center gap-2 cursor-pointer"
                      >
                        <PixelUiIcon name="wand" className="w-4 h-4" />
                        <span>Auto-Solve Current Step</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          soundFX.engineerForge();
                          onSendDebugAction(token, 'auto_solve_turn');
                        }}
                        className="min-h-[46px] px-4 bg-amber-500 hover:bg-amber-400 text-[#14161F] font-sans font-bold text-xs sm:text-sm pixel-btn-gold flex items-center justify-center gap-2 cursor-pointer"
                      >
                        <PixelUiIcon name="fast-forward" className="w-4 h-4" />
                        <span>Auto-Solve Full Turn</span>
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        soundFX.tap();
                        onSendDebugAction(token, 'peek_answer');
                      }}
                      className="min-h-[44px] px-4 bg-[#14161F] hover:bg-[#262B3D] pixel-btn text-xs sm:text-sm font-sans font-bold flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <PixelUiIcon name="eye" className="w-4 h-4 text-amber-400" />
                      <span>Peek Answer Key</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        soundFX.tap();
                        onSendDebugAction(token, 'toggle_ghost');
                      }}
                      className="min-h-[44px] px-4 bg-[#14161F] hover:bg-[#262B3D] pixel-btn text-xs sm:text-sm font-sans font-bold flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <PixelUiIcon name="ghost" className="w-4 h-4 text-sky-400" />
                      <span>Toggle Ghost Mode</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        soundFX.tap();
                        onSendDebugAction(token, 'kill_monster');
                      }}
                      className="min-h-[44px] px-4 bg-[#14161F] hover:bg-[#262B3D] pixel-btn text-xs sm:text-sm font-sans font-bold flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <PixelUiIcon name="skull" className="w-4 h-4 text-rose-400" />
                      <span>Defeat Monster</span>
                    </button>
                  </div>

                  <div className="bg-[#10121A] border-2 border-[#2E354D] p-3 space-y-2">
                    <div className="text-xs font-sans font-bold text-[#CBD5E1]">
                      JUMP TO MONSTER:
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {(encounters ?? MONSTERS.slice(0, 4).map((m) => m.index)).map((monsterIdx, pos) => {
                        const m = MONSTERS[monsterIdx];
                        return (
                        <button
                          key={`${m.id}-${pos}`}
                          type="button"
                          onClick={() => {
                            soundFX.tap();
                            onSendDebugAction(token, 'jump_monster', {
                              encounterIndex: pos,
                            });
                          }}
                          className="min-h-[42px] px-3 bg-[#262B3D] hover:bg-[#323850] pixel-btn text-xs sm:text-sm font-sans font-bold cursor-pointer"
                        >
                          {pos + 1}. {m.name}
                        </button>
                        );
                      })}
                    </div>
                  </div>

                  {debugPeekResult && (
                    <div className="bg-[#10121A] pixel-border-gold p-3 space-y-2">
                      <div className="flex items-center justify-between text-xs font-sans font-bold text-amber-300">
                        <span>SERVER ANSWER KEY</span>
                        <button
                          type="button"
                          onClick={onClearDebugPeek}
                          className="px-2.5 py-1 bg-[#262B3D] text-amber-300 pixel-btn text-xs font-sans font-bold cursor-pointer"
                        >
                          Clear
                        </button>
                      </div>
                      <pre className="text-xs font-mono text-[#F3EAD8] overflow-x-auto">
                        {JSON.stringify(debugPeekResult, null, 2)}
                      </pre>
                    </div>
                  )}
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
