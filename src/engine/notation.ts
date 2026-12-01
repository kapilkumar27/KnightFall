import type { PieceType, PositionState } from "./types.js";
import type { Move } from "./move.js";
import { indexToSquare } from "./square.js";
import { isInCheck } from "./attacks.js";
import { generateLegalMoves } from "./legalMoves.js";
import { makeMove } from "./makeMove.js";

const PIECE_LETTER: Record<Exclude<PieceType, "pawn">, string> = {
  knight: "N",
  bishop: "B",
  rook: "R",
  queen: "Q",
  king: "K",
};

/**
 * Formats a move in UCI coordinate notation (e.g. "e2e4", "e7e8q").
 */
export function moveToUci(move: Move): string {
  const base = `${indexToSquare(move.from)}${indexToSquare(move.to)}`;
  if (move.flag === "promotion" || move.flag === "promotion-capture") {
    const promoChar = move.promotion === "knight" ? "n" : move.promotion[0]!;
    return `${base}${promoChar}`;
  }
  return base;
}

/**
 * Formats a legal move in Standard Algebraic Notation (SAN) relative to `position`.
 */
export function moveToSan(position: PositionState, move: Move): string {
  let base: string;

  if (move.flag === "king-side-castle") {
    base = "O-O";
  } else if (move.flag === "queen-side-castle") {
    base = "O-O-O";
  } else {
    const piece = position.board[move.from];
    if (!piece) {
      return moveToUci(move);
    }

    const fromAlg = indexToSquare(move.from);
    const toAlg = indexToSquare(move.to);
    const isCapture =
      move.flag === "capture" ||
      move.flag === "promotion-capture" ||
      move.flag === "en-passant";

    if (piece.type === "pawn") {
      const prefix = isCapture ? `${fromAlg[0]}x` : "";
      const promo =
        move.flag === "promotion" || move.flag === "promotion-capture"
          ? `=${PIECE_LETTER[move.promotion]}`
          : "";
      base = `${prefix}${toAlg}${promo}`;
    } else {
      const letter = PIECE_LETTER[piece.type];
      const siblings = generateLegalMoves(position).filter((other) => {
        if (other.from === move.from || other.to !== move.to) return false;
        const otherPiece = position.board[other.from];
        return otherPiece?.type === piece.type && otherPiece.color === piece.color;
      });

      let disambig = "";
      if (siblings.length > 0) {
        const sameFile = siblings.some((s) => (s.from & 7) === (move.from & 7));
        const sameRank = siblings.some((s) => (s.from >> 4) === (move.from >> 4));
        if (!sameFile) {
          disambig = fromAlg[0]!;
        } else if (!sameRank) {
          disambig = fromAlg[1]!;
        } else {
          disambig = fromAlg;
        }
      }

      base = `${letter}${disambig}${isCapture ? "x" : ""}${toAlg}`;
    }
  }

  const nextPos = makeMove(position, move);
  if (isInCheck(nextPos, nextPos.sideToMove)) {
    const isMate = generateLegalMoves(nextPos).length === 0;
    return `${base}${isMate ? "#" : "+"}`;
  }

  return base;
}
