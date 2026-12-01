import type { PositionState } from "./types.js";
import type { Move } from "./move.js";
import { indexToSquare } from "./square.js";
import { generateLegalMoves } from "./legalMoves.js";
import { makeMove } from "./makeMove.js";

function moveToUci(move: Move): string {
  const base = `${indexToSquare(move.from)}${indexToSquare(move.to)}`;
  if (move.flag === "promotion" || move.flag === "promotion-capture") {
    const promoChar = move.promotion === "knight" ? "n" : move.promotion[0]!;
    return `${base}${promoChar}`;
  }
  return base;
}

/**
 * Counts legal leaf nodes at `depth` from `position` (Perft).
 */
export function perft(position: PositionState, depth: number): number {
  if (depth <= 0) {
    return 1;
  }

  const moves = generateLegalMoves(position);
  if (depth === 1) {
    return moves.length;
  }

  let nodes = 0;
  for (const move of moves) {
    nodes += perft(makeMove(position, move), depth - 1);
  }
  return nodes;
}

/**
 * Returns per-move Perft counts from `position` at `depth`.
 */
export function divide(
  position: PositionState,
  depth: number,
): Record<string, number> {
  const result: Record<string, number> = {};
  if (depth <= 0) {
    return result;
  }

  for (const move of generateLegalMoves(position)) {
    const key = moveToUci(move);
    result[key] = depth === 1 ? 1 : perft(makeMove(position, move), depth - 1);
  }
  return result;
}
