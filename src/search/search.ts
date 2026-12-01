import type { PositionState } from "../engine/types.js";
import { alphaBetaSearch, iterativeDeepeningSearch } from "./alphaBeta.js";
import { minimaxSearch } from "./minimax.js";
import type { SearchOptions, SearchResult } from "./types.js";

/**
 * Unified search entry point dispatching to Minimax, Alpha-Beta, or Iterative Deepening.
 */
export function search(
  position: PositionState,
  options: SearchOptions,
): SearchResult {
  const algorithm = options.algorithm ?? "alpha-beta";

  switch (algorithm) {
    case "minimax":
      return minimaxSearch(position, options.depth, options.observer);
    case "alpha-beta":
      return alphaBetaSearch(position, options);
    case "iterative-deepening":
      return iterativeDeepeningSearch(position, options);
  }
}
