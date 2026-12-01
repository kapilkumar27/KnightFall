import type { Color, PositionState, Square } from "./types.js";
import { isValidSquare } from "./square.js";

export const KNIGHT_OFFSETS = [-33, -31, -18, -14, 14, 18, 31, 33] as const;
export const KING_OFFSETS = [-17, -16, -15, -1, 1, 15, 16, 17] as const;
export const BISHOP_DIRECTIONS = [-17, -15, 15, 17] as const;
export const ROOK_DIRECTIONS = [-16, -1, 1, 16] as const;
export const QUEEN_DIRECTIONS = [...BISHOP_DIRECTIONS, ...ROOK_DIRECTIONS] as const;

/**
 * Returns true if `square` is attacked by any piece of `byColor`.
 */
export function isSquareAttacked(
  position: PositionState,
  square: Square,
  byColor: Color,
): boolean {
  if (!isValidSquare(square)) {
    return false;
  }

  // Pawn attacks (from the perspective of the target square).
  const pawnAttackOffsets = byColor === "white" ? [-15, -17] : [15, 17];
  for (const offset of pawnAttackOffsets) {
    const attackerSq = square + offset;
    if (isValidSquare(attackerSq)) {
      const piece = position.board[attackerSq];
      if (piece && piece.color === byColor && piece.type === "pawn") {
        return true;
      }
    }
  }

  // Knight attacks.
  for (const offset of KNIGHT_OFFSETS) {
    const attackerSq = square + offset;
    if (isValidSquare(attackerSq)) {
      const piece = position.board[attackerSq];
      if (piece && piece.color === byColor && piece.type === "knight") {
        return true;
      }
    }
  }

  // King attacks.
  for (const offset of KING_OFFSETS) {
    const attackerSq = square + offset;
    if (isValidSquare(attackerSq)) {
      const piece = position.board[attackerSq];
      if (piece && piece.color === byColor && piece.type === "king") {
        return true;
      }
    }
  }

  // Diagonal sliding attacks (bishop / queen).
  for (const dir of BISHOP_DIRECTIONS) {
    let target = square + dir;
    while (isValidSquare(target)) {
      const piece = position.board[target];
      if (piece) {
        if (
          piece.color === byColor &&
          (piece.type === "bishop" || piece.type === "queen")
        ) {
          return true;
        }
        break;
      }
      target += dir;
    }
  }

  // Orthogonal sliding attacks (rook / queen).
  for (const dir of ROOK_DIRECTIONS) {
    let target = square + dir;
    while (isValidSquare(target)) {
      const piece = position.board[target];
      if (piece) {
        if (
          piece.color === byColor &&
          (piece.type === "rook" || piece.type === "queen")
        ) {
          return true;
        }
        break;
      }
      target += dir;
    }
  }

  return false;
}

/**
 * Finds the square of the king for `color`, or throws if missing.
 */
export function findKingSquare(position: PositionState, color: Color): Square {
  for (let sq = 0; sq < 128; sq++) {
    if (!isValidSquare(sq)) continue;
    const piece = position.board[sq];
    if (piece && piece.color === color && piece.type === "king") {
      return sq;
    }
  }
  throw new Error(`Missing ${color} king on board.`);
}

/**
 * Returns true if `color`'s king is currently in check.
 */
export function isInCheck(position: PositionState, color: Color): boolean {
  const kingSq = findKingSquare(position, color);
  const opponent: Color = color === "white" ? "black" : "white";
  return isSquareAttacked(position, kingSq, opponent);
}
