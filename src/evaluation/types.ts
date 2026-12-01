export interface SideScore {
  white: number;
  black: number;
  net: number;
}

export interface EvaluationBreakdown {
  material: SideScore;
  positional: SideScore;
  /** Normalized game phase: 1 = opening/middlegame, 0 = endgame. */
  gamePhase: number;
  /** Total centipawn score from White's perspective (+ favors White). */
  scoreWhitePerspective: number;
  /** Total centipawn score from the side-to-move's perspective (for Negamax). */
  scoreSideToMove: number;
}
