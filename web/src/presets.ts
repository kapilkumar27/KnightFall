export interface PresetPosition {
  id: string;
  name: string;
  description: string;
  fen: string;
}

export const PRESET_POSITIONS: PresetPosition[] = [
  {
    id: "start",
    name: "Starting Position",
    description: "Standard chess starting position.",
    fen: "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1",
  },
  {
    id: "italian",
    name: "Italian Tactical Opening",
    description: "Balanced opening position ideal for comparing Alpha-Beta pruning.",
    fen: "r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 3",
  },
  {
    id: "mate-in-1",
    name: "Scholar's Mate in 1",
    description: "White has Qxf7# checkmate on the move.",
    fen: "r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4",
  },
  {
    id: "mate-in-2",
    name: "Forced Mate in 2",
    description: "1. Re8+ Nxe8 2. Qxe8# — test at Depth 4.",
    fen: "6k1/2n2ppp/8/8/8/8/4R3/4Q1K1 w - - 0 1",
  },
  {
    id: "quiescence",
    name: "Poisoned Pawn (Quiescence Demo)",
    description: "Toggle Quiescence Search to see why Qxd5 loses the Queen to Nxd5.",
    fen: "4k3/8/1n6/3p4/8/8/8/3QK3 w - - 0 1",
  },
  {
    id: "kiwipete",
    name: "Kiwipete (Perft Benchmark)",
    description: "Rich tactical middlegame with castling, promotions, and en passant.",
    fen: "r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1",
  },
];
