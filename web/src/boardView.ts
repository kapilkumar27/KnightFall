import type { Color, PositionState, Square } from "../../src/engine/types.js";
import type { Move, PromotionPiece } from "../../src/engine/move.js";
import { indexToSquare } from "../../src/engine/square.js";
import { findKingSquare, isInCheck } from "../../src/engine/attacks.js";
import { getPieceSquareValue } from "../../src/evaluation/pieceSquareTables.js";
import { MATE_SCORE } from "../../src/search/types.js";
import { renderPieceSvg } from "./pieces.js";

export function formatScore(score: number): string {
  if (Math.abs(score) > MATE_SCORE - 1000) {
    const plyToMate = MATE_SCORE - Math.abs(score);
    const movesToMate = Math.max(1, Math.ceil(plyToMate / 2));
    return score > 0 ? `M${movesToMate}` : `-M${movesToMate}`;
  }
  const pawns = score / 100;
  const sign = pawns > 0 ? "+" : "";
  return `${sign}${pawns.toFixed(2)}`;
}

export interface BoardRenderOptions {
  position: PositionState;
  flipped: boolean;
  selectedSquare: Square | null;
  legalMovesForSelected: Move[];
  lastMove: Move | null;
  hintMove: Move | null;
  showHeatmap: boolean;
  gamePhase: number;
  interactive: boolean;
  onSquareClick: (square: Square) => void;
}

export function renderBoard(
  container: HTMLElement,
  options: BoardRenderOptions,
): void {
  container.innerHTML = "";
  const {
    position,
    flipped,
    selectedSquare,
    legalMovesForSelected,
    lastMove,
    hintMove,
    showHeatmap,
    gamePhase,
    interactive,
    onSquareClick,
  } = options;

  const targetMoves = new Map<Square, Move[]>();
  for (const move of legalMovesForSelected) {
    const list = targetMoves.get(move.to);
    if (list) {
      list.push(move);
    } else {
      targetMoves.set(move.to, [move]);
    }
  }

  let checkSquare: Square | null = null;
  try {
    if (isInCheck(position, position.sideToMove)) {
      checkSquare = findKingSquare(position, position.sideToMove);
    }
  } catch {
    checkSquare = null;
  }

  const ranks = flipped ? [0, 1, 2, 3, 4, 5, 6, 7] : [7, 6, 5, 4, 3, 2, 1, 0];
  const files = flipped ? [7, 6, 5, 4, 3, 2, 1, 0] : [0, 1, 2, 3, 4, 5, 6, 7];

  for (let rIdx = 0; rIdx < 8; rIdx++) {
    const rank = ranks[rIdx]!;
    for (let fIdx = 0; fIdx < 8; fIdx++) {
      const file = files[fIdx]!;
      const sq = rank * 16 + file;
      const isLight = (rank + file) % 2 === 1;
      const piece = position.board[sq] ?? null;

      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `square ${isLight ? "light" : "dark"}`;
      btn.setAttribute("role", "gridcell");
      btn.setAttribute("aria-label", indexToSquare(sq));

      if (!interactive) {
        btn.style.cursor = "default";
      }

      if (lastMove && (lastMove.from === sq || lastMove.to === sq)) {
        btn.classList.add("last-move");
      }
      if (hintMove && (hintMove.from === sq || hintMove.to === sq)) {
        btn.classList.add("hint-move");
      }
      if (selectedSquare === sq) {
        btn.classList.add("selected");
      }
      if (checkSquare === sq) {
        btn.classList.add("in-check");
      }

      if (fIdx === 0) {
        const rankLabel = document.createElement("span");
        rankLabel.className = "coord-rank";
        rankLabel.textContent = String(rank + 1);
        btn.appendChild(rankLabel);
      }
      if (rIdx === 7) {
        const fileLabel = document.createElement("span");
        fileLabel.className = "coord-file";
        fileLabel.textContent = "abcdefgh"[file]!;
        btn.appendChild(fileLabel);
      }

      if (showHeatmap && piece) {
        const pstVal = Math.round(getPieceSquareValue(piece, sq, gamePhase));
        const overlay = document.createElement("div");
        overlay.className = "pst-overlay";
        const intensity = Math.min(0.55, Math.abs(pstVal) / 80);
        overlay.style.background =
          pstVal >= 0
            ? `rgba(16, 185, 129, ${intensity})`
            : `rgba(244, 63, 94, ${intensity})`;
        btn.appendChild(overlay);

        const pill = document.createElement("span");
        pill.className = "pst-pill";
        pill.textContent = pstVal > 0 ? `+${pstVal}` : String(pstVal);
        btn.appendChild(pill);
      }

      if (piece) {
        const span = document.createElement("span");
        span.className = "piece";
        span.innerHTML = renderPieceSvg(piece);
        btn.appendChild(span);
      }

      if (targetMoves.has(sq)) {
        const marker = document.createElement("span");
        marker.className = piece ? "legal-ring" : "legal-dot";
        btn.appendChild(marker);
      }

      btn.addEventListener("click", () => onSquareClick(sq));
      container.appendChild(btn);
    }
  }
}

export function showPromotionPicker(
  modalEl: HTMLElement,
  choicesEl: HTMLElement,
  color: Color,
  moves: Move[],
  onPick: (move: Move) => void,
): void {
  choicesEl.innerHTML = "";
  const order: PromotionPiece[] = ["queen", "rook", "bishop", "knight"];

  for (const promoType of order) {
    const matching = moves.find(
      (m) =>
        (m.flag === "promotion" || m.flag === "promotion-capture") &&
        m.promotion === promoType,
    );
    if (!matching) continue;

    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "promotion-btn";
    btn.title = promoType;
    btn.innerHTML = renderPieceSvg({ color, type: promoType });
    btn.addEventListener("click", () => {
      modalEl.classList.add("hidden");
      onPick(matching);
    });
    choicesEl.appendChild(btn);
  }

  modalEl.classList.remove("hidden");
}
