import type { PositionState } from "../engine/types.js";
import type { Move } from "../engine/move.js";
import { PIECE_VALUES } from "../evaluation/pieceValues.js";

function sameMove(a: Move, b: Move): boolean {
  if (a.from !== b.from || a.to !== b.to || a.flag !== b.flag) {
    return false;
  }
  if (
    (a.flag === "promotion" || a.flag === "promotion-capture") &&
    (b.flag === "promotion" || b.flag === "promotion-capture")
  ) {
    return a.promotion === b.promotion;
  }
  return true;
}

/**
 * Heuristic move score for move ordering:
 * 1. Transposition table / PV move
 * 2. Promotions
 * 3. Captures ordered by MVV-LVA (Most Valuable Victim - Least Valuable Attacker)
 * 4. Castling / quiet moves
 */
export function scoreMove(
  position: PositionState,
  move: Move,
  ttMove?: Move | null,
): number {
  if (ttMove && sameMove(move, ttMove)) {
    return 1_000_000;
  }

  let score = 0;

  if (move.flag === "promotion" || move.flag === "promotion-capture") {
    score += 900_000 + PIECE_VALUES[move.promotion];
  }

  if (
    move.flag === "capture" ||
    move.flag === "promotion-capture" ||
    move.flag === "en-passant"
  ) {
    const attacker = position.board[move.from];
    const attackerVal = attacker ? PIECE_VALUES[attacker.type] : 0;
    const victimVal =
      move.flag === "en-passant"
        ? PIECE_VALUES.pawn
        : position.board[move.to]
          ? PIECE_VALUES[position.board[move.to]!.type]
          : 0;

    score += 100_000 + victimVal * 10 - attackerVal;
  } else if (
    move.flag === "king-side-castle" ||
    move.flag === "queen-side-castle"
  ) {
    score += 50;
  }

  return score;
}

/**
 * Returns a new array of moves sorted from highest to lowest move-ordering score.
 */
export function orderMoves(
  position: PositionState,
  moves: readonly Move[],
  ttMove?: Move | null,
): Move[] {
  return moves
    .map((move) => ({ move, score: scoreMove(position, move, ttMove) }))
    .sort((a, b) => b.score - a.score)
    .map((entry) => entry.move);
}
