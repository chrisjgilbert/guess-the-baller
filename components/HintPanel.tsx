import type { Player } from "@/lib/types";
import { ageFromDob } from "@/lib/age";

type HintKey = "nationality" | "age" | "position";

const LADDER: { missCount: number; key: HintKey; label: string }[] = [
  { missCount: 2, key: "nationality", label: "Nationality" },
  { missCount: 3, key: "age", label: "Age" },
  { missCount: 4, key: "position", label: "Position" },
];

export function HintPanel({ player, missCount }: { player: Player; missCount: number }) {
  const age = ageFromDob(player.dob);
  const values: Record<HintKey, string> = {
    nationality: player.nationality || "—",
    age: age !== null ? `${age} years old` : "—",
    position: player.position || "—",
  };

  return (
    <div className="rounded-xl border border-pitch-100 bg-white shadow-sm p-3">
      <div className="text-xs uppercase tracking-wider text-pitch-700 mb-2">Hints</div>
      <ul className="space-y-1.5">
        {LADDER.map(({ missCount: unlockAt, key, label }) => {
          const unlocked = missCount >= unlockAt;
          return (
            <li
              key={key}
              className={`flex items-center justify-between rounded-md px-3 py-1.5 text-sm ${
                unlocked ? "bg-pitch-50 text-pitch-900" : "bg-white text-pitch-700/60"
              }`}
            >
              <span className="font-medium">{label}</span>
              <span>
                {unlocked ? (
                  values[key]
                ) : (
                  <span className="text-xs">unlocks after miss #{unlockAt}</span>
                )}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
