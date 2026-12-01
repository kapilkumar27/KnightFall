import type {
  Board,
  CastlingRights,
  Color,
  Piece,
  PieceType,
  PositionState,
  Square,
} from "./types.js";
import { indexToSquare, isValidSquare, squareToIndex } from "./square.js";
import { validatePosition } from "./validatePosition.js";

const CHAR_TO_PIECE_TYPE: Record<string, PieceType> = {
  p: "pawn",
  n: "knight",
  b: "bishop",
  r: "rook",
  q: "queen",
  k: "king",
};

const PIECE_TYPE_TO_CHAR: Record<PieceType, string> = {
  pawn: "p",
  knight: "n",
  bishop: "b",
  rook: "r",
  queen: "q",
  king: "k",
};

function parsePiecePlacement(placement: string): Board {
  const ranks = placement.split("/");
  if (ranks.length !== 8) {
    throw new Error(`Invalid FEN piece placement: expected 8 ranks, got ${ranks.length}.`);
  }

  const board: Board = Array(128).fill(null);

  for (let fenRank = 0; fenRank < 8; fenRank++) {
    const rankStr = ranks[fenRank]!;
    const boardRank = 7 - fenRank;
    let file = 0;

    for (const ch of rankStr) {
      if (ch >= "1" && ch <= "8") {
        file += Number(ch);
      } else {
        const lower = ch.toLowerCase();
        const type = CHAR_TO_PIECE_TYPE[lower];
        if (!type) {
          throw new Error(`Invalid FEN piece character: "${ch}".`);
        }
        if (file >= 8) {
          throw new Error(`Invalid FEN rank "${rankStr}": too many files.`);
        }
        const color: Color = ch === lower ? "black" : "white";
        board[boardRank * 16 + file] = { color, type };
        file++;
      }
    }

    if (file !== 8) {
      throw new Error(`Invalid FEN rank "${rankStr}": expected 8 files, got ${file}.`);
    }
  }

  return board;
}

function parseCastlingRights(castlingStr: string): CastlingRights {
  const rights: CastlingRights = {
    whiteKingSide: false,
    whiteQueenSide: false,
    blackKingSide: false,
    blackQueenSide: false,
  };

  if (castlingStr === "-") {
    return rights;
  }

  if (!/^[KQkq]+$/.test(castlingStr)) {
    throw new Error(`Invalid FEN castling rights: "${castlingStr}".`);
  }

  for (const ch of castlingStr) {
    if (ch === "K") rights.whiteKingSide = true;
    else if (ch === "Q") rights.whiteQueenSide = true;
    else if (ch === "k") rights.blackKingSide = true;
    else if (ch === "q") rights.blackQueenSide = true;
  }

  return rights;
}

function parseEnPassantSquare(epStr: string): Square | null {
  if (epStr === "-") {
    return null;
  }
  if (!/^[a-h][36]$/.test(epStr)) {
    throw new Error(`Invalid FEN en passant square: "${epStr}".`);
  }
  return squareToIndex(epStr);
}

/**
 * Parses a standard 6-field FEN string into a PositionState.
 */
export function parseFEN(fen: string): PositionState {
  const fields = fen.trim().split(/\s+/);
  if (fields.length !== 6) {
    throw new Error(`Invalid FEN: expected 6 fields, got ${fields.length}.`);
  }

  const [placement, activeColorStr, castlingStr, epStr, halfmoveStr, fullmoveStr] = fields as [
    string,
    string,
    string,
    string,
    string,
    string,
  ];

  const board = parsePiecePlacement(placement);

  let sideToMove: Color;
  if (activeColorStr === "w") {
    sideToMove = "white";
  } else if (activeColorStr === "b") {
    sideToMove = "black";
  } else {
    throw new Error(`Invalid FEN active color: "${activeColorStr}".`);
  }

  const castlingRights = parseCastlingRights(castlingStr);
  const enPassantSquare = parseEnPassantSquare(epStr);

  if (!/^\d+$/.test(halfmoveStr)) {
    throw new Error(`Invalid FEN halfmove clock: "${halfmoveStr}".`);
  }
  const halfmoveClock = Number(halfmoveStr);

  if (!/^\d+$/.test(fullmoveStr) || Number(fullmoveStr) < 1) {
    throw new Error(`Invalid FEN fullmove number: "${fullmoveStr}".`);
  }
  const fullmoveNumber = Number(fullmoveStr);

  const position: PositionState = {
    board,
    sideToMove,
    castlingRights,
    enPassantSquare,
    halfmoveClock,
    fullmoveNumber,
  };

  const errors = validatePosition(position);
  if (errors.length > 0) {
    throw new Error(`Invalid FEN position: ${errors.join(" ")}`);
  }

  return position;
}

function pieceToChar(piece: Piece): string {
  const ch = PIECE_TYPE_TO_CHAR[piece.type];
  return piece.color === "white" ? ch.toUpperCase() : ch;
}

/**
 * Serializes a PositionState into a standard 6-field FEN string.
 */
export function toFEN(position: PositionState): string {
  const rankStrings: string[] = [];

  for (let boardRank = 7; boardRank >= 0; boardRank--) {
    let rankStr = "";
    let emptyCount = 0;

    for (let file = 0; file < 8; file++) {
      const piece = position.board[boardRank * 16 + file] ?? null;
      if (piece === null) {
        emptyCount++;
      } else {
        if (emptyCount > 0) {
          rankStr += String(emptyCount);
          emptyCount = 0;
        }
        rankStr += pieceToChar(piece);
      }
    }

    if (emptyCount > 0) {
      rankStr += String(emptyCount);
    }

    rankStrings.push(rankStr);
  }

  const activeColor = position.sideToMove === "white" ? "w" : "b";

  let castling = "";
  if (position.castlingRights.whiteKingSide) castling += "K";
  if (position.castlingRights.whiteQueenSide) castling += "Q";
  if (position.castlingRights.blackKingSide) castling += "k";
  if (position.castlingRights.blackQueenSide) castling += "q";
  if (castling === "") castling = "-";

  const enPassant =
    position.enPassantSquare !== null && isValidSquare(position.enPassantSquare)
      ? indexToSquare(position.enPassantSquare)
      : "-";

  return [
    rankStrings.join("/"),
    activeColor,
    castling,
    enPassant,
    String(position.halfmoveClock),
    String(position.fullmoveNumber),
  ].join(" ");
}
