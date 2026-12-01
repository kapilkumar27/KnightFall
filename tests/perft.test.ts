import { describe, expect, it } from "vitest";
import { parseFEN } from "../src/engine/fen.js";
import { isCheckmate, isStalemate } from "../src/engine/legalMoves.js";
import { perft } from "../src/engine/perft.js";

describe("Perft & legal move generation", () => {
  it("matches standard Perft counts from the starting position", () => {
    const start = parseFEN("rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1");

    expect(perft(start, 1)).toBe(20);
    expect(perft(start, 2)).toBe(400);
    expect(perft(start, 3)).toBe(8902);
  });

  it("matches standard Perft counts for Kiwipete (castling, promotions, en passant)", () => {
    const kiwipete = parseFEN(
      "r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1",
    );

    expect(perft(kiwipete, 1)).toBe(48);
    expect(perft(kiwipete, 2)).toBe(2039);
    expect(perft(kiwipete, 3)).toBe(97862);
  });

  it("matches standard Perft counts for Position 3 (en passant horizontal pin)", () => {
    const pos3 = parseFEN("8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - - 0 1");

    expect(perft(pos3, 1)).toBe(14);
    expect(perft(pos3, 2)).toBe(191);
    expect(perft(pos3, 3)).toBe(2812);
  });

  it("detects checkmate and stalemate", () => {
    const foolsMate = parseFEN("rnb1kbnr/pppp1ppp/8/4p3/6Pq/5P2/PPPPP2P/RNBQKBNR w KQkq - 1 3");
    expect(isCheckmate(foolsMate)).toBe(true);
    expect(isStalemate(foolsMate)).toBe(false);

    const stalemate = parseFEN("7k/5Q2/6K1/8/8/8/8/8 b - - 0 1");
    expect(isStalemate(stalemate)).toBe(true);
    expect(isCheckmate(stalemate)).toBe(false);
  });
});
