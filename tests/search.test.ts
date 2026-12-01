import { describe, expect, it } from "vitest";
import { parseFEN } from "../src/engine/fen.js";
import { indexToSquare, squareToIndex } from "../src/engine/square.js";
import { generateLegalMoves, isCheckmate } from "../src/engine/legalMoves.js";
import { makeMove } from "../src/engine/makeMove.js";
import {
  MATE_SCORE,
  SearchTreeRecorder,
  compareSearchAlgorithms,
  computeZobristKey,
  orderMoves,
  search,
} from "../src/search/index.js";

describe("Zobrist hashing", () => {
  it("produces deterministic keys and distinguishes sideToMove and castling", () => {
    const startW = parseFEN("rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1");
    const startB = parseFEN("rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR b KQkq - 0 1");
    const noCastle = parseFEN("rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w - - 0 1");

    expect(computeZobristKey(startW)).toBe(computeZobristKey(startW));
    expect(computeZobristKey(startW)).not.toBe(computeZobristKey(startB));
    expect(computeZobristKey(startW)).not.toBe(computeZobristKey(noCastle));
  });
});

describe("Move ordering", () => {
  it("prioritizes TT move, promotions, and MVV-LVA captures over quiet moves", () => {
    const pos = parseFEN("4k2q/6P1/8/3r4/8/2N5/8/4K3 w - - 0 1");
    const moves = generateLegalMoves(pos);
    const ordered = orderMoves(pos, moves);

    // Top move should be promotion-capture g7xh8=Q or promotion g7-g8=Q
    expect(ordered[0]!.flag === "promotion-capture" || ordered[0]!.flag === "promotion").toBe(true);

    // Knight capturing rook (Nxd5) should appear before quiet king moves
    const nxd5Index = ordered.findIndex(
      (m) => m.from === squareToIndex("c3") && m.to === squareToIndex("d5") && m.flag === "capture",
    );
    const quietKingIndex = ordered.findIndex(
      (m) => m.from === squareToIndex("e1") && m.flag === "normal",
    );
    expect(nxd5Index).toBeGreaterThan(-1);
    expect(nxd5Index).toBeLessThan(quietKingIndex);
  });
});

describe("Search algorithms", () => {
  it("Alpha-Beta returns the same score as Minimax while visiting fewer nodes", () => {
    const pos = parseFEN("r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 3");

    const mm = search(pos, { depth: 3, algorithm: "minimax" });
    const ab = search(pos, {
      depth: 3,
      algorithm: "alpha-beta",
      useQuiescence: false,
      useMoveOrdering: true,
    });

    expect(ab.score).toBe(mm.score);
    expect(ab.stats.nodes).toBeLessThan(mm.stats.nodes);
    expect(ab.stats.cutoffs).toBeGreaterThan(0);
  });

  it("finds Mate in 1", () => {
    // White Queen on h5, Bishop on c4, Black King on e8, f7 pawn pinned/weakened -> Qxf7#
    const mateIn1 = parseFEN("r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4");
    const result = search(mateIn1, { depth: 2, algorithm: "alpha-beta" });

    expect(result.bestMove).not.toBeNull();
    expect(indexToSquare(result.bestMove!.from)).toBe("h5");
    expect(indexToSquare(result.bestMove!.to)).toBe("f7");
    expect(result.score).toBeGreaterThan(MATE_SCORE - 10);
  });

  it("finds forced Mate in 2", () => {
    // 1. Re8+ Nxe8 2. Qxe8#
    const mateIn2 = parseFEN("6k1/2n2ppp/8/8/8/8/4R3/4Q1K1 w - - 0 1");
    const result = search(mateIn2, {
      depth: 4,
      algorithm: "iterative-deepening",
    });

    expect(result.bestMove).not.toBeNull();
    expect(indexToSquare(result.bestMove!.from)).toBe("e2");
    expect(indexToSquare(result.bestMove!.to)).toBe("e8");
    expect(result.score).toBeGreaterThan(MATE_SCORE - 10);

    // Playing out the PV should end in checkmate
    let pos = mateIn2;
    for (const move of result.pv) {
      pos = makeMove(pos, move);
    }
    expect(isCheckmate(pos)).toBe(true);
  });

  it("uses Quiescence search to avoid capturing a defended pawn with a queen", () => {
    // White Queen on d1 can capture Black pawn on d5, which is defended by Black knight on b6
    const pos = parseFEN("4k3/8/1n6/3p4/8/8/8/3QK3 w - - 0 1");

    const withQuiescence = search(pos, {
      depth: 1,
      algorithm: "alpha-beta",
      useQuiescence: true,
    });

    // Should NOT play Qxd5 because Nxd5 loses the queen
    expect(withQuiescence.bestMove).not.toBeNull();
    expect(indexToSquare(withQuiescence.bestMove!.to)).not.toBe("d5");
    expect(withQuiescence.stats.qNodes).toBeGreaterThan(0);
  });

  it("records a search tree with SearchTreeRecorder including pruned branches", () => {
    const pos = parseFEN("r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 3");
    const recorder = new SearchTreeRecorder();

    const result = search(pos, {
      depth: 2,
      algorithm: "alpha-beta",
      useQuiescence: false,
      observer: recorder,
    });

    expect(recorder.root).not.toBeNull();
    expect(recorder.root!.children.length).toBeGreaterThan(0);
    expect(recorder.root!.score).toBe(result.score);

    const hasPruned = (node: typeof recorder.root): boolean => {
      if (!node) return false;
      if (node.pruned) return true;
      return node.children.some(hasPruned);
    };
    expect(hasPruned(recorder.root)).toBe(true);
  });

  it("caps recorded nodes and marks truncated when maxNodes is exceeded", () => {
    const pos = parseFEN("r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 3");
    const recorder = new SearchTreeRecorder({ maxNodes: 10 });

    search(pos, {
      depth: 2,
      algorithm: "alpha-beta",
      useQuiescence: false,
      observer: recorder,
    });

    expect(recorder.recordedNodes).toBe(10);
    expect(recorder.truncated).toBe(true);

    recorder.clear();
    expect(recorder.recordedNodes).toBe(0);
    expect(recorder.truncated).toBe(false);
    expect(recorder.root).toBeNull();
  });

  it("compares search algorithms side-by-side and measures pruning savings", () => {
    const pos = parseFEN("r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 3");
    const entries = compareSearchAlgorithms(pos, 2);

    expect(entries).toHaveLength(4);
    expect(entries[0]!.id).toBe("minimax");
    expect(entries[0]!.pruningSavingsPct).toBeNull();

    for (const entry of entries.slice(1)) {
      expect(entry.pruningSavingsPct).not.toBeNull();
      expect(entry.pruningSavingsPct!).toBeGreaterThan(0);
      expect(entry.durationMs).toBeGreaterThanOrEqual(0);
      expect(entry.totalNodes).toBe(entry.result.stats.nodes + entry.result.stats.qNodes);
    }
  });
});
