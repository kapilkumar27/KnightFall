import type { PositionState } from "../engine/types.js";
import type { Move } from "../engine/move.js";
import { isInCheck } from "../engine/attacks.js";
import { generateLegalMoves } from "../engine/legalMoves.js";
import { makeMove } from "../engine/makeMove.js";
import { evaluate } from "../evaluation/evaluate.js";
import { orderMoves } from "./moveOrdering.js";
import {
  TranspositionTable,
  scoreFromTT,
  scoreToTT,
} from "./transpositionTable.js";
import type { TTFlag } from "./transpositionTable.js";
import { INF, MATE_SCORE } from "./types.js";
import type { SearchObserver, SearchOptions, SearchResult, SearchStats } from "./types.js";
import { computeZobristKey } from "./zobrist.js";

interface SearchContext {
  stats: SearchStats;
  useMoveOrdering: boolean;
  useQuiescence: boolean;
  tt: TranspositionTable | null;
  observer: SearchObserver | undefined;
  nextNodeId: number;
}

function isTacticalMove(move: Move): boolean {
  return (
    move.flag === "capture" ||
    move.flag === "en-passant" ||
    move.flag === "promotion" ||
    move.flag === "promotion-capture"
  );
}

function quiescence(
  position: PositionState,
  alpha: number,
  beta: number,
  ply: number,
  move: Move | null,
  parentId: number | null,
  ctx: SearchContext,
): { score: number; pv: Move[] } {
  const id = ctx.nextNodeId++;
  ctx.stats.qNodes++;

  ctx.observer?.onNodeEnter?.({
    id,
    parentId,
    depth: 0,
    ply,
    move,
    alpha,
    beta,
    isQuiescence: true,
  });

  const standPat = evaluate(position);

  if (standPat >= beta) {
    ctx.stats.cutoffs++;
    ctx.observer?.onNodeExit?.({ id, score: beta, pruned: true, isLeaf: true });
    return { score: beta, pv: [] };
  }

  let localAlpha = Math.max(alpha, standPat);
  let bestPv: Move[] = [];

  const tacticalMoves = generateLegalMoves(position).filter(isTacticalMove);
  const ordered = ctx.useMoveOrdering
    ? orderMoves(position, tacticalMoves)
    : tacticalMoves;

  if (ordered.length === 0) {
    ctx.observer?.onNodeExit?.({
      id,
      score: localAlpha,
      pruned: false,
      isLeaf: true,
    });
    return { score: localAlpha, pv: [] };
  }

  for (const childMove of ordered) {
    const childPos = makeMove(position, childMove);
    const child = quiescence(childPos, -beta, -localAlpha, ply + 1, childMove, id, ctx);
    const score = -child.score;

    if (score >= beta) {
      ctx.stats.cutoffs++;
      ctx.observer?.onNodeExit?.({ id, score: beta, pruned: true, isLeaf: false });
      return { score: beta, pv: [] };
    }

    if (score > localAlpha) {
      localAlpha = score;
      bestPv = [childMove, ...child.pv];
    }
  }

  ctx.observer?.onNodeExit?.({
    id,
    score: localAlpha,
    pruned: false,
    isLeaf: false,
  });

  return { score: localAlpha, pv: bestPv };
}

function alphaBeta(
  position: PositionState,
  depth: number,
  alpha: number,
  beta: number,
  ply: number,
  move: Move | null,
  parentId: number | null,
  ctx: SearchContext,
  rootHintMove?: Move | null,
): { score: number; pv: Move[] } {
  if (depth <= 0) {
    if (ctx.useQuiescence) {
      return quiescence(position, alpha, beta, ply, move, parentId, ctx);
    }

    const id = ctx.nextNodeId++;
    ctx.stats.nodes++;
    ctx.observer?.onNodeEnter?.({
      id,
      parentId,
      depth: 0,
      ply,
      move,
      alpha,
      beta,
      isQuiescence: false,
    });
    const score = evaluate(position);
    ctx.observer?.onNodeExit?.({ id, score, pruned: false, isLeaf: true });
    return { score, pv: [] };
  }

  const id = ctx.nextNodeId++;
  ctx.stats.nodes++;

  ctx.observer?.onNodeEnter?.({
    id,
    parentId,
    depth,
    ply,
    move,
    alpha,
    beta,
    isQuiescence: false,
  });

  if (ply > 0 && position.halfmoveClock >= 100) {
    ctx.observer?.onNodeExit?.({ id, score: 0, pruned: false, isLeaf: true });
    return { score: 0, pv: [] };
  }

  const originalAlpha = alpha;
  const key = ctx.tt ? computeZobristKey(position) : 0n;
  let ttMove: Move | null = rootHintMove ?? null;

  if (ctx.tt) {
    const entry = ctx.tt.get(key);
    if (entry) {
      ttMove = ttMove ?? entry.bestMove;
      if (entry.depth >= depth) {
        const ttScore = scoreFromTT(entry.score, ply);
        if (entry.flag === "exact") {
          ctx.stats.ttHits++;
          ctx.observer?.onNodeExit?.({ id, score: ttScore, pruned: false, isLeaf: true });
          return {
            score: ttScore,
            pv: entry.bestMove ? [entry.bestMove] : [],
          };
        }
        if (entry.flag === "lower" && ttScore > alpha) {
          alpha = ttScore;
        } else if (entry.flag === "upper" && ttScore < beta) {
          beta = ttScore;
        }
        if (alpha >= beta) {
          ctx.stats.ttHits++;
          ctx.stats.cutoffs++;
          ctx.observer?.onNodeExit?.({ id, score: ttScore, pruned: true, isLeaf: true });
          return { score: ttScore, pv: [] };
        }
      }
    }
  }

  const legalMoves = generateLegalMoves(position);
  if (legalMoves.length === 0) {
    const score = isInCheck(position, position.sideToMove)
      ? -MATE_SCORE + ply
      : 0;
    ctx.observer?.onNodeExit?.({ id, score, pruned: false, isLeaf: true });
    return { score, pv: [] };
  }

  const ordered = ctx.useMoveOrdering
    ? orderMoves(position, legalMoves, ttMove)
    : legalMoves;

  let bestScore = -INF;
  let bestMove: Move | null = null;
  let bestPv: Move[] = [];

  for (const childMove of ordered) {
    const childPos = makeMove(position, childMove);
    const child = alphaBeta(
      childPos,
      depth - 1,
      -beta,
      -alpha,
      ply + 1,
      childMove,
      id,
      ctx,
    );
    const score = -child.score;

    if (score > bestScore) {
      bestScore = score;
      bestMove = childMove;
      bestPv = [childMove, ...child.pv];
    }

    if (score > alpha) {
      alpha = score;
    }

    if (alpha >= beta) {
      ctx.stats.cutoffs++;
      if (ctx.tt) {
        ctx.tt.set({
          key,
          depth,
          score: scoreToTT(beta, ply),
          flag: "lower",
          bestMove: childMove,
        });
      }
      ctx.observer?.onNodeExit?.({ id, score: beta, pruned: true, isLeaf: false });
      return { score: beta, pv: [] };
    }
  }

  if (ctx.tt) {
    const flag: TTFlag = bestScore <= originalAlpha ? "upper" : "exact";
    ctx.tt.set({
      key,
      depth,
      score: scoreToTT(bestScore, ply),
      flag,
      bestMove,
    });
  }

  ctx.observer?.onNodeExit?.({
    id,
    score: bestScore,
    pruned: false,
    isLeaf: false,
  });

  return { score: bestScore, pv: bestPv };
}

/**
 * Negamax search with Alpha-Beta pruning, optional move ordering,
 * quiescence search, transposition table, and SearchObserver instrumentation.
 */
export function alphaBetaSearch(
  position: PositionState,
  options: SearchOptions,
): SearchResult {
  const ctx: SearchContext = {
    stats: {
      nodes: 0,
      qNodes: 0,
      cutoffs: 0,
      ttHits: 0,
      depthReached: options.depth,
    },
    useMoveOrdering: options.useMoveOrdering ?? true,
    useQuiescence: options.useQuiescence ?? false,
    tt: options.useTranspositionTable ? new TranspositionTable() : null,
    observer: options.observer,
    nextNodeId: 1,
  };

  const { score, pv } = alphaBeta(
    position,
    options.depth,
    -INF,
    INF,
    0,
    null,
    null,
    ctx,
  );

  return {
    bestMove: pv[0] ?? null,
    score,
    pv,
    stats: ctx.stats,
  };
}

/**
 * Iterative Deepening search from depth 1 to `options.depth`,
 * reusing a TranspositionTable and PV move hint across iterations.
 */
export function iterativeDeepeningSearch(
  position: PositionState,
  options: SearchOptions,
): SearchResult {
  const tt = options.useTranspositionTable === false ? null : new TranspositionTable();
  const cumulativeStats: SearchStats = {
    nodes: 0,
    qNodes: 0,
    cutoffs: 0,
    ttHits: 0,
    depthReached: 0,
  };

  let bestMove: Move | null = null;
  let bestScore = 0;
  let bestPv: Move[] = [];

  for (let d = 1; d <= options.depth; d++) {
    const isFinalDepth = d === options.depth;
    const ctx: SearchContext = {
      stats: {
        nodes: 0,
        qNodes: 0,
        cutoffs: 0,
        ttHits: 0,
        depthReached: d,
      },
      useMoveOrdering: options.useMoveOrdering ?? true,
      useQuiescence: options.useQuiescence ?? true,
      tt,
      // Only attach observer on the final depth so tree recording stays focused on the full search.
      observer: isFinalDepth ? options.observer : undefined,
      nextNodeId: 1,
    };

    const result = alphaBeta(
      position,
      d,
      -INF,
      INF,
      0,
      null,
      null,
      ctx,
      bestMove,
    );

    cumulativeStats.nodes += ctx.stats.nodes;
    cumulativeStats.qNodes += ctx.stats.qNodes;
    cumulativeStats.cutoffs += ctx.stats.cutoffs;
    cumulativeStats.ttHits += ctx.stats.ttHits;
    cumulativeStats.depthReached = d;

    if (result.pv.length > 0) {
      bestMove = result.pv[0] ?? bestMove;
      bestPv = result.pv;
    }
    bestScore = result.score;
  }

  return {
    bestMove,
    score: bestScore,
    pv: bestPv,
    stats: cumulativeStats,
  };
}
