import { describe, expect, it } from "vitest";
import { parseFEN } from "../src/engine/fen.js";
import { isInCheck, isSquareAttacked } from "../src/engine/attacks.js";
import { squareToIndex } from "../src/engine/square.js";

describe("attack and check detection", () => {
  it("detects pawn attacks for white and black", () => {
    const pos = parseFEN("4k3/8/8/3p4/4P3/8/8/4K3 w - - 0 1");

    expect(isSquareAttacked(pos, squareToIndex("d5"), "white")).toBe(true);
    expect(isSquareAttacked(pos, squareToIndex("f5"), "white")).toBe(true);
    expect(isSquareAttacked(pos, squareToIndex("e5"), "white")).toBe(false);

    expect(isSquareAttacked(pos, squareToIndex("c4"), "black")).toBe(true);
    expect(isSquareAttacked(pos, squareToIndex("e4"), "black")).toBe(true);
    expect(isSquareAttacked(pos, squareToIndex("d4"), "black")).toBe(false);
  });

  it("detects knight and sliding piece attacks, respecting blockers", () => {
    const pos = parseFEN("4k3/8/2n5/8/4P3/8/4R3/3QK3 w - - 0 1");

    expect(isSquareAttacked(pos, squareToIndex("e5"), "black")).toBe(true);
    expect(isSquareAttacked(pos, squareToIndex("a5"), "black")).toBe(true);
    expect(isSquareAttacked(pos, squareToIndex("e6"), "white")).toBe(false); // blocked by e4 pawn
    expect(isSquareAttacked(pos, squareToIndex("a4"), "white")).toBe(true); // queen diagonal
  });

  it("detects when a king is in check", () => {
    const checkPos = parseFEN("4k3/8/8/8/8/8/4R3/4K3 b - - 0 1");
    expect(isInCheck(checkPos, "black")).toBe(true);
    expect(isInCheck(checkPos, "white")).toBe(false);
  });
});
