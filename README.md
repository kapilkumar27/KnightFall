# ♞ Knightfall

**An experimental chess engine and interactive search visualization platform, built from scratch in TypeScript.**

Knightfall aims to combine chess engine development with an educational environment that makes engine decision-making easier to understand.

## 🎯 Vision

Build a chess engine from scratch and eventually visualize how it thinks — from move generation and position evaluation to search algorithms and alpha-beta pruning.

## 🛠️ Tech Stack

- TypeScript
- Node.js
- Vitest

## 🚧 Current Progress

- [x] 0x88 board representation & square utilities
- [x] Initial position setup & position validation
- [x] FEN parsing and serialization
- [x] Typed move representation
- [x] Complete legal move generation (pawns + en passant, knights, sliders, king + castling)
- [x] Attack & check detection, checkmate & stalemate
- [x] Immutable `makeMove` & Perft verification
- [x] Position evaluation
- [x] Search algorithms (Minimax, Alpha-Beta, Quiescence, Search Observer)
- [ ] Interactive search visualization

## 🚀 Getting Started

```bash
git clone https://github.com/kapilkumar27/KnightFall.git
cd KnightFall
npm install
```

Run tests:

```bash
npm test
```

Run type checking:

```bash
npm run typecheck
```

## 📜 License

MIT License.

---

*Built with curiosity, one move at a time. ♞*