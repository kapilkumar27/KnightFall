import { describe, expect, it } from "vitest";
import { parseFEN, toFEN } from "../src/engine/fen.js";
import { makeMove } from "../src/engine/makeMove.js";
import { squareToIndex } from "../src/engine/square.js";

describe("makeMove", () => {
  it("executes a double pawn push and sets en passant square", () => {
    const pos = parseFEN("rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1");
    const next = makeMove(pos, {
      from: squareToIndex("e2"),
      to: squareToIndex("e4"),
      flag: "double-pawn-push",
    });

    expect(toFEN(next)).toBe("rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq e3 0 1");
    // Original position remains untouched
    expect(pos.sideToMove).toBe("white");
    expect(pos.enPassantSquare).toBeNull();
  });

  it("executes an en passant capture and removes the captured pawn", () => {
    const pos = parseFEN("4k3/8/8/3pP3/8/8/8/4K3 w - d6 0 1");
    const next = makeMove(pos, {
      from: squareToIndex("e5"),
      to: squareToIndex("d6"),
      flag: "en-passant",
    });

    expect(toFEN(next)).toBe("4k3/8/3P4/8/8/8/8/4K3 b - - 0 1");
  });

  it("executes king-side and queen-side castling and updates castling rights", () => {
    const pos = parseFEN("r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1");

    const afterWhiteOO = makeMove(pos, {
      from: squareToIndex("e1"),
      to: squareToIndex("g1"),
      flag: "king-side-castle",
    });
    expect(toFEN(afterWhiteOO)).toBe("r3k2r/8/8/8/8/8/8/R4RK1 b kq - 1 1");

    const afterBlackOOO = makeMove(afterWhiteOO, {
      from: squareToIndex("e8"),
      to: squareToIndex("c8"),
      flag: "queen-side-castle",
    });
    expect(toFEN(afterBlackOOO)).toBe("2kr3r/8/8/8/8/8/8/R4RK1 w - - 2 2");
  });

  it("executes a promotion capture and revokes castling rights if a rook is captured", () => {
    const pos = parseFEN("4k2r/6P1/8/8/8/8/8/4K3 w k - 0 1");
    const next = makeMove(pos, {
      from: squareToIndex("g7"),
      to: squareToIndex("h8"),
      flag: "promotion-capture",
      promotion: "queen",
    });

    expect(toFEN(next)).toBe("4k2Q/8/8/8/8/8/8/4K3 b - - 0 1");
  });
});
