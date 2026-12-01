import type { PositionState } from "../../src/engine/types.js";
import type { Move } from "../../src/engine/move.js";
import { isInCheck } from "../../src/engine/attacks.js";
import { isCheckmate, isStalemate } from "../../src/engine/legalMoves.js";

export type SoundKind =
  | "move"
  | "capture"
  | "castle"
  | "promote"
  | "check"
  | "game-end";

let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined" || typeof window.AudioContext === "undefined") {
    return null;
  }
  if (!audioCtx) {
    audioCtx = new window.AudioContext();
  }
  if (audioCtx.state === "suspended") {
    void audioCtx.resume();
  }
  return audioCtx;
}

function playTap(
  ctx: AudioContext,
  startTime: number,
  startFreq: number,
  endFreq: number,
  durationSec: number,
  gainPeak: number,
  noiseGain: number,
): void {
  // Pitch-swept wooden thud
  const osc = ctx.createOscillator();
  const oscGain = ctx.createGain();
  osc.type = "triangle";
  osc.frequency.setValueAtTime(startFreq, startTime);
  osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), startTime + durationSec);

  oscGain.gain.setValueAtTime(0.0001, startTime);
  oscGain.gain.linearRampToValueAtTime(gainPeak, startTime + 0.004);
  oscGain.gain.exponentialRampToValueAtTime(0.0001, startTime + durationSec);

  osc.connect(oscGain);
  oscGain.connect(ctx.destination);
  osc.start(startTime);
  osc.stop(startTime + durationSec + 0.01);

  // Short filtered white-noise transient for crisp board click
  const sampleCount = Math.max(1, Math.floor(ctx.sampleRate * 0.025));
  const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
  const channel = buffer.getChannelData(0);
  for (let i = 0; i < sampleCount; i++) {
    channel[i] = (Math.random() * 2 - 1) * (1 - i / sampleCount);
  }

  const noise = ctx.createBufferSource();
  noise.buffer = buffer;

  const filter = ctx.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.setValueAtTime(1400, startTime);
  filter.Q.setValueAtTime(1.2, startTime);

  const nGain = ctx.createGain();
  nGain.gain.setValueAtTime(noiseGain, startTime);
  nGain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.025);

  noise.connect(filter);
  filter.connect(nGain);
  nGain.connect(ctx.destination);
  noise.start(startTime);
  noise.stop(startTime + 0.03);
}

function playTone(
  ctx: AudioContext,
  startTime: number,
  startFreq: number,
  endFreq: number,
  durationSec: number,
  gainPeak: number,
): void {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = "sine";
  osc.frequency.setValueAtTime(startFreq, startTime);
  osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), startTime + durationSec);

  gain.gain.setValueAtTime(0.0001, startTime);
  gain.gain.linearRampToValueAtTime(gainPeak, startTime + 0.008);
  gain.gain.exponentialRampToValueAtTime(0.0001, startTime + durationSec);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(startTime);
  osc.stop(startTime + durationSec + 0.01);
}

/**
 * Synthesizes a short chess board sound using the Web Audio API.
 */
export function playSound(kind: SoundKind): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;

  switch (kind) {
    case "move":
      playTap(ctx, now, 220, 95, 0.055, 0.24, 0.14);
      break;
    case "capture":
      playTap(ctx, now, 260, 75, 0.085, 0.34, 0.28);
      break;
    case "castle":
      playTap(ctx, now, 210, 90, 0.055, 0.22, 0.14);
      playTap(ctx, now + 0.075, 235, 95, 0.055, 0.22, 0.14);
      break;
    case "promote":
      playTap(ctx, now, 220, 95, 0.055, 0.22, 0.14);
      playTone(ctx, now + 0.03, 523.25, 783.99, 0.16, 0.16);
      break;
    case "check":
      playTone(ctx, now + 0.02, 680, 620, 0.13, 0.16);
      break;
    case "game-end":
      playTone(ctx, now, 440, 440, 0.16, 0.16);
      playTone(ctx, now + 0.12, 329.63, 329.63, 0.26, 0.18);
      break;
  }
}

/**
 * Picks and plays the appropriate sound(s) for a move resulting in `nextPosition`.
 */
export function playMoveSound(move: Move, nextPosition: PositionState): void {
  if (isCheckmate(nextPosition) || isStalemate(nextPosition)) {
    playSound("game-end");
    return;
  }

  const baseKind: SoundKind =
    move.flag === "king-side-castle" || move.flag === "queen-side-castle"
      ? "castle"
      : move.flag === "promotion" || move.flag === "promotion-capture"
        ? "promote"
        : move.flag === "capture" || move.flag === "en-passant"
          ? "capture"
          : "move";

  playSound(baseKind);

  if (isInCheck(nextPosition, nextPosition.sideToMove)) {
    playSound("check");
  }
}
