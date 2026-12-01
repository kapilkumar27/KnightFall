import type { PositionState } from "../../src/engine/types.js";
import { moveToSan } from "../../src/engine/notation.js";
import type { AlgorithmComparisonEntry } from "../../src/search/compare.js";
import { formatScore } from "./boardView.js";

export function renderComparisonResults(
  container: HTMLElement,
  position: PositionState,
  entries: AlgorithmComparisonEntry[],
): void {
  if (entries.length === 0) {
    container.innerHTML = `<div class="panel-card muted">No comparison results.</div>`;
    return;
  }

  const maxNodes = Math.max(1, ...entries.map((e) => e.totalNodes));

  const barsHtml = entries
    .map((entry) => {
      const pct = Math.max(2, Math.round((entry.totalNodes / maxNodes) * 100));
      const savingsText =
        entry.pruningSavingsPct !== null
          ? ` (${entry.pruningSavingsPct}% fewer search nodes)`
          : " (baseline)";
      return `
        <div class="bar-item">
          <div class="bar-meta">
            <span><strong>${entry.label}</strong></span>
            <span class="muted">${entry.totalNodes.toLocaleString()} nodes${savingsText}</span>
          </div>
          <div class="bar-track">
            <div class="bar-fill" style="width: ${pct}%"></div>
          </div>
        </div>
      `;
    })
    .join("");

  const rowsHtml = entries
    .map((entry) => {
      const bestSan = entry.result.bestMove
        ? moveToSan(position, entry.result.bestMove)
        : "—";
      const savings =
        entry.pruningSavingsPct !== null ? `${entry.pruningSavingsPct}%` : "—";
      return `
        <tr>
          <td><strong>${entry.label}</strong></td>
          <td class="num">${bestSan}</td>
          <td class="num">${formatScore(entry.result.score)}</td>
          <td class="num">${entry.result.stats.nodes.toLocaleString()}</td>
          <td class="num">${entry.result.stats.qNodes.toLocaleString()}</td>
          <td class="num">${entry.result.stats.cutoffs.toLocaleString()}</td>
          <td class="num">${entry.result.stats.ttHits.toLocaleString()}</td>
          <td class="num">${entry.durationMs.toFixed(1)} ms</td>
          <td class="num">${savings}</td>
        </tr>
      `;
    })
    .join("");

  container.innerHTML = `
    <div class="panel-card">
      <h3 class="section-title" style="margin-bottom: 10px;">Node Reduction Comparison</h3>
      <div class="bar-list">${barsHtml}</div>
    </div>

    <div class="panel-card" style="overflow-x: auto;">
      <h3 class="section-title" style="margin-bottom: 8px;">Detailed Metrics</h3>
      <table class="eval-table">
        <thead>
          <tr>
            <th>Algorithm</th>
            <th class="num">Best</th>
            <th class="num">Score</th>
            <th class="num">Nodes</th>
            <th class="num">Q-Nodes</th>
            <th class="num">Cutoffs</th>
            <th class="num">TT Hits</th>
            <th class="num">Time</th>
            <th class="num">Savings</th>
          </tr>
        </thead>
        <tbody>${rowsHtml}</tbody>
      </table>
    </div>
  `;
}
