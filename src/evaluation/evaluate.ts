import type { Piece, PositionState, Square } from "../engine/types.js";
import { isValidSquare } from "../engine/square.js";
import { getPieceSquareValue } from "./pieceSquareTables.js";
import { MAX_GAME_PHASE, PHASE_WEIGHTS, PIECE_VALUES } from "./pieceValues.js";
import type { EvaluationBreakdown } from "./types.js";

/**
 * Evaluates a position and returns a detailed breakdown (material, positional,
 * game phase, and centipawn scores from both White's and side-to-move's perspectives).
 */
export function evaluatePosition(position: PositionState): EvaluationBreakdown {
  const pieces: Array<{ piece: Piece; square: Square }> = [];
  let rawPhase = 0;

  for (let sq = 0; sq < 128; sq++) {
    if (!isValidSquare(sq)) continue;
    const piece = position.board[sq];
    if (!piece) continue;

    pieces.push({ piece, square: sq });
    rawPhase += PHASE_WEIGHTS[piece.type];
  }

  const gamePhase = Math.min(1, rawPhase / MAX_GAME_PHASE);

  let whiteMaterial = 0;
  let blackMaterial = 0;
  let whitePositional = 0;
  let blackPositional = 0;

  for (const { piece, square } of pieces) {
    const materialValue = PIECE_VALUES[piece.type];
    const pstValue = getPieceSquareValue(piece, square, gamePhase);

    if (piece.color === "white") {
      whiteMaterial += materialValue;
      whitePositional += pstValue;
    } else {
      blackMaterial += materialValue;
      blackPositional += pstValue;
    }
  }

  const materialNet = whiteMaterial - blackMaterial;
  const positionalNet = Math.round(whitePositional - blackPositional);
  const scoreWhitePerspective = materialNet + positionalNet;
  const scoreSideToMove =
    position.sideToMove === "white"
      ? scoreWhitePerspective
      : -scoreWhitePerspective;

  return {
    material: {
      white: whiteMaterial,
      black: blackMaterial,
      net: materialNet,
    },
    positional: {
      white: Math.round(whitePositional),
      black: Math.round(blackPositional),
      net: positionalNet,
    },
    gamePhase,
    scoreWhitePerspective,
    scoreSideToMove,
  };
}

/**
 * Returns the static centipawn evaluation from the side-to-move's perspective.
 */
export function evaluate(position: PositionState): number {
  return evaluatePosition(position).scoreSideToMove;
}
