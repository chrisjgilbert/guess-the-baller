import { PLAYERS } from "./players";
import type { Player } from "./types";

function normalise(s: string): string {
  return s
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[’'`´]/g, "")
    .replace(/[^a-zA-Z0-9 ]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

export type MatchResult =
  | { kind: "correct"; player: Player }
  | { kind: "known"; player: Player }
  | { kind: "unknown" };

export function lookup(guess: string, answer: Player): MatchResult {
  const g = normalise(guess);
  if (!g) return { kind: "unknown" };

  const matchesAnswer =
    normalise(answer.name) === g ||
    answer.aliases.some((a) => normalise(a) === g);
  if (matchesAnswer) return { kind: "correct", player: answer };

  const known = PLAYERS.find(
    (p) =>
      normalise(p.name) === g || p.aliases.some((a) => normalise(a) === g),
  );
  if (known) return { kind: "known", player: known };

  return { kind: "unknown" };
}

export function searchPlayers(query: string, limit = 8): Player[] {
  const q = normalise(query);
  if (!q) return [];
  const scored: Array<{ player: Player; score: number }> = [];
  for (const p of PLAYERS) {
    const n = normalise(p.name);
    if (n.startsWith(q)) {
      scored.push({ player: p, score: 0 });
      continue;
    }
    if (n.includes(q)) {
      scored.push({ player: p, score: 1 });
      continue;
    }
    if (p.aliases.some((a) => normalise(a).includes(q))) {
      scored.push({ player: p, score: 2 });
    }
  }
  scored.sort((a, b) => a.score - b.score || a.player.name.localeCompare(b.player.name));
  return scored.slice(0, limit).map((s) => s.player);
}
