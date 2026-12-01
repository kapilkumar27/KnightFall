import type { PositionState } from "../../src/engine/types.js";
import type { Move } from "../../src/engine/move.js";
import { makeMove } from "../../src/engine/makeMove.js";
import { moveToSan } from "../../src/engine/notation.js";
import type { SearchTreeNode, SearchTreeRecorder } from "../../src/search/observer.js";
import { INF } from "../../src/search/types.js";
import { formatScore } from "./boardView.js";

export interface TreeFilterOptions {
  showQuiescence: boolean;
  cutoffsOnly: boolean;
}

export interface TreeViewState {
  expandedIds: Set<number>;
  selectedNodeId: number | null;
}

function sameMove(a: Move, b: Move): boolean {
  if (a.from !== b.from || a.to !== b.to || a.flag !== b.flag) return false;
  if (
    (a.flag === "promotion" || a.flag === "promotion-capture") &&
    (b.flag === "promotion" || b.flag === "promotion-capture")
  ) {
    return a.promotion === b.promotion;
  }
  return true;
}

function computePvNodeIds(root: SearchTreeNode | null, pv: Move[]): Set<number> {
  const ids = new Set<number>();
  if (!root) return ids;
  ids.add(root.id);

  let current: SearchTreeNode | undefined = root;
  for (const pvMove of pv) {
    if (!current) break;
    const match: SearchTreeNode | undefined = current.children.find(
      (child) => child.move !== null && sameMove(child.move, pvMove),
    );
    if (!match) break;
    ids.add(match.id);
    current = match;
  }
  return ids;
}

function formatBound(val: number): string {
  if (val <= -INF + 1000) return "-∞";
  if (val >= INF - 1000) return "+∞";
  return formatScore(val);
}

function subtreeHasPruned(node: SearchTreeNode): boolean {
  if (node.pruned) return true;
  return node.children.some(subtreeHasPruned);
}

export function createInitialTreeViewState(root: SearchTreeNode | null): TreeViewState {
  const expandedIds = new Set<number>();
  if (root) {
    expandedIds.add(root.id);
  }
  return {
    expandedIds,
    selectedNodeId: root ? root.id : null,
  };
}

export function expandToDepth(
  root: SearchTreeNode | null,
  maxPly: number,
  expandedIds: Set<number>,
): void {
  if (!root) return;
  const walk = (node: SearchTreeNode): void => {
    if (node.ply < maxPly && node.children.length > 0) {
      expandedIds.add(node.id);
      for (const child of node.children) {
        walk(child);
      }
    }
  };
  walk(root);
}

export interface RenderTreeOptions {
  container: HTMLElement;
  truncationEl: HTMLElement;
  rootPosition: PositionState;
  recorder: SearchTreeRecorder | null;
  pv: Move[];
  filters: TreeFilterOptions;
  state: TreeViewState;
  onSelectNode: (
    node: SearchTreeNode,
    positionAtNode: PositionState,
    pathLabel: string,
  ) => void;
  onToggleExpand: () => void;
}

export function renderSearchTree(options: RenderTreeOptions): void {
  const {
    container,
    truncationEl,
    rootPosition,
    recorder,
    pv,
    filters,
    state,
    onSelectNode,
    onToggleExpand,
  } = options;

  container.innerHTML = "";

  if (!recorder || !recorder.root) {
    truncationEl.classList.add("hidden");
    const empty = document.createElement("p");
    empty.className = "muted";
    empty.textContent = "Run a search to visualize the search tree.";
    container.appendChild(empty);
    return;
  }

  if (recorder.truncated) {
    truncationEl.classList.remove("hidden");
    truncationEl.textContent = `Tree display capped at ${recorder.recordedNodes.toLocaleString()} nodes to keep the UI responsive (full search stats above remain exact).`;
  } else {
    truncationEl.classList.add("hidden");
  }

  const pvIds = computePvNodeIds(recorder.root, pv);

  const renderNode = (
    node: SearchTreeNode,
    posAtNode: PositionState,
    moveLabel: string,
    pathLabels: string[],
  ): HTMLElement | null => {
    if (!filters.showQuiescence && node.isQuiescence) {
      return null;
    }
    if (filters.cutoffsOnly && node.parentId !== null && !subtreeHasPruned(node)) {
      return null;
    }

    const wrap = document.createElement("div");
    wrap.className = "tree-node-wrap";

    const visibleChildren = node.children.filter((c) => {
      if (!filters.showQuiescence && c.isQuiescence) return false;
      if (filters.cutoffsOnly && !subtreeHasPruned(c)) return false;
      return true;
    });

    const isExpanded = state.expandedIds.has(node.id);
    const row = document.createElement("div");
    row.className = "tree-row";
    if (state.selectedNodeId === node.id) row.classList.add("selected");
    if (node.pruned) row.classList.add("pruned-row");
    else if (pvIds.has(node.id)) row.classList.add("pv-row");

    if (visibleChildren.length > 0) {
      const toggleBtn = document.createElement("button");
      toggleBtn.type = "button";
      toggleBtn.className = "tree-toggle";
      toggleBtn.textContent = isExpanded ? "▾" : "▸";
      toggleBtn.setAttribute("aria-label", isExpanded ? "Collapse node" : "Expand node");
      toggleBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        if (isExpanded) {
          state.expandedIds.delete(node.id);
        } else {
          state.expandedIds.add(node.id);
        }
        onToggleExpand();
      });
      row.appendChild(toggleBtn);
    } else {
      const spacer = document.createElement("span");
      spacer.className = "tree-toggle-spacer";
      row.appendChild(spacer);
    }

    const moveSpan = document.createElement("span");
    moveSpan.className = "tree-move";
    moveSpan.textContent = moveLabel;
    row.appendChild(moveSpan);

    const scoreSpan = document.createElement("span");
    scoreSpan.className = "tree-score";
    scoreSpan.textContent = node.score !== null ? formatScore(node.score) : "…";
    row.appendChild(scoreSpan);

    const boundsSpan = document.createElement("span");
    boundsSpan.className = "tree-bounds";
    boundsSpan.textContent = `[${formatBound(node.alpha)}, ${formatBound(node.beta)}]`;
    row.appendChild(boundsSpan);

    if (pvIds.has(node.id) && node.parentId !== null) {
      const b = document.createElement("span");
      b.className = "badge badge-pv";
      b.textContent = "PV";
      row.appendChild(b);
    }
    if (node.pruned) {
      const b = document.createElement("span");
      b.className = "badge badge-cutoff";
      b.textContent = "β-CUTOFF";
      row.appendChild(b);
    }
    if (node.isQuiescence) {
      const b = document.createElement("span");
      b.className = "badge badge-q";
      b.textContent = "Q";
      row.appendChild(b);
    }
    if (node.isLeaf && !node.pruned) {
      const b = document.createElement("span");
      b.className = "badge badge-leaf";
      b.textContent = "LEAF";
      row.appendChild(b);
    }

    row.addEventListener("click", () => {
      state.selectedNodeId = node.id;
      const label =
        pathLabels.length === 0 ? "Root position" : `Node: ${pathLabels.join(" ")}`;
      onSelectNode(node, posAtNode, label);
    });

    wrap.appendChild(row);

    if (isExpanded && visibleChildren.length > 0) {
      const childrenEl = document.createElement("div");
      childrenEl.className = "tree-children";
      for (const child of visibleChildren) {
        if (!child.move) continue;
        const childSan = moveToSan(posAtNode, child.move);
        const childPos = makeMove(posAtNode, child.move);
        const childEl = renderNode(child, childPos, childSan, [
          ...pathLabels,
          childSan,
        ]);
        if (childEl) {
          childrenEl.appendChild(childEl);
        }
      }
      wrap.appendChild(childrenEl);
    }

    return wrap;
  };

  const rootEl = renderNode(recorder.root, rootPosition, "Root", []);
  if (rootEl) {
    container.appendChild(rootEl);
  }
}
