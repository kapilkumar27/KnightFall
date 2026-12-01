import type { Move } from "../engine/move.js";
import { MATE_SCORE } from "./types.js";

export type TTFlag = "exact" | "lower" | "upper";

export interface TTEntry {
  key: bigint;
  depth: number;
  score: number;
  flag: TTFlag;
  bestMove: Move | null;
}

const MATE_THRESHOLD = MATE_SCORE - 1000;

export function scoreToTT(score: number, ply: number): number {
  if (score > MATE_THRESHOLD) return score + ply;
  if (score < -MATE_THRESHOLD) return score - ply;
  return score;
}

export function scoreFromTT(score: number, ply: number): number {
  if (score > MATE_THRESHOLD) return score - ply;
  if (score < -MATE_THRESHOLD) return score + ply;
  return score;
}

export class TranspositionTable {
  private readonly table = new Map<bigint, TTEntry>();

  get(key: bigint): TTEntry | undefined {
    return this.table.get(key);
  }

  set(entry: TTEntry): void {
    const existing = this.table.get(entry.key);
    if (!existing || entry.depth >= existing.depth) {
      this.table.set(entry.key, entry);
    }
  }

  clear(): void {
    this.table.clear();
  }

  get size(): number {
    return this.table.size;
  }
}
