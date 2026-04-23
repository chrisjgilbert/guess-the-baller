import { PLAYERS, playerById } from "./players";
import type { Player } from "./types";

const EPOCH = Date.UTC(2026, 3, 1); // 2026-04-01 — day 1 of the game
const SHUFFLE_SEED = 0xba11_e8aa;

function mulberry32(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const ORDER: string[] = (() => {
  const rng = mulberry32(SHUFFLE_SEED);
  const ids = PLAYERS.map((p) => p.id);
  for (let i = ids.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [ids[i], ids[j]] = [ids[j], ids[i]];
  }
  return ids;
})();

export function dateKey(date: Date): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, "0");
  const d = String(date.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function dayIndex(date: Date): number {
  const ms = Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
  const days = Math.floor((ms - EPOCH) / 86_400_000);
  return ((days % ORDER.length) + ORDER.length) % ORDER.length;
}

export function dailyPlayer(date: Date = new Date()): Player {
  const id = ORDER[dayIndex(date)];
  const p = playerById(id);
  if (!p) throw new Error(`Unknown player id: ${id}`);
  return p;
}

export function dailyPlayerIdForDate(date: Date = new Date()): string {
  return ORDER[dayIndex(date)];
}
