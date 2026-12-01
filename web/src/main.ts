import type { Color, PieceType, PositionState, Square } from "../../src/engine/types.js";
import type { Move } from "../../src/engine/move.js";
import { createInitialPosition } from "../../src/engine/initialPosition.js";
import { parseFEN, toFEN } from "../../src/engine/fen.js";
import { generateLegalMoves, isCheckmate, isStalemate } from "../../src/engine/legalMoves.js";
import { makeMove } from "../../src/engine/makeMove.js";
import { moveToSan } from "../../src/engine/notation.js";
import { isInCheck } from "../../src/engine/attacks.js";
import { isValidSquare } from "../../src/engine/square.js";
import { evaluatePosition } from "../../src/evaluation/evaluate.js";
import { search } from "../../src/search/search.js";
import { SearchTreeRecorder } from "../../src/search/observer.js";
import { compareSearchAlgorithms } from "../../src/search/compare.js";
import type { SearchAlgorithm, SearchOptions, SearchResult } from "../../src/search/types.js";
import { PRESET_POSITIONS } from "./presets.js";
import { formatScore, renderBoard, showPromotionPicker } from "./boardView.js";
import { renderMiniPieceSvg } from "./pieces.js";
import {
  createInitialTreeViewState,
  expandToDepth,
  renderSearchTree,
  type TreeViewState,
} from "./treeView.js";
import { renderEvaluationPanel } from "./evalView.js";
import { renderComparisonResults } from "./compareView.js";
import { playMoveSound } from "./sound.js";

interface HistoryEntry {
  position: PositionState;
  lastMove: Move | null;
}

interface PreviewState {
  label: string;
  position: PositionState;
  lastMove: Move | null;
  activePvIndex: number | null;
}

type RailPanelId = "game" | "tree" | "stat" | "info";
type StudioTheme = "hatch" | "emerald" | "crimson";

const THEMES: StudioTheme[] = ["hatch", "emerald", "crimson"];

function qs<T extends HTMLElement>(selector: string): T {
  const el = document.querySelector<T>(selector);
  if (!el) {
    throw new Error(`Missing required DOM element: ${selector}`);
  }
  return el;
}

// Left Panel & Rail Elements
const leftPanelEl = qs<HTMLElement>("#left-panel");
const railPanelEls = Array.from(document.querySelectorAll<HTMLElement>(".rail-panel"));
const railPanelBtns = Array.from(document.querySelectorAll<HTMLButtonElement>(".rail-item[data-panel]"));
const railXrayBtn = qs<HTMLButtonElement>("#rail-xray-btn");
const railThemeBtn = qs<HTMLButtonElement>("#rail-theme-btn");
const soundBtn = qs<HTMLButtonElement>("#sound-btn");
const soundIconOn = qs<HTMLElement>("#sound-icon-on");
const soundIconOff = qs<HTMLElement>("#sound-icon-off");
const panelCollapseBtn = qs<HTMLButtonElement>("#panel-collapse-btn");
const collapseChevron = qs<HTMLElement>("#collapse-chevron");

// Game Setup Controls
const depthPills = Array.from(document.querySelectorAll<HTMLButtonElement>(".depth-pill"));
const clockPills = Array.from(document.querySelectorAll<HTMLButtonElement>(".clock-pill"));
const sidePills = Array.from(document.querySelectorAll<HTMLButtonElement>(".side-pill"));
const swatchBtns = Array.from(document.querySelectorAll<HTMLButtonElement>(".swatch-btn"));
const presetSelect = qs<HTMLSelectElement>("#preset-select");
const pauseBtn = qs<HTMLButtonElement>("#pause-btn");
const playVsEngineCheckbox = qs<HTMLInputElement>("#play-vs-engine");

// Inspector Controls
const searchAlgoSelect = qs<HTMLSelectElement>("#search-algo");
const searchDepthSelect = qs<HTMLSelectElement>("#search-depth");
const optOrderingCheckbox = qs<HTMLInputElement>("#opt-ordering");
const optQuiescenceCheckbox = qs<HTMLInputElement>("#opt-quiescence");
const runSearchBtn = qs<HTMLButtonElement>("#run-search-btn");
const minimaxWarningEl = qs<HTMLElement>("#minimax-warning");

const kpiBestMoveEl = qs<HTMLElement>("#kpi-best-move");
const kpiScoreEl = qs<HTMLElement>("#kpi-score");
const kpiNodesEl = qs<HTMLElement>("#kpi-nodes");
const kpiCutoffsEl = qs<HTMLElement>("#kpi-cutoffs");
const kpiTimeEl = qs<HTMLElement>("#kpi-time");

const filterQuiescenceCheckbox = qs<HTMLInputElement>("#filter-quiescence");
const filterCutoffsCheckbox = qs<HTMLInputElement>("#filter-cutoffs");
const expandD2Btn = qs<HTMLButtonElement>("#expand-d2-btn");
const collapseAllBtn = qs<HTMLButtonElement>("#collapse-all-btn");
const treeTruncationEl = qs<HTMLElement>("#tree-truncation");
const treeContainerEl = qs<HTMLElement>("#tree-container");

const compareDepthSelect = qs<HTMLSelectElement>("#compare-depth");
const runCompareBtn = qs<HTMLButtonElement>("#run-compare-btn");
const compareContainerEl = qs<HTMLElement>("#compare-container");

const fenInput = qs<HTMLInputElement>("#fen-input");
const loadFenBtn = qs<HTMLButtonElement>("#load-fen-btn");
const fenErrorEl = qs<HTMLElement>("#fen-error");
const evalContainerEl = qs<HTMLElement>("#eval-container");

// Board Stage Elements
const previewBannerEl = qs<HTMLElement>("#preview-banner");
const previewLabelEl = qs<HTMLElement>("#preview-label");
const exitPreviewBtn = qs<HTMLButtonElement>("#exit-preview-btn");

const topPlayerNameEl = qs<HTMLElement>("#top-player-name");
const topMaterialDiffEl = qs<HTMLElement>("#top-material-diff");
const topCapturedEl = qs<HTMLElement>("#top-captured");
const topClockEl = qs<HTMLElement>("#top-clock");

const evalBarWhiteEl = qs<HTMLElement>("#eval-bar-white");
const evalBarLabelEl = qs<HTMLElement>("#eval-bar-label");
const chessboardEl = qs<HTMLElement>("#chessboard");
const promoModalEl = qs<HTMLElement>("#promotion-modal");
const promoChoicesEl = qs<HTMLElement>("#promotion-choices");

const undoBtn = qs<HTMLButtonElement>("#undo-btn");
const redoBtn = qs<HTMLButtonElement>("#redo-btn");
const hintBtn = qs<HTMLButtonElement>("#hint-btn");
const flipBtn = qs<HTMLButtonElement>("#flip-btn");
const resetBtn = qs<HTMLButtonElement>("#reset-btn");

const bottomMaterialDiffEl = qs<HTMLElement>("#bottom-material-diff");
const bottomCapturedEl = qs<HTMLElement>("#bottom-captured");
const bottomClockEl = qs<HTMLElement>("#bottom-clock");

const turnPillEl = qs<HTMLElement>("#turn-pill");
const gameStatusEl = qs<HTMLElement>("#game-status");
const moveCountEl = qs<HTMLElement>("#move-count");
const pvScoreBadgeEl = qs<HTMLElement>("#pv-score-badge");
const pvLineEl = qs<HTMLElement>("#pv-line");

// Application State
let history: HistoryEntry[] = [{ position: createInitialPosition(), lastMove: null }];
let redoStack: HistoryEntry[] = [];
let humanColor: Color = "white";
let flipped = false;
let selectedSquare: Square | null = null;
let hintMove: Move | null = null;
let showHeatmap = false;
let soundEnabled = true;
let activePanel: RailPanelId = "game";
let panelCollapsed = false;
let currentTheme: StudioTheme = "hatch";
let previewState: PreviewState | null = null;

// Clock state (in seconds, 0 = unlimited)
let baseMinutes = 10;
let whiteTimeSec = 600;
let blackTimeSec = 600;
let isPaused = false;
let hasClockStarted = false;

let lastSearchOriginPosition: PositionState | null = null;
let lastSearchResult: SearchResult | null = null;
let lastRecorder: SearchTreeRecorder | null = null;
let treeViewState: TreeViewState = createInitialTreeViewState(null);

function getLiveEntry(): HistoryEntry {
  return history[history.length - 1]!;
}

function getDisplayedEntry(): { position: PositionState; lastMove: Move | null } {
  if (previewState) {
    return { position: previewState.position, lastMove: previewState.lastMove };
  }
  return getLiveEntry();
}

function isGameOver(position: PositionState): boolean {
  return (
    generateLegalMoves(position).length === 0 || position.halfmoveClock >= 100
  );
}

function clearFenError(): void {
  fenErrorEl.classList.add("hidden");
  fenErrorEl.textContent = "";
}

function showFenError(msg: string): void {
  fenErrorEl.textContent = msg;
  fenErrorEl.classList.remove("hidden");
}

function formatClock(seconds: number): string {
  if (baseMinutes === 0) return "∞";
  const clamped = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

function renderClocks(): void {
  const live = getLiveEntry().position;
  const topColor: Color = flipped ? "white" : "black";
  const bottomColor: Color = flipped ? "black" : "white";

  const topSec = topColor === "white" ? whiteTimeSec : blackTimeSec;
  const bottomSec = bottomColor === "white" ? whiteTimeSec : blackTimeSec;

  topClockEl.textContent = formatClock(topSec);
  bottomClockEl.textContent = formatClock(bottomSec);

  const gameActive = !isGameOver(live) && !isPaused;
  const topTurn = live.sideToMove === topColor && gameActive;
  const bottomTurn = live.sideToMove === bottomColor && gameActive;

  topClockEl.classList.toggle("active-green", topTurn);
  bottomClockEl.classList.toggle("active-green", bottomTurn);
  topClockEl.classList.toggle("low-time", baseMinutes > 0 && topSec <= 15);
  bottomClockEl.classList.toggle("low-time", baseMinutes > 0 && bottomSec <= 15);

  if (playVsEngineCheckbox.checked) {
    topPlayerNameEl.textContent =
      topColor === humanColor ? "You" : "KnightFall AI";
  } else {
    topPlayerNameEl.textContent = topColor === "white" ? "White" : "Black";
  }
}

function resetClocks(minutes: number): void {
  baseMinutes = minutes;
  whiteTimeSec = minutes * 60;
  blackTimeSec = minutes * 60;
  hasClockStarted = false;
  isPaused = false;
  pauseBtn.textContent = "Pause";
  pauseBtn.classList.remove("paused");
  renderClocks();
}

function computeCapturedAndLead(position: PositionState): {
  capturedWhite: PieceType[];
  capturedBlack: PieceType[];
  whiteLeadPoints: number;
} {
  const startCounts: Record<Exclude<PieceType, "king">, number> = {
    queen: 1,
    rook: 2,
    bishop: 2,
    knight: 2,
    pawn: 8,
  };
  const pointWeight: Record<Exclude<PieceType, "king">, number> = {
    queen: 9,
    rook: 5,
    bishop: 3,
    knight: 3,
    pawn: 1,
  };

  const currentWhite = { queen: 0, rook: 0, bishop: 0, knight: 0, pawn: 0 };
  const currentBlack = { queen: 0, rook: 0, bishop: 0, knight: 0, pawn: 0 };

  for (let sq = 0; sq < 128; sq++) {
    if (!isValidSquare(sq)) continue;
    const p = position.board[sq];
    if (!p || p.type === "king") continue;
    if (p.color === "white") currentWhite[p.type]++;
    else currentBlack[p.type]++;
  }

  const order: Array<Exclude<PieceType, "king">> = [
    "queen",
    "rook",
    "bishop",
    "knight",
    "pawn",
  ];
  const capturedWhite: PieceType[] = [];
  const capturedBlack: PieceType[] = [];
  let whitePts = 0;
  let blackPts = 0;

  for (const type of order) {
    whitePts += currentWhite[type] * pointWeight[type];
    blackPts += currentBlack[type] * pointWeight[type];

    const missingWhite = Math.max(0, startCounts[type] - currentWhite[type]);
    for (let i = 0; i < missingWhite; i++) capturedWhite.push(type);

    const missingBlack = Math.max(0, startCounts[type] - currentBlack[type]);
    for (let i = 0; i < missingBlack; i++) capturedBlack.push(type);
  }

  return {
    capturedWhite,
    capturedBlack,
    whiteLeadPoints: whitePts - blackPts,
  };
}

function renderCapturedBars(position: PositionState): void {
  const { capturedWhite, capturedBlack, whiteLeadPoints } =
    computeCapturedAndLead(position);

  const topColor: Color = flipped ? "white" : "black";
  const bottomColor: Color = flipped ? "black" : "white";

  // Top player captures opponent pieces (opposite of topColor)
  const topCapturedList = topColor === "white" ? capturedBlack : capturedWhite;
  const topCapturedColor: Color = topColor === "white" ? "black" : "white";
  const bottomCapturedList = bottomColor === "white" ? capturedBlack : capturedWhite;
  const bottomCapturedColor: Color = bottomColor === "white" ? "black" : "white";

  topCapturedEl.innerHTML = topCapturedList
    .map((type) => renderMiniPieceSvg(type, topCapturedColor))
    .join("");
  bottomCapturedEl.innerHTML = bottomCapturedList
    .map((type) => renderMiniPieceSvg(type, bottomCapturedColor))
    .join("");

  const topDiff = topColor === "white" ? whiteLeadPoints : -whiteLeadPoints;
  const bottomDiff = bottomColor === "white" ? whiteLeadPoints : -whiteLeadPoints;

  topMaterialDiffEl.textContent = topDiff > 0 ? `+${topDiff}` : "";
  bottomMaterialDiffEl.textContent = bottomDiff > 0 ? `+${bottomDiff}` : "";
}

function updateEvalBar(scoreWhitePerspective: number): void {
  const clamped = Math.max(-1000, Math.min(1000, scoreWhitePerspective));
  const whitePct = 50 + (clamped / 1000) * 45;
  evalBarWhiteEl.style.height = `${whitePct.toFixed(1)}%`;
  evalBarLabelEl.textContent = formatScore(scoreWhitePerspective);
}

function renderStatusAndControls(): void {
  const displayed = getDisplayedEntry().position;

  fenInput.value = toFEN(displayed);
  undoBtn.disabled = history.length <= 1;
  redoBtn.disabled = redoStack.length === 0;

  if (previewState) {
    previewBannerEl.classList.remove("hidden");
    previewLabelEl.textContent = previewState.label;
  } else {
    previewBannerEl.classList.add("hidden");
  }

  turnPillEl.textContent =
    displayed.sideToMove === "white" ? "White to move" : "Black to move";
  moveCountEl.textContent = `Move ${displayed.fullmoveNumber}`;

  if (isCheckmate(displayed)) {
    const winner = displayed.sideToMove === "white" ? "Black" : "White";
    gameStatusEl.textContent = `Checkmate — ${winner} wins`;
  } else if (isStalemate(displayed)) {
    gameStatusEl.textContent = "Stalemate — Draw";
  } else if (displayed.halfmoveClock >= 100) {
    gameStatusEl.textContent = "50-move rule — Draw";
  } else if (baseMinutes > 0 && whiteTimeSec <= 0) {
    gameStatusEl.textContent = "Time out — Black wins";
  } else if (baseMinutes > 0 && blackTimeSec <= 0) {
    gameStatusEl.textContent = "Time out — White wins";
  } else if (isInCheck(displayed, displayed.sideToMove)) {
    gameStatusEl.textContent = "Check!";
  } else if (isPaused) {
    gameStatusEl.textContent = "Paused";
  } else {
    gameStatusEl.textContent = "In progress";
  }

  renderClocks();
  renderCapturedBars(displayed);
}

function renderPvLine(): void {
  pvLineEl.innerHTML = "";

  if (!lastSearchResult || !lastSearchOriginPosition || lastSearchResult.pv.length === 0) {
    pvScoreBadgeEl.textContent = "—";
    const span = document.createElement("span");
    span.className = "muted small-text";
    span.textContent = "Run a search or click 💡 Hint to inspect the Principal Variation.";
    pvLineEl.appendChild(span);
    return;
  }

  pvScoreBadgeEl.textContent = formatScore(lastSearchResult.score);

  let pos = lastSearchOriginPosition;
  lastSearchResult.pv.forEach((move, idx) => {
    const san = moveToSan(pos, move);
    const nextPos = makeMove(pos, move);

    const chip = document.createElement("button");
    chip.type = "button";
    chip.className = "pv-chip";
    if (previewState?.activePvIndex === idx) {
      chip.classList.add("active");
    }
    chip.textContent = `${idx + 1}. ${san}`;
    chip.addEventListener("click", () => {
      selectedSquare = null;
      previewState = {
        label: `PV ply ${idx + 1}: ${san}`,
        position: nextPos,
        lastMove: move,
        activePvIndex: idx,
      };
      renderAll();
    });

    pvLineEl.appendChild(chip);
    pos = nextPos;
  });
}

function renderTree(): void {
  if (!lastSearchOriginPosition) {
    renderSearchTree({
      container: treeContainerEl,
      truncationEl: treeTruncationEl,
      rootPosition: getLiveEntry().position,
      recorder: null,
      pv: [],
      filters: {
        showQuiescence: filterQuiescenceCheckbox.checked,
        cutoffsOnly: filterCutoffsCheckbox.checked,
      },
      state: treeViewState,
      onSelectNode: () => {},
      onToggleExpand: () => {},
    });
    return;
  }

  renderSearchTree({
    container: treeContainerEl,
    truncationEl: treeTruncationEl,
    rootPosition: lastSearchOriginPosition,
    recorder: lastRecorder,
    pv: lastSearchResult?.pv ?? [],
    filters: {
      showQuiescence: filterQuiescenceCheckbox.checked,
      cutoffsOnly: filterCutoffsCheckbox.checked,
    },
    state: treeViewState,
    onSelectNode: (node, posAtNode, pathLabel) => {
      selectedSquare = null;
      previewState = {
        label: pathLabel,
        position: posAtNode,
        lastMove: node.move,
        activePvIndex: null,
      };
      renderAll();
    },
    onToggleExpand: () => {
      renderTree();
    },
  });
}

function renderAll(): void {
  const displayed = getDisplayedEntry();
  const evalBreakdown = evaluatePosition(displayed.position);

  updateEvalBar(evalBreakdown.scoreWhitePerspective);
  renderStatusAndControls();

  const legalMovesForSelected =
    !previewState && selectedSquare !== null
      ? generateLegalMoves(displayed.position).filter((m) => m.from === selectedSquare)
      : [];

  renderBoard(chessboardEl, {
    position: displayed.position,
    flipped,
    selectedSquare: previewState ? null : selectedSquare,
    legalMovesForSelected,
    lastMove: displayed.lastMove,
    hintMove: previewState ? null : hintMove,
    showHeatmap,
    gamePhase: evalBreakdown.gamePhase,
    interactive: previewState === null && !isPaused,
    onSquareClick: handleSquareClick,
  });

  renderEvaluationPanel(evalContainerEl, displayed.position, showHeatmap, (enabled) => {
    setHeatmap(enabled);
  });

  renderPvLine();
  renderTree();
}

function applyLiveMove(move: Move): void {
  const live = getLiveEntry().position;
  const next = makeMove(live, move);
  history.push({ position: next, lastMove: move });
  redoStack = [];
  selectedSquare = null;
  hintMove = null;
  previewState = null;
  hasClockStarted = true;
  clearFenError();
  if (soundEnabled) {
    playMoveSound(move, next);
  }
  renderAll();
}

function handleSquareClick(square: Square): void {
  if (previewState || isPaused) return;
  const live = getLiveEntry().position;
  const legalMoves = generateLegalMoves(live);

  if (selectedSquare !== null) {
    const matchingMoves = legalMoves.filter(
      (m) => m.from === selectedSquare && m.to === square,
    );

    if (matchingMoves.length > 0) {
      const hasPromotion = matchingMoves.some(
        (m) => m.flag === "promotion" || m.flag === "promotion-capture",
      );
      if (hasPromotion) {
        showPromotionPicker(
          promoModalEl,
          promoChoicesEl,
          live.sideToMove,
          matchingMoves,
          (chosen) => {
            applyLiveMove(chosen);
            maybeTriggerEngineReply();
          },
        );
      } else {
        applyLiveMove(matchingMoves[0]!);
        maybeTriggerEngineReply();
      }
      return;
    }
  }

  const piece = live.board[square];
  if (piece && piece.color === live.sideToMove) {
    selectedSquare = selectedSquare === square ? null : square;
  } else {
    selectedSquare = null;
  }

  renderAll();
}

function getSelectedSearchOptions(recorder?: SearchTreeRecorder): SearchOptions {
  const algorithm = searchAlgoSelect.value as SearchAlgorithm;
  const depth = Number(searchDepthSelect.value);
  const options: SearchOptions = {
    depth,
    algorithm,
    useMoveOrdering: optOrderingCheckbox.checked,
    useQuiescence: optQuiescenceCheckbox.checked,
    useTranspositionTable: algorithm === "iterative-deepening",
  };
  if (recorder) {
    options.observer = recorder;
  }
  return options;
}

function runCurrentSearch(): void {
  const live = getLiveEntry().position;
  const recorder = new SearchTreeRecorder({ maxNodes: 4000 });
  const options = getSelectedSearchOptions(recorder);

  const start = performance.now();
  const result = search(live, options);
  const elapsedMs = performance.now() - start;

  lastSearchOriginPosition = live;
  lastSearchResult = result;
  lastRecorder = recorder;
  treeViewState = createInitialTreeViewState(recorder.root);

  kpiBestMoveEl.textContent = result.bestMove ? moveToSan(live, result.bestMove) : "—";
  kpiScoreEl.textContent = formatScore(result.score);
  kpiNodesEl.textContent =
    result.stats.qNodes > 0
      ? `${result.stats.nodes.toLocaleString()} (+${result.stats.qNodes.toLocaleString()})`
      : result.stats.nodes.toLocaleString();
  kpiCutoffsEl.textContent = `${result.stats.cutoffs.toLocaleString()} / ${result.stats.ttHits.toLocaleString()}`;
  kpiTimeEl.textContent = `${elapsedMs.toFixed(1)} ms`;

  renderPvLine();
  renderTree();
}

function playEngineReply(): void {
  if (isPaused) return;
  const live = getLiveEntry().position;
  if (isGameOver(live)) return;

  runCurrentSearch();
  if (lastSearchResult?.bestMove) {
    applyLiveMove(lastSearchResult.bestMove);
  }
}

function maybeTriggerEngineReply(): void {
  if (!playVsEngineCheckbox.checked || isPaused) return;
  const live = getLiveEntry().position;
  if (live.sideToMove === humanColor || isGameOver(live)) return;

  window.setTimeout(() => {
    playEngineReply();
  }, 60);
}

function loadPosition(position: PositionState): void {
  history = [{ position, lastMove: null }];
  redoStack = [];
  selectedSquare = null;
  hintMove = null;
  previewState = null;
  lastSearchOriginPosition = null;
  lastSearchResult = null;
  lastRecorder = null;
  treeViewState = createInitialTreeViewState(null);
  resetClocks(baseMinutes);
  clearFenError();
  renderAll();
  runCurrentSearch();
}

function setActivePanel(panel: RailPanelId): void {
  activePanel = panel;
  panelCollapsed = false;
  leftPanelEl.classList.remove("collapsed");
  leftPanelEl.classList.toggle("wide", panel !== "game");
  collapseChevron.textContent = "‹";

  for (const el of railPanelEls) {
    el.classList.toggle("active", el.id === `panel-${panel}`);
  }
  for (const btn of railPanelBtns) {
    btn.classList.toggle("active", btn.dataset.panel === panel);
  }
}

function setTheme(theme: StudioTheme): void {
  currentTheme = theme;
  document.documentElement.dataset.theme = theme;
  for (const btn of swatchBtns) {
    btn.classList.toggle("active", btn.dataset.theme === theme);
  }
}

function setHeatmap(enabled: boolean): void {
  showHeatmap = enabled;
  railXrayBtn.classList.toggle("active", enabled);
  railXrayBtn.setAttribute("aria-pressed", String(enabled));
  renderAll();
}

function syncDepthControls(depth: number): void {
  searchDepthSelect.value = String(depth);
  for (const pill of depthPills) {
    pill.classList.toggle("active", Number(pill.dataset.depth) === depth);
  }
  updateSearchControlsVisibility();
}

function updateSearchControlsVisibility(): void {
  const algo = searchAlgoSelect.value;
  const depth = Number(searchDepthSelect.value);
  const isMinimax = algo === "minimax";
  optOrderingCheckbox.disabled = isMinimax;
  optQuiescenceCheckbox.disabled = isMinimax;
  minimaxWarningEl.classList.toggle("hidden", !(isMinimax && depth >= 4));
}

// Initialize Preset Dropdown
for (const preset of PRESET_POSITIONS) {
  const opt = document.createElement("option");
  opt.value = preset.id;
  opt.textContent = preset.name;
  opt.title = preset.description;
  presetSelect.appendChild(opt);
}

// Rail Navigation
for (const btn of railPanelBtns) {
  btn.addEventListener("click", () => {
    const panel = btn.dataset.panel as RailPanelId | undefined;
    if (panel) setActivePanel(panel);
  });
}

panelCollapseBtn.addEventListener("click", () => {
  panelCollapsed = !panelCollapsed;
  leftPanelEl.classList.toggle("collapsed", panelCollapsed);
  collapseChevron.textContent = panelCollapsed ? "›" : "‹";
});

railXrayBtn.addEventListener("click", () => {
  setHeatmap(!showHeatmap);
});

railThemeBtn.addEventListener("click", () => {
  const idx = THEMES.indexOf(currentTheme);
  const next = THEMES[(idx + 1) % THEMES.length]!;
  setTheme(next);
});

soundBtn.addEventListener("click", () => {
  soundEnabled = !soundEnabled;
  soundBtn.setAttribute("aria-pressed", String(soundEnabled));
  soundBtn.classList.toggle("active", soundEnabled);
  soundIconOn.classList.toggle("hidden", !soundEnabled);
  soundIconOff.classList.toggle("hidden", soundEnabled);
});

// Game Panel Controls
for (const pill of depthPills) {
  pill.addEventListener("click", () => {
    const depth = Number(pill.dataset.depth ?? "2");
    syncDepthControls(depth);
  });
}

for (const pill of clockPills) {
  pill.addEventListener("click", () => {
    const mins = Number(pill.dataset.minutes ?? "10");
    for (const p of clockPills) {
      p.classList.toggle("active", p === pill);
    }
    resetClocks(mins);
  });
}

for (const pill of sidePills) {
  pill.addEventListener("click", () => {
    const side = pill.dataset.side as Color | undefined;
    if (!side) return;
    humanColor = side;
    flipped = side === "black";
    for (const p of sidePills) {
      p.classList.toggle("active", p === pill);
    }
    renderAll();
    maybeTriggerEngineReply();
  });
}

for (const swatch of swatchBtns) {
  swatch.addEventListener("click", () => {
    const theme = swatch.dataset.theme as StudioTheme | undefined;
    if (theme) setTheme(theme);
  });
}

presetSelect.addEventListener("change", () => {
  const preset = PRESET_POSITIONS.find((p) => p.id === presetSelect.value);
  if (!preset) return;
  loadPosition(parseFEN(preset.fen));
});

pauseBtn.addEventListener("click", () => {
  isPaused = !isPaused;
  pauseBtn.textContent = isPaused ? "Resume" : "Pause";
  pauseBtn.classList.toggle("paused", isPaused);
  renderAll();
});

// FEN Loader
loadFenBtn.addEventListener("click", () => {
  try {
    const parsed = parseFEN(fenInput.value);
    loadPosition(parsed);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Invalid FEN string.";
    showFenError(message);
  }
});

fenInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") {
    loadFenBtn.click();
  }
});

// Board Controls (< > 💡 ↻ ✕)
undoBtn.addEventListener("click", () => {
  if (history.length <= 1) return;
  const popped = history.pop();
  if (popped) {
    redoStack.push(popped);
  }
  selectedSquare = null;
  hintMove = null;
  previewState = null;
  clearFenError();
  renderAll();
});

redoBtn.addEventListener("click", () => {
  const restored = redoStack.pop();
  if (!restored) return;
  history.push(restored);
  selectedSquare = null;
  hintMove = null;
  previewState = null;
  renderAll();
});

hintBtn.addEventListener("click", () => {
  previewState = null;
  runCurrentSearch();
  hintMove = lastSearchResult?.bestMove ?? null;
  renderAll();
});

flipBtn.addEventListener("click", () => {
  flipped = !flipped;
  renderAll();
});

resetBtn.addEventListener("click", () => {
  presetSelect.value = "start";
  loadPosition(createInitialPosition());
});

exitPreviewBtn.addEventListener("click", () => {
  previewState = null;
  renderAll();
});

// Search & Tree Controls
searchAlgoSelect.addEventListener("change", updateSearchControlsVisibility);
searchDepthSelect.addEventListener("change", () => {
  syncDepthControls(Number(searchDepthSelect.value));
});

runSearchBtn.addEventListener("click", () => {
  previewState = null;
  runCurrentSearch();
  renderAll();
});

filterQuiescenceCheckbox.addEventListener("change", renderTree);
filterCutoffsCheckbox.addEventListener("change", renderTree);

expandD2Btn.addEventListener("click", () => {
  if (!lastRecorder?.root) return;
  expandToDepth(lastRecorder.root, 2, treeViewState.expandedIds);
  renderTree();
});

collapseAllBtn.addEventListener("click", () => {
  treeViewState.expandedIds.clear();
  if (lastRecorder?.root) {
    treeViewState.expandedIds.add(lastRecorder.root.id);
  }
  renderTree();
});

runCompareBtn.addEventListener("click", () => {
  const live = getLiveEntry().position;
  const depth = Number(compareDepthSelect.value);
  const entries = compareSearchAlgorithms(live, depth);
  renderComparisonResults(compareContainerEl, live, entries);
});

// Clock Ticker (starts ticking after the first move is played)
window.setInterval(() => {
  if (baseMinutes === 0 || !hasClockStarted || isPaused) return;
  const live = getLiveEntry().position;
  if (isGameOver(live)) return;

  if (live.sideToMove === "white") {
    whiteTimeSec = Math.max(0, whiteTimeSec - 1);
  } else {
    blackTimeSec = Math.max(0, blackTimeSec - 1);
  }
  renderClocks();
}, 1000);

// Initial render
void activePanel;
setActivePanel("game");
updateSearchControlsVisibility();
renderAll();
runCurrentSearch();
