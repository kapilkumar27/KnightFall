import { describe, expect, it } from "vitest";
import { createInitialPosition } from "../src/engine/initialPosition.js";
import { parseFEN } from "../src/engine/fen.js";
import { evaluate, evaluatePosition } from "../src/evaluation/evaluate.js";

describe("position evaluation", () => {
  it("evaluates the symmetric starting position as 0", () => {
    const start = createInitialPosition();
    const breakdown = evaluatePosition(start);

    expect(breakdown.gamePhase).toBe(1);
    expect(breakdown.material.net).toBe(0);
    expect(breakdown.positional.net).toBe(0);
    expect(breakdown.scoreWhitePerspective).toBe(0);
    expect(breakdown.scoreSideToMove).toBe(0);
  });

  it("reflects material advantage for White and negates for Black to move", () => {
    // White is up a queen
    const whiteToMove = parseFEN("4k3/8/8/8/8/8/8/3QK3 w - - 0 1");
    const blackToMove = parseFEN("4k3/8/8/8/8/8/8/3QK3 b - - 0 1");

    const wEval = evaluatePosition(whiteToMove);
    expect(wEval.material.net).toBe(900);
    expect(wEval.scoreWhitePerspective).toBeGreaterThan(800);
    expect(wEval.scoreSideToMove).toBe(wEval.scoreWhitePerspective);

    expect(evaluate(blackToMove)).toBe(-wEval.scoreWhitePerspective);
  });

  it("rewards centralized knights over rim knights", () => {
    const centralized = parseFEN("4k3/8/8/8/4N3/8/8/4K3 w - - 0 1");
    const rim = parseFEN("4k3/8/8/8/8/8/8/N3K3 w - - 0 1");

    expect(evaluate(centralized)).toBeGreaterThan(evaluate(rim));
  });

  it("uses endgame king activity when no non-pawn material remains", () => {
    const centerKing = parseFEN("4k3/8/8/8/4K3/8/8/8 w - - 0 1");
    const cornerKing = parseFEN("4k3/8/8/8/8/8/8/K7 w - - 0 1");

    const centerEval = evaluatePosition(centerKing);
    expect(centerEval.gamePhase).toBe(0);
    expect(centerEval.scoreSideToMove).toBeGreaterThan(evaluate(cornerKing));
  });
});
