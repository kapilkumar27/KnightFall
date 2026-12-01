<div align="center">

# ♞ KnightFall

**A zero-dependency TypeScript chess engine and interactive search visualization studio, built from scratch.**

[![TypeScript](https://img.shields.io/badge/TypeScript-Strict-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vitest](https://img.shields.io/badge/Tests-74%20Passing-6E9F18?logo=vitest&logoColor=white)](https://vitest.dev/)
[![Vite](https://img.shields.io/badge/Studio%20UI-Vite%20%2B%20TS-646CFF?logo=vite&logoColor=white)](https://vite.dev/)
[![Dependencies](https://img.shields.io/badge/Runtime%20Deps-0-10B981)](#)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

*Built to make chess engine thinking transparent — from `0x88` legal move generation and tapered piece-square evaluation to alpha-beta pruning, quiescence search, and live search tree exploration.*

</div>

---

## 🎯 Why KnightFall?

Most chess engines are opaque black boxes. **KnightFall** pairs a clean, Perft-verified TypeScript chess engine with an interactive **Search Studio** that lets you play, inspect, and benchmark every decision the engine makes:

- **Strongly typed rules**: Every move is a discriminated `Move` union (`normal`, `capture`, `double-pawn-push`, `en-passant`, `king-side-castle`, `queen-side-castle`, `promotion`, `promotion-capture`).
- **Explainable evaluation**: `evaluatePosition()` returns a structured centipawn breakdown (material, Piece-Square Tables, and middlegame/endgame phase interpolation) rather than an opaque number.
- **Instrumented search**: Attach `SearchTreeRecorder` (`SearchObserver`) to any search to capture `[α, β]` bounds, leaf evaluations, `β-CUTOFF` prunings, quiescence extensions, and Principal Variations.

---

## 🖥️ Interactive Chess & Search Studio (`web/`)

Launch with `npm run dev` to open the 3-panel dark studio:

| Studio Area | Capabilities |
| :--- | :--- |
| **Game Setup (`Game`)** | Strength presets (`Easy` D1 – `Deep` D4), chess clocks (`1 min.`, `5 min.`, `10 min.`, `∞`), Play as White/Black, 3 live board themes (**Monochrome Hatch**, **Emerald**, **Crimson**), tactical preset positions, `Pause/Resume`, and Auto-reply AI |
| **Chessboard Stage** | Custom inline SVG pieces, diagonal-hatched monochrome board, vertical evaluation bar, captured pieces & material lead (`+N`), live active-turn clock badges, promotion picker, clickable PV stepper, and `< > 💡 ↻ ✕` controls (Undo, Redo, AI Hint, Flip, Reset) |
| **Search Tree Explorer (`Tree`)** | Lazy-expanded search tree showing SAN moves, returned scores, `[α, β]` windows, and `PV` / `β-CUTOFF` / `Q` / `LEAF` badges — click any node to preview that exact position on the board |
| **Evaluation & X-ray (`Info` / `X-ray`)** | FEN loader/validator, real-time material & PST breakdown, game phase bar, piece count table, and an **X-ray PST Heatmap** overlay directly on board squares |
| **Algorithm Benchmark (`Stat.`)** | Side-by-side comparison of **Minimax**, **Alpha-Beta (Unordered)**, **Alpha-Beta + MVV-LVA**, and **Iterative Deepening + TT + Quiescence** with pruning savings bars |
| **Audio (`Vol.`)** | Zero-dependency **Web Audio API** synthesized board sounds (move, capture, castling double-tap, promotion chime, check alert, game-end cadence) with mute toggle |

---

## 🏗️ Architecture

```mermaid
flowchart LR
    E["♟️ src/engine\n0x88 Board · FEN · SAN/UCI · Legal Moves · Perft"] --> EV["⚖️ src/evaluation\nMaterial · Tapered PSTs · Breakdown"]
    E --> S["🧠 src/search\nMinimax · Alpha-Beta · Quiescence · Zobrist TT"]
    EV --> S
    S --> O["🌳 SearchObserver\nSearchTreeRecorder (Nodes · Bounds · Pruned Branches)"]
    O --> UI["🖥️ web/\nInteractive Search Visualization Studio (Vite + TS)"]
```

---

## ♟️ Under the Hood: `0x88` Board Representation

KnightFall uses a classic **128-element `0x88` board** (`rank * 16 + file`), where the left half (`0x00–0x77` with `(sq & 0x88) === 0`) stores the playable 8×8 board and the right half serves as an automatic off-board guard:

```text
Rank 8 | 70 71 72 73 74 75 76 77 | 78 79 7a 7b 7c 7d 7e 7f  (Off-board)
Rank 7 | 60 61 62 63 64 65 66 67 | 68 ...
  ...  | ...                     | ...
Rank 2 | 10 11 12 13 14 15 16 17 | 18 ...
Rank 1 | 00 01 02 03 04 05 06 07 | 08 09 0a 0b 0c 0d 0e 0f  (Off-board)
         a  b  c  d  e  f  g  h
```

A single bitwise check `(index & 0x88) !== 0` detects rank/file overflow in **O(1)** without boundary lookup tables.

---

## 📦 Project Structure

| Module | Path | Highlights |
| :--- | :--- | :--- |
| **Core Engine** | `src/engine/` | `0x88` square utils, immutable `makeMove`, FEN parser/serializer (`parseFEN`, `toFEN`), SAN/UCI notation (`moveToSan`, `moveToUci`), attack/check detection, legal move generation, `perft` & `divide` |
| **Evaluation** | `src/evaluation/` | Centipawn material weights, mirrored Piece-Square Tables (PSTs), tapered middlegame/endgame king evaluation (`gamePhase`), structured `EvaluationBreakdown` |
| **Search** | `src/search/` | `minimaxSearch`, `alphaBetaSearch`, `iterativeDeepeningSearch`, Quiescence search, MVV-LVA move ordering, 64-bit Zobrist hashing + Transposition Table, `SearchTreeRecorder`, `compareSearchAlgorithms` |
| **Studio UI** | `web/` | 3-panel dark chess studio, custom SVG piece set, `boardView`, `treeView`, `evalView`, `compareView`, `sound` synthesizer, and `presets` |
| **Test Suite** | `tests/` | **13 Vitest suites (74 tests)** covering coordinates, board state, validation, FEN, SAN/UCI notation, pawn/piece moves, attacks, `makeMove`, Perft, evaluation, and search |

---

## 💻 Quick Engine API Example

```ts
import { parseFEN, moveToSan } from "./src/engine/index.js";
import { evaluatePosition } from "./src/evaluation/index.js";
import { search, SearchTreeRecorder } from "./src/search/index.js";

const position = parseFEN(
  "r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 3"
);

// 1. Inspect static evaluation breakdown
const evalBreakdown = evaluatePosition(position);
console.log("Material net:", evalBreakdown.material.net);
console.log("Positional net:", evalBreakdown.positional.net);

// 2. Run Alpha-Beta search and record the search tree
const recorder = new SearchTreeRecorder({ maxNodes: 4000 });
const result = search(position, {
  depth: 3,
  algorithm: "alpha-beta",
  useQuiescence: true,
  observer: recorder,
});

console.log(
  "Best move:", result.bestMove ? moveToSan(position, result.bestMove) : null,
  "| Score:", result.score,
  "| Nodes:", result.stats.nodes,
  "| Cutoffs:", result.stats.cutoffs,
);
```

---

## ✅ Verified Perft Benchmarks

Move generation is validated against standard Perft suites ([tests/perft.test.ts](tests/perft.test.ts)):

| Position | Depth 1 | Depth 2 | Depth 3 |
| :--- | ---: | ---: | ---: |
| **Starting Position** | 20 | 400 | 8,902 |
| **Kiwipete** (castling, promotions, en passant) | 48 | 2,039 | 97,862 |
| **Position 3** (en passant horizontal pin) | 14 | 191 | 2,812 |

---

## 🚧 Roadmap & Progress

- [x] **Phase 1 — Core Engine (`src/engine/`)**
  - [x] `0x88` board representation & square utilities
  - [x] Initial position setup, validation, and FEN parsing/serialization
  - [x] Typed `Move` union, SAN/UCI notation, and complete legal move generation
  - [x] Attack & check detection, immutable `makeMove`, and Perft verification
- [x] **Phase 2 — Position Evaluation (`src/evaluation/`)**
  - [x] Centipawn material evaluation & tapered middlegame/endgame PSTs
  - [x] Structured `EvaluationBreakdown`
- [x] **Phase 3 — Search & Instrumentation (`src/search/`)**
  - [x] Minimax baseline, Alpha-Beta pruning, and MVV-LVA move ordering
  - [x] Quiescence search, Iterative Deepening, 64-bit Zobrist hashing, and Transposition Table
  - [x] Bounded `SearchTreeRecorder` & `compareSearchAlgorithms` benchmark
- [x] **Phase 4 — Interactive Search Visualization Studio (`web/`)**
  - [x] Dark 3-panel chess studio with custom SVG pieces, 3 themes, live clocks, hints, and move sounds
  - [x] Expandable Search Tree Explorer (`α/β` bounds, cutoffs, PV stepper, node preview)
  - [x] Evaluation breakdown, X-ray PST heatmap overlay, and algorithm comparison charts

---

## 🚀 Getting Started

```bash
git clone https://github.com/kapilkumar27/KnightFall.git
cd KnightFall
npm install
```

Launch the interactive search visualizer in your browser:

```bash
npm run dev
```

Run the test suite (**13 files, 74 tests**):

```bash
npm test
```

Run strict TypeScript checks (engine + studio UI) and production web build:

```bash
npm run typecheck
npm run typecheck:web
npm run build:web
```

---

## 📜 License

MIT License. See [LICENSE](LICENSE) for details.

---

<div align="center">
  <em>Built with curiosity, one move at a time. ♞</em>
</div>
