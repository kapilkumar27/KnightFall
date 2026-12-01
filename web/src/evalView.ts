import type { PieceType, PositionState } from "../../src/engine/types.js";
import { isValidSquare } from "../../src/engine/square.js";
import { evaluatePosition } from "../../src/evaluation/evaluate.js";
import { PIECE_VALUES } from "../../src/evaluation/pieceValues.js";
import { formatScore } from "./boardView.js";

const COUNT_TYPES: Array<{ type: PieceType; label: string }> = [
  { type: "queen", label: "Queens" },
  { type: "rook", label: "Rooks" },
  { type: "bishop", label: "Bishops" },
  { type: "knight", label: "Knights" },
  { type: "pawn", label: "Pawns" },
];

export function renderEvaluationPanel(
  container: HTMLElement,
  position: PositionState,
  showHeatmap: boolean,
  onToggleHeatmap: (enabled: boolean) => void,
): void {
  const breakdown = evaluatePosition(position);

  const counts = {
    white: { pawn: 0, knight: 0, bishop: 0, rook: 0, queen: 0, king: 0 },
    black: { pawn: 0, knight: 0, bishop: 0, rook: 0, queen: 0, king: 0 },
  };

  for (let sq = 0; sq < 128; sq++) {
    if (!isValidSquare(sq)) continue;
    const p = position.board[sq];
    if (!p) continue;
    counts[p.color][p.type]++;
  }

  const mgPct = Math.round(breakdown.gamePhase * 100);
  const egPct = 100 - mgPct;

  container.innerHTML = `
    <div class="kpi-grid">
      <div class="kpi-card">
        <span class="kpi-label">White Perspective</span>
        <strong class="kpi-value">${formatScore(breakdown.scoreWhitePerspective)}</strong>
      </div>
      <div class="kpi-card">
        <span class="kpi-label">Side to Move (${position.sideToMove})</span>
        <strong class="kpi-value">${formatScore(breakdown.scoreSideToMove)}</strong>
      </div>
      <div class="kpi-card">
        <span class="kpi-label">Material Net</span>
        <strong class="kpi-value">${formatScore(breakdown.material.net)}</strong>
      </div>
      <div class="kpi-card">
        <span class="kpi-label">Positional (PST) Net</span>
        <strong class="kpi-value">${formatScore(breakdown.positional.net)}</strong>
      </div>
    </div>

    <div class="panel-card">
      <div class="pv-header">
        <span class="section-title">Game Phase Interpolation</span>
        <span class="muted small-text">Middlegame ${mgPct}% · Endgame ${egPct}%</span>
      </div>
      <div class="phase-track">
        <div class="phase-fill" style="width: ${mgPct}%"></div>
      </div>
      <p class="muted small-text">
        King Piece-Square Table smoothly interpolates between safe castled middlegame squares and active endgame centralization.
      </p>
    </div>

    <div class="panel-card">
      <div class="pv-header">
        <span class="section-title">Board PST Heatmap Overlay</span>
        <label class="toggle-label">
          <input id="heatmap-toggle" type="checkbox" ${showHeatmap ? "checked" : ""} />
          <span>Show PST values on squares</span>
        </label>
      </div>
      <p class="muted small-text">
        Green highlights indicate positive positional bonuses; red indicates positional penalties (in centipawns).
      </p>
    </div>

    <div class="panel-card">
      <h3 class="section-title" style="margin-bottom: 8px;">Evaluation Breakdown (Centipawns)</h3>
      <table class="eval-table">
        <thead>
          <tr>
            <th>Component</th>
            <th class="num">White</th>
            <th class="num">Black</th>
            <th class="num">Net (W − B)</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>Material</td>
            <td class="num">${breakdown.material.white}</td>
            <td class="num">${breakdown.material.black}</td>
            <td class="num">${breakdown.material.net >= 0 ? `+${breakdown.material.net}` : breakdown.material.net}</td>
          </tr>
          <tr>
            <td>Positional (PST)</td>
            <td class="num">${breakdown.positional.white}</td>
            <td class="num">${breakdown.positional.black}</td>
            <td class="num">${breakdown.positional.net >= 0 ? `+${breakdown.positional.net}` : breakdown.positional.net}</td>
          </tr>
          <tr>
            <td><strong>Total</strong></td>
            <td class="num"><strong>${breakdown.material.white + breakdown.positional.white}</strong></td>
            <td class="num"><strong>${breakdown.material.black + breakdown.positional.black}</strong></td>
            <td class="num"><strong>${breakdown.scoreWhitePerspective >= 0 ? `+${breakdown.scoreWhitePerspective}` : breakdown.scoreWhitePerspective}</strong></td>
          </tr>
        </tbody>
      </table>
    </div>

    <div class="panel-card">
      <h3 class="section-title" style="margin-bottom: 8px;">Material Count by Piece</h3>
      <table class="eval-table">
        <thead>
          <tr>
            <th>Piece</th>
            <th class="num">Weight</th>
            <th class="num">White</th>
            <th class="num">Black</th>
            <th class="num">Diff</th>
          </tr>
        </thead>
        <tbody>
          ${COUNT_TYPES.map(({ type, label }) => {
            const w = counts.white[type];
            const b = counts.black[type];
            const diff = w - b;
            return `
              <tr>
                <td>${label}</td>
                <td class="num">${PIECE_VALUES[type]}</td>
                <td class="num">${w}</td>
                <td class="num">${b}</td>
                <td class="num">${diff > 0 ? `+${diff}` : diff}</td>
              </tr>
            `;
          }).join("")}
        </tbody>
      </table>
    </div>
  `;

  const toggle = container.querySelector<HTMLInputElement>("#heatmap-toggle");
  toggle?.addEventListener("change", () => {
    onToggleHeatmap(toggle.checked);
  });
}
