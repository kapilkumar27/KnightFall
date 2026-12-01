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

export interface SearchTreeRecorderOptions {
  maxNodes?: number | undefined;
}

/**
 * Records a structured search tree via SearchObserver hooks for visualization and debugging.
 */
export class SearchTreeRecorder implements SearchObserver {
  private readonly nodesById = new Map<number, SearchTreeNode>();
  private readonly maxNodes: number;
  public root: SearchTreeNode | null = null;
  public recordedNodes = 0;
  public truncated = false;

  constructor(options?: SearchTreeRecorderOptions) {
    this.maxNodes = options?.maxNodes ?? Infinity;
  }

  onNodeEnter(event: SearchNodeEnterEvent): void {
    if (this.recordedNodes >= this.maxNodes) {
      this.truncated = true;
      return;
    }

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
    this.recordedNodes++;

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
    this.recordedNodes = 0;
    this.truncated = false;
  }
}
