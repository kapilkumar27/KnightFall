import type { PositionState } from "../engine/types.js";
import { search } from "./search.js";
import type { SearchOptions, SearchResult } from "./types.js";

export interface AlgorithmComparisonEntry {
  id: string;
  label: string;
  result: SearchResult;
  durationMs: number;
  totalNodes: number;
  pruningSavingsPct: number | null;
}

interface ComparisonSpec {
  id: string;
  label: string;
  options: Omit<SearchOptions, "depth">;
}

/**
 * Benchmarks four search configurations side-by-side at `depth` from `position`
 * so the UI can illustrate pruning efficiency across algorithms.
 */
export function compareSearchAlgorithms(
  position: PositionState,
  depth: number,
): AlgorithmComparisonEntry[] {
  const specs: ComparisonSpec[] = [
    {
      id: "minimax",
      label: "Minimax (No Pruning)",
      options: {
        algorithm: "minimax",
      },
    },
    {
      id: "ab-unordered",
      label: "Alpha-Beta (Unordered)",
      options: {
        algorithm: "alpha-beta",
        useMoveOrdering: false,
        useQuiescence: false,
        useTranspositionTable: false,
      },
    },
    {
      id: "ab-ordered",
      label: "Alpha-Beta + MVV-LVA",
      options: {
        algorithm: "alpha-beta",
        useMoveOrdering: true,
        useQuiescence: false,
        useTranspositionTable: false,
      },
    },
    {
      id: "id-full",
      label: "Iterative Deepening + TT + Q",
      options: {
        algorithm: "iterative-deepening",
        useMoveOrdering: true,
        useQuiescence: true,
        useTranspositionTable: true,
      },
    },
  ];

  const rawEntries = specs.map((spec) => {
    const start = performance.now();
    const result = search(position, { ...spec.options, depth });
    const durationMs = Math.round((performance.now() - start) * 100) / 100;
    return {
      id: spec.id,
      label: spec.label,
      result,
      durationMs,
      totalNodes: result.stats.nodes + result.stats.qNodes,
    };
  });

  const minimaxNodes = rawEntries[0]?.result.stats.nodes ?? 0;

  return rawEntries.map((entry, index) => {
    const pruningSavingsPct =
      index === 0
        ? null
        : minimaxNodes > 0
          ? Math.round(((minimaxNodes - entry.result.stats.nodes) / minimaxNodes) * 1000) / 10
          : 0;

    return {
      ...entry,
      pruningSavingsPct,
    };
  });
}
