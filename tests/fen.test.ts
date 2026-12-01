import { describe, expect, it } from "vitest";
import { createInitialPosition } from "../src/engine/initialPosition.js";
import { parseFEN, toFEN } from "../src/engine/fen.js";
import { squareToIndex } from "../src/engine/square.js";

const STARTING_FEN = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";
const KIWIPETE_FEN = "r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1";

describe("FEN parsing and serialization", () => {
  it("parses the starting FEN into the initial position", () => {
    const parsed = parseFEN(STARTING_FEN);
    const initial = createInitialPosition();

    expect(parsed).toEqual(initial);
  });

  it("serializes the initial position to the starting FEN", () => {
    const initial = createInitialPosition();

    expect(toFEN(initial)).toBe(STARTING_FEN);
  });

  it("round-trips complex FENs with castling, en passant, and clocks", () => {
    const fens = [
      STARTING_FEN,
      KIWIPETE_FEN,
      "rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq e3 0 1",
      "8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - - 5 42",
    ];

    for (const fen of fens) {
      expect(toFEN(parseFEN(fen))).toBe(fen);
    }
  });

  it("parses en passant square correctly", () => {
    const pos = parseFEN("rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq e3 0 1");
    expect(pos.sideToMove).toBe("black");
    expect(pos.enPassantSquare).toBe(squareToIndex("e3"));
  });

  it("rejects malformed FEN strings", () => {
    expect(() => parseFEN("rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0")).toThrow();
    expect(() => parseFEN("rnbqkbnr/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1")).toThrow();
    expect(() => parseFEN("rnbqkbnr/ppppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1")).toThrow();
    expect(() => parseFEN("rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR x KQkq - 0 1")).toThrow();
    expect(() => parseFEN("rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQxz - 0 1")).toThrow();
    expect(() => parseFEN("rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq e4 0 1")).toThrow();
    expect(() => parseFEN("rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - -1 1")).toThrow();
    expect(() => parseFEN("rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 0")).toThrow();
  });
});
