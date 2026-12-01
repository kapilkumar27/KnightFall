import type { Move } from "../engine/move.js";

export const MATE_SCORE = 100_000;
export const INF = 1_000_000;

export type SearchAlgorithm = "minimax" | "alpha-beta" | "iterative-deepening";

export interface SearchNodeEnterEvent {
  id: number;
  parentId: number | null;
  depth: number;
  ply: number;
  move: Move | null;
  alpha: number;
  beta: number;
  isQuiescence: boolean;
}

export interface SearchNodeExitEvent {
  id: number;
  score: number;
  pruned: boolean;
  isLeaf: boolean;
}

export interface SearchObserver {
  onNodeEnter?(event: SearchNodeEnterEvent): void;
  onNodeExit?(event: SearchNodeExitEvent): void;
}

export interface SearchOptions {
  depth: number;
  algorithm?: SearchAlgorithm;
  useMoveOrdering?: boolean;
  useQuiescence?: boolean;
  useTranspositionTable?: boolean;
  observer?: SearchObserver;
}

export interface SearchStats {
  nodes: number;
  qNodes: number;
  cutoffs: number;
  ttHits: number;
  depthReached: number;
}

export interface SearchResult {
  bestMove: Move | null;
  score: number;
  pv: Move[];
  stats: SearchStats;
}
