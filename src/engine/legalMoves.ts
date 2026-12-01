import type { PositionState } from "./types.js";
import type { Move } from "./move.js";
import { isInCheck } from "./attacks.js";
import { makeMove } from "./makeMove.js";
import { generatePseudoLegalMoves } from "./pieceMoves.js";

/**
 * Generates all strictly legal moves for the side to move.
 */
export function generateLegalMoves(position: PositionState): Move[] {
  const mover = position.sideToMove;
  const pseudoLegal = generatePseudoLegalMoves(position);

  return pseudoLegal.filter((move) => {
    const nextPos = makeMove(position, move);
    return !isInCheck(nextPos, mover);
  });
}

export function isCheckmate(position: PositionState): boolean {
  return (
    isInCheck(position, position.sideToMove) &&
    generateLegalMoves(position).length === 0
  );
}

export function isStalemate(position: PositionState): boolean {
  return (
    !isInCheck(position, position.sideToMove) &&
    generateLegalMoves(position).length === 0
  );
}
