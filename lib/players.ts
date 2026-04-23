import raw from "@/data/players.json";
import type { Player } from "./types";

export const PLAYERS: Player[] = raw as Player[];

const byId = new Map<string, Player>(PLAYERS.map((p) => [p.id, p]));

export function playerById(id: string): Player | undefined {
  return byId.get(id);
}
