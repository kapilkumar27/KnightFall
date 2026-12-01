import type { PositionState } from "../engine/types.js";
import type { Move } from "../engine/move.js";
import { isInCheck } from "../engine/attacks.js";
import { generateLegalMoves } from "../engine/legalMoves.js";
import { makeMove } from "../engine/makeMove.js";
import { evaluate } from "../evaluation/evaluate.js";
import { INF, MATE_SCORE } from "./types.js";
import type { SearchObserver, SearchResult, SearchStats } from "./types.js";

interface MinimaxContext {
  stats: SearchStats;
  observer: SearchObserver | undefined;
  nextNodeId: number;
}

function negamax(
  position: PositionState,
  depth: number,
  ply: number,
  move: Move | null,
  parentId: number | null,
  ctx: MinimaxContext,
): { score: number; pv: Move[] } {
  const id = ctx.nextNodeId++;
  ctx.stats.nodes++;

  ctx.observer?.onNodeEnter?.({
    id,
    parentId,
    depth,
    ply,
    move,
    alpha: -INF,
    beta: INF,
    isQuiescence: false,
  });

  if (ply > 0 && position.halfmoveClock >= 100) {
    ctx.observer?.onNodeExit?.({ id, score: 0, pruned: false, isLeaf: true });
    return { score: 0, pv: [] };
  }

  const legalMoves = generateLegalMoves(position);
  if (legalMoves.length === 0) {
    const score = isInCheck(position, position.sideToMove)
      ? -MATE_SCORE + ply
      : 0;
    ctx.observer?.onNodeExit?.({ id, score, pruned: false, isLeaf: true });
    return { score, pv: [] };
  }

  if (depth <= 0) {
    const score = evaluate(position);
    ctx.observer?.onNodeExit?.({ id, score, pruned: false, isLeaf: true });
    return { score, pv: [] };
  }

  let bestScore = -INF;
  let bestPv: Move[] = [];

  for (const childMove of legalMoves) {
    const childPos = makeMove(position, childMove);
    const childResult = negamax(childPos, depth - 1, ply + 1, childMove, id, ctx);
    const score = -childResult.score;

    if (score > bestScore) {
      bestScore = score;
      bestPv = [childMove, ...childResult.pv];
    }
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
 * Pure Negamax (Minimax) search without alpha-beta pruning.
 * Useful as an educational baseline for comparing node counts against Alpha-Beta.
 */
export function minimaxSearch(
  position: PositionState,
  depth: number,
  observer?: SearchObserver,
): SearchResult {
  const ctx: MinimaxContext = {
    stats: {
      nodes: 0,
      qNodes: 0,
      cutoffs: 0,
      ttHits: 0,
      depthReached: depth,
    },
    observer,
    nextNodeId: 1,
  };

  const { score, pv } = negamax(position, depth, 0, null, null, ctx);

  return {
    bestMove: pv[0] ?? null,
    score,
    pv,
    stats: ctx.stats,
  };
}
