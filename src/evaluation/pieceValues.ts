import type { PieceType } from "../engine/types.js";

/**
 * Standard centipawn material weights.
 */
export const PIECE_VALUES: Record<PieceType, number> = {
  pawn: 100,
  knight: 320,
  bishop: 330,
  rook: 500,
  queen: 900,
  king: 0,
};

/**
 * Phase weights used to interpolate between middlegame and endgame evaluation.
 * Total starting phase = 4*1 (N) + 4*1 (B) + 4*2 (R) + 2*4 (Q) = 24.
 */
export const PHASE_WEIGHTS: Record<PieceType, number> = {
  pawn: 0,
  knight: 1,
  bishop: 1,
  rook: 2,
  queen: 4,
  king: 0,
};

export const MAX_GAME_PHASE = 24;
