import type { Move } from "../engine/move.js";
import type {
  SearchNodeEnterEvent,
  SearchNodeExitEvent,
  SearchObserver,
} from "./types.js";

export interface SearchTreeNode {
  id: number;
  parentId: number | null;
  depth: number;
  ply: number;
  move: Move | null;
  alpha: number;
  beta: number;
  isQuiescence: boolean;
  score: number | null;
  pruned: boolean;
  isLeaf: boolean;
  children: SearchTreeNode[];
}

/**
 * Records a structured search tree via SearchObserver hooks for visualization and debugging.
 */
export class SearchTreeRecorder implements SearchObserver {
  private readonly nodesById = new Map<number, SearchTreeNode>();
  public root: SearchTreeNode | null = null;

  onNodeEnter(event: SearchNodeEnterEvent): void {
    const node: SearchTreeNode = {
      id: event.id,
      parentId: event.parentId,
      depth: event.depth,
      ply: event.ply,
      move: event.move,
      alpha: event.alpha,
      beta: event.beta,
      isQuiescence: event.isQuiescence,
      score: null,
      pruned: false,
      isLeaf: false,
      children: [],
    };

    this.nodesById.set(node.id, node);

    if (event.parentId === null) {
      this.root = node;
    } else {
      const parent = this.nodesById.get(event.parentId);
      parent?.children.push(node);
    }
  }

  onNodeExit(event: SearchNodeExitEvent): void {
    const node = this.nodesById.get(event.id);
    if (!node) return;
    node.score = event.score;
    node.pruned = event.pruned;
    node.isLeaf = event.isLeaf;
  }

  clear(): void {
    this.nodesById.clear();
    this.root = null;
  }
}
