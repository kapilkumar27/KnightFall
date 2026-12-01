import { describe, expect, it } from "vitest";
import { parseFEN } from "../src/engine/fen.js";
import { moveToSan, moveToUci } from "../src/engine/notation.js";
import { squareToIndex } from "../src/engine/square.js";

describe("Move notation (UCI and SAN)", () => {
  it("formats UCI moves including promotions", () => {
    expect(
      moveToUci({
        from: squareToIndex("e2"),
        to: squareToIndex("e4"),
        flag: "double-pawn-push",
      }),
    ).toBe("e2e4");

    expect(
      moveToUci({
        from: squareToIndex("e7"),
        to: squareToIndex("e8"),
        flag: "promotion",
        promotion: "knight",
      }),
    ).toBe("e7e8n");
  });

  it("formats pawn pushes, captures, and en passant in SAN", () => {
    const start = parseFEN("rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1");
    expect(
      moveToSan(start, {
        from: squareToIndex("e2"),
        to: squareToIndex("e4"),
        flag: "double-pawn-push",
      }),
    ).toBe("e4");

    const epPos = parseFEN("4k3/8/8/3pP3/8/8/8/4K3 w - d6 0 1");
    expect(
      moveToSan(epPos, {
        from: squareToIndex("e5"),
        to: squareToIndex("d6"),
        flag: "en-passant",
      }),
    ).toBe("exd6");
  });

  it("formats castling, promotions, check, and checkmate in SAN", () => {
    const castlePos = parseFEN("r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1");
    expect(
      moveToSan(castlePos, {
        from: squareToIndex("e1"),
        to: squareToIndex("g1"),
        flag: "king-side-castle",
      }),
    ).toBe("O-O");
    expect(
      moveToSan(castlePos, {
        from: squareToIndex("e1"),
        to: squareToIndex("c1"),
        flag: "queen-side-castle",
      }),
    ).toBe("O-O-O");

    const promoCheckPos = parseFEN("4k3/2P5/8/8/8/8/8/4K3 w - - 0 1");
    expect(
      moveToSan(promoCheckPos, {
        from: squareToIndex("c7"),
        to: squareToIndex("c8"),
        flag: "promotion",
        promotion: "queen",
      }),
    ).toBe("c8=Q+");

    const matePos = parseFEN("r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4");
    expect(
      moveToSan(matePos, {
        from: squareToIndex("h5"),
        to: squareToIndex("f7"),
        flag: "capture",
      }),
    ).toBe("Qxf7#");
  });

  it("disambiguates knights and rooks by file and rank", () => {
    const knightDisambig = parseFEN("4k3/8/8/8/8/8/1N3N2/4K3 w - - 0 1");
    expect(
      moveToSan(knightDisambig, {
        from: squareToIndex("b2"),
        to: squareToIndex("d3"),
        flag: "normal",
      }),
    ).toBe("Nbd3");

    const rookDisambig = parseFEN("k7/8/8/4R3/8/8/8/4R2K w - - 0 1");
    expect(
      moveToSan(rookDisambig, {
        from: squareToIndex("e1"),
        to: squareToIndex("e4"),
        flag: "normal",
      }),
    ).toBe("R1e4");
  });
});
