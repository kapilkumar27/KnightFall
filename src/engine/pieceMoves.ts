import type { Color, PositionState, Square } from "./types.js";
import type { Move } from "./move.js";
import { isValidSquare } from "./square.js";
import {
  BISHOP_DIRECTIONS,
  KING_OFFSETS,
  KNIGHT_OFFSETS,
  QUEEN_DIRECTIONS,
  ROOK_DIRECTIONS,
  isSquareAttacked,
} from "./attacks.js";
import { generatePawnMoves } from "./pawnMoves.js";

function generateSteppingMoves(
  position: PositionState,
  from: Square,
  color: Color,
  offsets: readonly number[],
): Move[] {
  const moves: Move[] = [];

  for (const offset of offsets) {
    const to = from + offset;
    if (!isValidSquare(to)) continue;

    const target = position.board[to];
    if (target === null) {
      moves.push({ from, to, flag: "normal" });
    } else if (target !== undefined && target.color !== color) {
      moves.push({ from, to, flag: "capture" });
    }
  }

  return moves;
}

export function generateKnightMoves(
  position: PositionState,
  from: Square,
): Move[] {
  const piece = position.board[from];
  if (!piece || piece.type !== "knight" || piece.color !== position.sideToMove) {
    return [];
  }
  return generateSteppingMoves(position, from, piece.color, KNIGHT_OFFSETS);
}

export function generateSlidingMoves(
  position: PositionState,
  from: Square,
  directions: readonly number[],
): Move[] {
  const moves: Move[] = [];
  const piece = position.board[from];
  if (!piece || piece.color !== position.sideToMove) {
    return moves;
  }

  for (const dir of directions) {
    let to = from + dir;
    while (isValidSquare(to)) {
      const target = position.board[to];
      if (target === null) {
        moves.push({ from, to, flag: "normal" });
      } else {
        if (target !== undefined && target.color !== piece.color) {
          moves.push({ from, to, flag: "capture" });
        }
        break;
      }
      to += dir;
    }
  }

  return moves;
}

export function generateKingMoves(
  position: PositionState,
  from: Square,
): Move[] {
  const piece = position.board[from];
  if (!piece || piece.type !== "king" || piece.color !== position.sideToMove) {
    return [];
  }

  const moves = generateSteppingMoves(position, from, piece.color, KING_OFFSETS);
  const opponent: Color = piece.color === "white" ? "black" : "white";

  if (piece.color === "white" && from === 4) {
    const inCheck = isSquareAttacked(position, 4, opponent);
    if (!inCheck) {
      // White king-side castling: e1 -> g1 (rook on h1 = 7, empty f1 = 5, g1 = 6)
      const h1 = position.board[7];
      if (
        position.castlingRights.whiteKingSide &&
        h1?.color === "white" &&
        h1.type === "rook" &&
        position.board[5] === null &&
        position.board[6] === null &&
        !isSquareAttacked(position, 5, opponent) &&
        !isSquareAttacked(position, 6, opponent)
      ) {
        moves.push({ from: 4, to: 6, flag: "king-side-castle" });
      }

      // White queen-side castling: e1 -> c1 (rook on a1 = 0, empty b1 = 1, c1 = 2, d1 = 3)
      const a1 = position.board[0];
      if (
        position.castlingRights.whiteQueenSide &&
        a1?.color === "white" &&
        a1.type === "rook" &&
        position.board[1] === null &&
        position.board[2] === null &&
        position.board[3] === null &&
        !isSquareAttacked(position, 3, opponent) &&
        !isSquareAttacked(position, 2, opponent)
      ) {
        moves.push({ from: 4, to: 2, flag: "queen-side-castle" });
      }
    }
  } else if (piece.color === "black" && from === 116) {
    const inCheck = isSquareAttacked(position, 116, opponent);
    if (!inCheck) {
      // Black king-side castling: e8 -> g8 (rook on h8 = 119, empty f8 = 117, g8 = 118)
      const h8 = position.board[119];
      if (
        position.castlingRights.blackKingSide &&
        h8?.color === "black" &&
        h8.type === "rook" &&
        position.board[117] === null &&
        position.board[118] === null &&
        !isSquareAttacked(position, 117, opponent) &&
        !isSquareAttacked(position, 118, opponent)
      ) {
        moves.push({ from: 116, to: 118, flag: "king-side-castle" });
      }

      // Black queen-side castling: e8 -> c8 (rook on a8 = 112, empty b8 = 113, c8 = 114, d8 = 115)
      const a8 = position.board[112];
      if (
        position.castlingRights.blackQueenSide &&
        a8?.color === "black" &&
        a8.type === "rook" &&
        position.board[113] === null &&
        position.board[114] === null &&
        position.board[115] === null &&
        !isSquareAttacked(position, 115, opponent) &&
        !isSquareAttacked(position, 114, opponent)
      ) {
        moves.push({ from: 116, to: 114, flag: "queen-side-castle" });
      }
    }
  }

  return moves;
}

/**
 * Generates all pseudo-legal moves for the side to move.
 */
export function generatePseudoLegalMoves(position: PositionState): Move[] {
  const moves: Move[] = [];

  for (let sq = 0; sq < 128; sq++) {
    if (!isValidSquare(sq)) continue;

    const piece = position.board[sq];
    if (!piece || piece.color !== position.sideToMove) continue;

    switch (piece.type) {
      case "pawn":
        moves.push(...generatePawnMoves(position, sq));
        break;
      case "knight":
        moves.push(...generateKnightMoves(position, sq));
        break;
      case "bishop":
        moves.push(...generateSlidingMoves(position, sq, BISHOP_DIRECTIONS));
        break;
      case "rook":
        moves.push(...generateSlidingMoves(position, sq, ROOK_DIRECTIONS));
        break;
      case "queen":
        moves.push(...generateSlidingMoves(position, sq, QUEEN_DIRECTIONS));
        break;
      case "king":
        moves.push(...generateKingMoves(position, sq));
        break;
    }
  }

  return moves;
}
