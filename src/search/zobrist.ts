import type { Color, PieceType, PositionState } from "../engine/types.js";
import { isValidSquare } from "../engine/square.js";

const PIECE_TYPES: PieceType[] = [
  "pawn",
  "knight",
  "bishop",
  "rook",
  "queen",
  "king",
];

// Deterministic SplitMix64 PRNG for reproducible 64-bit Zobrist keys.
function createPrng(seed: bigint): () => bigint {
  let state = seed;
  return () => {
    state = BigInt.asUintN(64, state + 0x9e3779b97f4a7c15n);
    let z = state;
    z = BigInt.asUintN(64, (z ^ (z >> 30n)) * 0xbf58476d1ce4e5b9n);
    z = BigInt.asUintN(64, (z ^ (z >> 27n)) * 0x94d049bb133111ebn);
    return BigInt.asUintN(64, z ^ (z >> 31n));
  };
}

const nextRandom64 = createPrng(0x2026_1201_7a05_5761n);

// [colorIndex][pieceTypeIndex][0..63 square]
const PIECE_KEYS: bigint[][][] = [0, 1].map(() =>
  PIECE_TYPES.map(() => Array.from({ length: 64 }, () => nextRandom64())),
);

const SIDE_TO_MOVE_KEY = nextRandom64();
const CASTLING_KEYS: bigint[] = Array.from({ length: 16 }, () => nextRandom64());
const EN_PASSANT_FILE_KEYS: bigint[] = Array.from({ length: 8 }, () =>
  nextRandom64(),
);

function colorIndex(color: Color): number {
  return color === "white" ? 0 : 1;
}

function pieceIndex(type: PieceType): number {
  return PIECE_TYPES.indexOf(type);
}

function castlingMask(position: PositionState): number {
  let mask = 0;
  if (position.castlingRights.whiteKingSide) mask |= 1;
  if (position.castlingRights.whiteQueenSide) mask |= 2;
  if (position.castlingRights.blackKingSide) mask |= 4;
  if (position.castlingRights.blackQueenSide) mask |= 8;
  return mask;
}

/**
 * Computes a 64-bit Zobrist hash key for `position`.
 */
export function computeZobristKey(position: PositionState): bigint {
  let hash = 0n;

  for (let sq = 0; sq < 128; sq++) {
    if (!isValidSquare(sq)) continue;
    const piece = position.board[sq];
    if (!piece) continue;

    const sq64 = ((sq >> 4) << 3) | (sq & 7);
    const key = PIECE_KEYS[colorIndex(piece.color)]![pieceIndex(piece.type)]![sq64]!;
    hash ^= key;
  }

  if (position.sideToMove === "black") {
    hash ^= SIDE_TO_MOVE_KEY;
  }

  hash ^= CASTLING_KEYS[castlingMask(position)]!;

  if (position.enPassantSquare !== null && isValidSquare(position.enPassantSquare)) {
    const file = position.enPassantSquare & 7;
    hash ^= EN_PASSANT_FILE_KEYS[file]!;
  }

  return hash;
}
