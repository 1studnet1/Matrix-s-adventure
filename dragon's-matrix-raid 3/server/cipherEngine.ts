import {
  CipherMode,
  MatrixClues,
  MatrixSize,
  getCipherModulus,
} from '../src/shared/types';

export interface ServerPuzzle {
  size: MatrixSize;
  cipherMode: CipherMode;
  modulus: number;
  keyMatrix: number[][];
  detRaw: number;
  detMod: number;
  exactInverseMatrix: number[][];
  passedInverseMatrix?: number[][];
  inverseMatrix: number[][];
  numberBag: number[];
  clues: MatrixClues;
  plaintext: string;
  ciphertext: string;
  cipherNumbers: number[];
  cipherMatrix: number[][];
  decodedCount: number;
}

const WORDS_4 = [
  'GOLD',
  'WYRM',
  'RUNE',
  'FIRE',
  'LOOT',
  'MAGE',
  'FANG',
  'IRON',
  'GEMS',
  'TRAP',
  'KING',
  'HERO',
  'KEYS',
  'CAVE',
  'TOMB',
  'COIN',
  'BOLT',
  'DARK',
];

const WORDS_6 = [
  'DRAGON',
  'SHIELD',
  'CASTLE',
  'PORTAL',
  'SILVER',
  'DAGGER',
  'POTION',
  'GOBLIN',
  'KNIGHT',
  'CIPHER',
  'MATRIX',
  'WIZARD',
  'CROWNS',
  'CHESTS',
  'FLAMES',
  'RELICS',
  'THRONE',
  'LEGEND',
];

const WORDS_6_MOD27 = [
  'DRAG_N',
  'G_LDEN',
  'SH_ELD',
  'C_STLE',
  'P_RTAL',
  'KN_GHT',
  'W_ZARD',
  'FL_MES',
  'CH_STS',
  'TH_ONE',
  'SL_YER',
  'M_TRIX',
];

function mod(n: number, m: number): number {
  const res = ((n % m) + m) % m;
  return res === 0 ? 0 : Math.trunc(res);
}

function gcd(a: number, b: number): number {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x;
}

function modInverse(a: number, m: number): number | null {
  const target = mod(a, m);
  for (let x = 1; x < m; x++) {
    if ((target * x) % m === 1) return x;
  }
  return null;
}

function det2x2(m: number[][]): number {
  return m[0][0] * m[1][1] - m[0][1] * m[1][0];
}

function det3x3(m: number[][]): number {
  return (
    m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) -
    m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) +
    m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0])
  );
}

function invert2x2Mod(matrix: number[][], modulus: number): number[][] | null {
  const det = det2x2(matrix);
  const invDet = modInverse(det, modulus);
  if (invDet === null) return null;
  const inv = [
    [mod(invDet * matrix[1][1], modulus), mod(-invDet * matrix[0][1], modulus)],
    [mod(-invDet * matrix[1][0], modulus), mod(invDet * matrix[0][0], modulus)],
  ];
  return inv.every((row) => row.every((v) => Number.isInteger(v))) ? inv : null;
}

function invert3x3Mod(matrix: number[][], modulus: number): number[][] | null {
  const det = det3x3(matrix);
  const invDet = modInverse(det, modulus);
  if (invDet === null) return null;

  const cofactors: number[][] = Array.from({ length: 3 }, () => [0, 0, 0]);
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) {
      const sub: number[] = [];
      for (let sr = 0; sr < 3; sr++) {
        if (sr === r) continue;
        for (let sc = 0; sc < 3; sc++) {
          if (sc === c) continue;
          sub.push(matrix[sr][sc]);
        }
      }
      const minor = sub[0] * sub[3] - sub[1] * sub[2];
      const sign = (r + c) % 2 === 0 ? 1 : -1;
      cofactors[c][r] = mod(sign * minor * invDet, modulus); // transposed adjugate
    }
  }
  return cofactors.every((row) => row.every((v) => Number.isInteger(v)))
    ? cofactors
    : null;
}

export function charToCode(ch: string, mode: CipherMode): number {
  if (mode === 'mod27' && ch === '_') return 26;
  const idx = ch.charCodeAt(0) - 65;
  if (mode === 'simple1to26') return idx + 1; // A=1..Z=26 (0 mod 26 is Z)
  return idx;
}

function codeToChar(code: number, mode: CipherMode): string {
  const m = getCipherModulus(mode);
  const norm = mod(code, m);
  if (mode === 'mod27' && norm === 26) return '_';
  if (mode === 'simple1to26') {
    return norm === 0 ? 'Z' : String.fromCharCode(64 + norm);
  }
  return String.fromCharCode(65 + norm);
}

export function sanitizeCipherMessage(raw: string, mode: CipherMode): string {
  const upper = String(raw || '').toUpperCase().replace(/ /g, '_');
  if (mode === 'mod27') {
    return upper.replace(/[^A-Z_]/g, '');
  }
  return upper.replace(/[^A-Z]/g, '');
}

export function encryptPlaintext(
  plaintext: string,
  key: number[][],
  mode: CipherMode,
): string {
  const size = key.length;
  const modulus = getCipherModulus(mode);
  let out = '';
  for (let i = 0; i < plaintext.length; i += size) {
    const vec: number[] = [];
    for (let k = 0; k < size; k++) {
      vec.push(charToCode(plaintext[i + k], mode));
    }
    for (let r = 0; r < size; r++) {
      let sum = 0;
      for (let c = 0; c < size; c++) {
        sum += key[r][c] * vec[c];
      }
      out += codeToChar(sum, mode);
    }
  }
  void modulus;
  return out;
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function countSolutions3x3(
  bag: number[],
  rowSums: number[],
  colSums: number[],
  anchors: Array<{ row: number; col: number; value: number }>,
): number {
  const grid: Array<Array<number | null>> = [
    [null, null, null],
    [null, null, null],
    [null, null, null],
  ];
  const remaining = [...bag];

  for (const a of anchors) {
    grid[a.row][a.col] = a.value;
    const idx = remaining.indexOf(a.value);
    if (idx === -1) return 0;
    remaining.splice(idx, 1);
  }

  const emptyCells: Array<[number, number]> = [];
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) {
      if (grid[r][c] === null) emptyCells.push([r, c]);
    }
  }

  const seenSolutions = new Set<string>();

  function backtrack(pos: number, pool: number[]) {
    if (seenSolutions.size > 1) return;
    if (pos === emptyCells.length) {
      for (let r = 0; r < 3; r++) {
        if ((grid[r][0]! + grid[r][1]! + grid[r][2]!) !== rowSums[r]) return;
      }
      for (let c = 0; c < 3; c++) {
        if ((grid[0][c]! + grid[1][c]! + grid[2][c]!) !== colSums[c]) return;
      }
      seenSolutions.add(grid.flat().join(','));
      return;
    }
    const [r, c] = emptyCells[pos];
    const tried = new Set<number>();
    for (let i = 0; i < pool.length; i++) {
      const val = pool[i];
      if (tried.has(val)) continue;
      tried.add(val);
      grid[r][c] = val;
      const nextPool = [...pool];
      nextPool.splice(i, 1);
      backtrack(pos + 1, nextPool);
      grid[r][c] = null;
      if (seenSolutions.size > 1) return;
    }
  }

  backtrack(0, remaining);
  return seenSolutions.size;
}

function buildMatrixClues(key: number[][]): { numberBag: number[]; clues: MatrixClues } {
  const size = key.length;
  const flat = key.flat();
  const rowSums = key.map((row) => row.reduce((a, b) => a + b, 0));
  const colSums = Array.from({ length: size }, (_, c) =>
    key.reduce((acc, row) => acc + row[c], 0),
  );

  if (size === 2) {
    return {
      numberBag: shuffle(flat),
      clues: {
        rowSums,
        colSums,
        anchors: [{ row: 0, col: 0, value: key[0][0] }],
      },
    };
  }

  // For 3x3: 4 anchors guarantee unique linear solution from rowSums + colSums alone (no number bag needed)
  const anchors = [
    { row: 0, col: 0, value: key[0][0] },
    { row: 0, col: 1, value: key[0][1] },
    { row: 1, col: 1, value: key[1][1] },
    { row: 2, col: 2, value: key[2][2] },
  ];
  if (countSolutions3x3(flat, rowSums, colSums, anchors) > 1) {
    anchors.push({ row: 1, col: 0, value: key[1][0] });
  }
  return {
    numberBag: shuffle(flat),
    clues: {
      rowSums,
      colSums,
      anchors,
    },
  };
}

// Unimodular determinants (|det| = 1) guarantee pure integer inverse matrices
const INTEGER_INVERSE_DETS = [1];

function generateInvertibleKey(size: MatrixSize, modulus: number): {
  key: number[][];
  detRaw: number;
  detMod: number;
  inverse: number[][];
} {
  for (let attempt = 0; attempt < 600; attempt++) {
    const key: number[][] =
      size === 2
        ? [
            [1 + Math.floor(Math.random() * 6), 1 + Math.floor(Math.random() * 6)],
            [1 + Math.floor(Math.random() * 6), 1 + Math.floor(Math.random() * 6)],
          ]
        : [
            [1 + Math.floor(Math.random() * 4), Math.floor(Math.random() * 4), Math.floor(Math.random() * 4)],
            [Math.floor(Math.random() * 4), 1 + Math.floor(Math.random() * 4), Math.floor(Math.random() * 4)],
            [Math.floor(Math.random() * 4), Math.floor(Math.random() * 4), 1 + Math.floor(Math.random() * 4)],
          ];

    const detRaw = size === 2 ? det2x2(key) : det3x3(key);
    if (detRaw === 0) continue;
    const detMod = mod(detRaw, modulus);
    if (gcd(detMod, modulus) !== 1) continue;

    // Require |detRaw| === 1 so K^-1 has clean integer entries without fractions
    if (attempt < 520 && !INTEGER_INVERSE_DETS.includes(Math.abs(detRaw))) continue;

    const inverse =
      size === 2 ? invert2x2Mod(key, modulus) : invert3x3Mod(key, modulus);
    if (!inverse) continue;

    return { key, detRaw, detMod, inverse };
  }

  // Fallback guaranteed unimodular integer-inverse keys (det = 1)
  if (size === 2) {
    const fallback = [
      [3, 2],
      [1, 1],
    ]; // det = 1
    return {
      key: fallback,
      detRaw: 1,
      detMod: 1,
      inverse: invert2x2Mod(fallback, modulus)!,
    };
  }
  const guaranteed3 = [
    [2, 1, 1],
    [1, 1, 1],
    [1, 0, 1],
  ]; // det = 2(1) - 1(0) + 1(-1) = 1
  return {
    key: guaranteed3,
    detRaw: 1,
    detMod: 1,
    inverse: invert3x3Mod(guaranteed3, modulus)!,
  };
}

function computeExactIntegerInverse(
  matrix: number[][],
  detRaw: number,
  fallbackModInverse: number[][],
): number[][] {
  if (Math.abs(detRaw) !== 1) return fallbackModInverse;
  const signDet = detRaw; // 1 or -1 -> dividing by detRaw === multiplying by signDet
  if (matrix.length === 2) {
    return [
      [signDet * matrix[1][1], -signDet * matrix[0][1]],
      [-signDet * matrix[1][0], signDet * matrix[0][0]],
    ];
  }
  const exact: number[][] = Array.from({ length: 3 }, () => [0, 0, 0]);
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) {
      const sub: number[] = [];
      for (let sr = 0; sr < 3; sr++) {
        if (sr === r) continue;
        for (let sc = 0; sc < 3; sc++) {
          if (sc === c) continue;
          sub.push(matrix[sr][sc]);
        }
      }
      const minor = sub[0] * sub[3] - sub[1] * sub[2];
      const sign = (r + c) % 2 === 0 ? 1 : -1;
      exact[c][r] = sign * minor * signDet;
    }
  }
  return exact;
}

export function generatePuzzle(size: MatrixSize, cipherMode: CipherMode): ServerPuzzle {
  const modulus = getCipherModulus(cipherMode);
  const { key, detRaw, detMod, inverse } = generateInvertibleKey(size, modulus);
  const exactInverseMatrix = computeExactIntegerInverse(key, detRaw, inverse);
  const { numberBag, clues } = buildMatrixClues(key);

  const wordPool =
    size === 2
      ? WORDS_4
      : cipherMode === 'mod27'
        ? WORDS_6_MOD27
        : WORDS_6;
  const plaintext = wordPool[Math.floor(Math.random() * wordPool.length)];
  const ciphertext = encryptPlaintext(plaintext, key, cipherMode);
  const cipherNumbers = ciphertext.split('').map((ch) => {
    const code = charToCode(ch, cipherMode);
    if (cipherMode === 'simple1to26') {
      return Math.max(1, Math.min(26, code));
    }
    return mod(code, modulus);
  });

  const cols = Math.ceil(plaintext.length / size);
  const defaultFill = cipherMode === 'simple1to26' ? 26 : 0;
  const cipherMatrix: number[][] = Array.from({ length: size }, () =>
    Array.from({ length: cols }, () => defaultFill),
  );
  for (let c = 0; c < cols; c++) {
    for (let r = 0; r < size; r++) {
      cipherMatrix[r][c] = cipherNumbers[c * size + r] ?? defaultFill;
    }
  }

  return {
    size,
    cipherMode,
    modulus,
    keyMatrix: key,
    detRaw,
    detMod,
    exactInverseMatrix,
    inverseMatrix: inverse,
    numberBag,
    clues,
    plaintext,
    ciphertext,
    cipherNumbers,
    cipherMatrix,
    decodedCount: 0,
  };
}

export function validateMinerSubmission(
  puzzle: ServerPuzzle,
  submittedMatrix: number[][],
  submittedDet: number,
): { ok: boolean; wrongCells: string[] } {
  const wrongCells: string[] = [];
  for (let r = 0; r < puzzle.size; r++) {
    for (let c = 0; c < puzzle.size; c++) {
      const val = submittedMatrix?.[r]?.[c];
      if (!Number.isInteger(val) || val !== puzzle.keyMatrix[r][c]) {
        wrongCells.push(`${r},${c}`);
      }
    }
  }
  const detValid =
    Number.isInteger(submittedDet) &&
    (submittedDet === puzzle.detRaw ||
      mod(submittedDet, puzzle.modulus) === puzzle.detMod);
  if (!detValid) {
    wrongCells.push('det');
  }

  return { ok: wrongCells.length === 0, wrongCells };
}

export function validateEngineerSubmission(
  puzzle: ServerPuzzle,
  submittedInverse: number[][],
): { ok: boolean; wrongCells: string[] } {
  const wrongCells: string[] = [];
  for (let r = 0; r < puzzle.size; r++) {
    for (let c = 0; c < puzzle.size; c++) {
      const val = submittedInverse?.[r]?.[c];
      if (
        !Number.isInteger(val) ||
        mod(val, puzzle.modulus) !== puzzle.inverseMatrix[r][c]
      ) {
        wrongCells.push(`${r},${c}`);
      }
    }
  }
  return { ok: wrongCells.length === 0, wrongCells };
}

export function validateKnightLetters(
  puzzle: ServerPuzzle,
  submittedLetters: string,
  requireFullMessage = true,
): { ok: boolean; cleanLetters: string } {
  const cleanLetters = sanitizeCipherMessage(submittedLetters, puzzle.cipherMode);
  const remaining = puzzle.plaintext.length - puzzle.decodedCount;
  const expectedSlice = puzzle.plaintext.slice(
    puzzle.decodedCount,
    puzzle.decodedCount + cleanLetters.length,
  );
  const lengthValid = requireFullMessage
    ? cleanLetters.length === remaining && remaining >= 1
    : cleanLetters.length >= 1 && cleanLetters.length <= remaining;
  const ok = lengthValid && cleanLetters === expectedSlice;
  return { ok, cleanLetters };
}
