<div align="center">

# ♞ KnightFall

**An experimental chess engine and interactive search visualization platform, built from scratch in TypeScript.**

[![TypeScript](https://img.shields.io/badge/TypeScript-Strict-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vitest](https://img.shields.io/badge/Tests-68%20Passing-6E9F18?logo=vitest&logoColor=white)](https://vitest.dev/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

*Combining chess engine engineering with an educational lens — making move generation, evaluation, and alpha-beta pruning visible.*

</div>

---

## 🎯 Vision

Most chess engines are black boxes. **KnightFall** is designed from the ground up to be both a clean, test-verified chess engine and an interactive platform that shows **how the engine thinks**:

- Every move is strongly typed (`Move` discriminated union).
- Every evaluation returns a **human-readable breakdown** (material, positional PSTs, and game phase).
- Every search can attach a `SearchObserver` (`SearchTreeRecorder`) to capture the **exact search tree**, alpha-beta windows, and pruned branches.

---

## 🏗️ Architecture

```mermaid
flowchart LR
    E["♟️ src/engine\n0x88 Board · FEN · Legal Moves · Perft"] --> EV["⚖️ src/evaluation\nMaterial · Tapered PSTs · Breakdown"]
    E --> S["🧠 src/search\nMinimax · Alpha-Beta · Quiescence · Zobrist TT"]
    EV --> S
    S --> O["🌳 SearchObserver\nSearchTreeRecorder (Nodes · Bounds · Pruned Branches)"]
    O -.-> UI["🖥️ Phase 4 (Upcoming)\nInteractive Search Visualization UI"]
```

---

## ♟️ Under the Hood: `0x88` Board Representation

KnightFall uses a classic **128-element `0x88` board** (`rank * 16 + file`), where the left half (`0x00–0x77` with `(sq & 0x88) === 0`) holds the playable 8×8 board and the right half acts as an automatic off-board guard:

```text
Rank 8 | 70 71 72 73 74 75 76 77 | 78 79 7a 7b 7c 7d 7e 7f  (Off-board)
Rank 7 | 60 61 62 63 64 65 66 67 | 68 ...
  ...  | ...                     | ...
Rank 2 | 10 11 12 13 14 15 16 17 | 18 ...
Rank 1 | 00 01 02 03 04 05 06 07 | 08 09 0a 0b 0c 0d 0e 0f  (Off-board)
         a  b  c  d  e  f  g  h
```

A single bitwise check `(index & 0x88) !== 0` detects rank/file wrap-around in **O(1)** without boundary tables.

---

## 📦 Modules

| Module | Path | Highlights |
| :--- | :--- | :--- |
| **Core Engine** | `src/engine/` | `0x88` square utils, immutable `makeMove`, FEN parser/serializer (`parseFEN`, `toFEN`), attack/check detection, legal move generation, `perft` & `divide` |
| **Evaluation** | `src/evaluation/` | Centipawn material weights, mirrored Piece-Square Tables (PSTs), tapered middlegame/endgame king evaluation (`gamePhase`), structured `EvaluationBreakdown` |
| **Search** | `src/search/` | `minimaxSearch`, `alphaBetaSearch`, `iterativeDeepeningSearch`, Quiescence search, MVV-LVA move ordering, 64-bit Zobrist hashing + Transposition Table, `SearchTreeRecorder` |

---

## 💻 Quick Example

```ts
import { parseFEN, indexToSquare } from "./src/engine/index.js";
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
const recorder = new SearchTreeRecorder();
const result = search(position, {
  depth: 3,
  algorithm: "alpha-beta",
  useQuiescence: true,
  observer: recorder,
});

console.log(
  "Best move:",
  result.bestMove ? `${indexToSquare(result.bestMove.from)}${indexToSquare(result.bestMove.to)}` : null,
  "| Score:", result.score,
  "| Nodes:", result.stats.nodes,
  "| Cutoffs:", result.stats.cutoffs,
);
```

---

## ✅ Verified Perft Benchmarks

Move generation is validated against standard Perft suites (`tests/perft.test.ts`):

| Position | Depth 1 | Depth 2 | Depth 3 |
| :--- | ---: | ---: | ---: |
| **Starting Position** | 20 | 400 | 8,902 |
| **Kiwipete** (castling, promotions, en passant) | 48 | 2,039 | 97,862 |
| **Position 3** (en passant horizontal pin) | 14 | 191 | 2,812 |

---

## 🚧 Roadmap & Progress

- [x] **Phase 1 — Core Engine (`src/engine/`)**
  - [x] `0x88` board representation & square utilities
  - [x] Initial position setup & position validation
  - [x] FEN parsing & serialization (`parseFEN`, `toFEN`)
  - [x] Typed move representation (`Move` union)
  - [x] Complete legal move generation (pawns + en passant, knights, sliders, king + castling)
  - [x] Attack & check detection, checkmate & stalemate
  - [x] Immutable `makeMove` & Perft verification
- [x] **Phase 2 — Position Evaluation (`src/evaluation/`)**
  - [x] Centipawn material evaluation
  - [x] Tapered Piece-Square Tables (middlegame / endgame)
  - [x] Structured `EvaluationBreakdown`
- [x] **Phase 3 — Search & Instrumentation (`src/search/`)**
  - [x] Minimax (Negamax) baseline
  - [x] Alpha-Beta pruning & MVV-LVA move ordering
  - [x] Quiescence search & Iterative Deepening
  - [x] 64-bit Zobrist hashing & Transposition Table
  - [x] `SearchObserver` & `SearchTreeRecorder`
- [ ] **Phase 4 — Interactive Search Visualization**
  - [ ] Interactive chessboard & FEN loader
  - [ ] Expandable Search Tree Explorer (evaluated vs. pruned branches, α/β windows)
  - [ ] Evaluation breakdown inspector & algorithm comparison mode

---

## 🚀 Getting Started

```bash
git clone https://github.com/kapilkumar27/KnightFall.git
cd KnightFall
npm install
```

Run the test suite (**12 files, 68 tests**):

```bash
npm test
```

Run strict TypeScript type checking:

```bash
npm run typecheck
```

---

## 📜 License

MIT License. See [LICENSE](LICENSE) for details.

---

<div align="center">
  <em>Built with curiosity, one move at a time. ♞</em>
</div>
