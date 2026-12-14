import React, { useMemo, useState } from 'react';
import {
  CipherMode,
  getCipherDictionary,
  getCipherModulus,
} from '../shared/types';
import { PixelUiIcon } from './PixelUiIcon';

interface CipherDictionaryPanelProps {
  cipherMode: CipherMode;
  compact?: boolean;
}

export const CipherDictionaryPanel: React.FC<CipherDictionaryPanelProps> = ({
  cipherMode,
  compact = false,
}) => {
  const [selectedChar, setSelectedChar] = useState<string | null>(null);
  const entries = useMemo(() => getCipherDictionary(cipherMode), [cipherMode]);
  const modulus = getCipherModulus(cipherMode);

  const modeLabel =
    cipherMode === 'mod26'
      ? 'A=0 .. Z=25 (mod 26)'
      : cipherMode === 'mod27'
        ? 'A=0 .. Z=25, _=26 (mod 27)'
        : 'A=1 .. Z=26 (Z=0 mod 26)';

  const selectedEntry = entries.find((e) => e.char === selectedChar) || null;

  return (
    <section
      aria-label="Matrix Cipher Dictionary"
      className="bg-[#1C202E] pixel-border p-3 flex flex-col gap-2.5"
    >
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2">
          <PixelUiIcon name="book" className="w-4 h-4 text-amber-400 shrink-0" />
          <h2 className="font-pixel text-xs text-amber-400">
            Matrix Cipher Dictionary
          </h2>
        </div>
        <span className="text-xs font-sans text-[#E2E8F0]">
          {modeLabel} · mod {modulus}
        </span>
      </div>

      {selectedEntry && (
        <div className="pixel-num-tile px-3 py-1.5 flex items-center justify-between text-xs font-bold">
          <span>
            Selected: {selectedEntry.label} = {selectedEntry.value}
          </span>
          <button
            type="button"
            onClick={() => setSelectedChar(null)}
            className="px-2.5 py-1 bg-[#14161F] text-amber-300 pixel-btn text-xs font-sans font-bold cursor-pointer"
          >
            Clear
          </button>
        </div>
      )}

      <div
        className={`grid gap-1.5 ${
          compact
            ? 'grid-cols-7 sm:grid-cols-9'
            : 'grid-cols-6 sm:grid-cols-9 xl:grid-cols-9'
        }`}
      >
        {entries.map((entry) => {
          const isSelected = selectedChar === entry.char;
          return (
            <button
              key={entry.char}
              type="button"
              onClick={() =>
                setSelectedChar(isSelected ? null : entry.char)
              }
              className={`min-h-[44px] px-1 py-1.5 flex flex-col items-center justify-center font-pixel tabular-nums transition-transform active:translate-y-0.5 cursor-pointer ${
                isSelected
                  ? 'bg-amber-400 text-[#14161F] font-bold pixel-btn-gold'
                  : 'pixel-num-tile hover:bg-amber-200'
              }`}
            >
              <span className="text-sm font-bold leading-none">
                {entry.char}
              </span>
              <span className="text-xs leading-tight opacity-90 mt-0.5">
                {entry.value}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
};
