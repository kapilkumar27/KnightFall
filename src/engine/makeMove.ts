import type { Color, PositionState, Square } from "./types.js";
import type { Move } from "./move.js";

/**
 * Applies a move to `position` and returns the resulting PositionState without mutating the input.
 */
export function makeMove(position: PositionState, move: Move): PositionState {
  const board = position.board.slice();
  const castlingRights = { ...position.castlingRights };

  const movingPiece = board[move.from];
  if (!movingPiece) {
    throw new Error(`No piece at source square ${move.from}.`);
  }

  const capturedPiece = board[move.to] ?? null;

  // Move the piece (or promote).
  board[move.from] = null;
  if (move.flag === "promotion" || move.flag === "promotion-capture") {
    board[move.to] = { color: movingPiece.color, type: move.promotion };
  } else {
    board[move.to] = { ...movingPiece };
  }

  // Handle special captures & castling rook movement.
  if (move.flag === "en-passant") {
    const capturedPawnSquare: Square =
      move.to + (movingPiece.color === "white" ? -16 : 16);
    board[capturedPawnSquare] = null;
  } else if (move.flag === "king-side-castle") {
    if (movingPiece.color === "white") {
      board[5] = board[7] ?? null;
      board[7] = null;
    } else {
      board[117] = board[119] ?? null;
      board[119] = null;
    }
  } else if (move.flag === "queen-side-castle") {
    if (movingPiece.color === "white") {
      board[3] = board[0] ?? null;
      board[0] = null;
    } else {
      board[115] = board[112] ?? null;
      board[112] = null;
    }
  }

  // Update en passant square.
  const enPassantSquare: Square | null =
    move.flag === "double-pawn-push"
      ? move.from + (movingPiece.color === "white" ? 16 : -16)
      : null;

  // Update castling rights on king move or rook move/capture.
  if (movingPiece.type === "king") {
    if (movingPiece.color === "white") {
      castlingRights.whiteKingSide = false;
      castlingRights.whiteQueenSide = false;
    } else {
      castlingRights.blackKingSide = false;
      castlingRights.blackQueenSide = false;
    }
  }

  if (move.from === 0 || move.to === 0) castlingRights.whiteQueenSide = false;
  if (move.from === 7 || move.to === 7) castlingRights.whiteKingSide = false;
  if (move.from === 112 || move.to === 112) castlingRights.blackQueenSide = false;
  if (move.from === 119 || move.to === 119) castlingRights.blackKingSide = false;

  // Update clocks and side to move.
  const isResetHalfmove =
    movingPiece.type === "pawn" ||
    capturedPiece !== null ||
    move.flag === "en-passant";

  const halfmoveClock = isResetHalfmove ? 0 : position.halfmoveClock + 1;
  const fullmoveNumber =
    position.sideToMove === "black"
      ? position.fullmoveNumber + 1
      : position.fullmoveNumber;

  const sideToMove: Color =
    position.sideToMove === "white" ? "black" : "white";

  return {
    board,
    sideToMove,
    castlingRights,
    enPassantSquare,
    halfmoveClock,
    fullmoveNumber,
  };
}
