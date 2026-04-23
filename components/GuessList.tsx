import type { Guess } from "@/lib/types";

export function GuessList({ guesses, maxGuesses }: { guesses: Guess[]; maxGuesses: number }) {
  const slots = Array.from({ length: maxGuesses }, (_, i) => guesses[i]);
  return (
    <ol className="space-y-1">
      {slots.map((g, i) => (
        <li
          key={i}
          className={`flex items-center justify-between rounded-md border px-3 py-2 text-sm ${
            g
              ? g.correct
                ? "border-pitch-500 bg-pitch-50 text-pitch-900"
                : "border-pitch-100 bg-white text-pitch-900"
              : "border-dashed border-pitch-100 bg-white/40 text-pitch-700/50"
          }`}
        >
          <span className="font-mono text-xs mr-2 opacity-60">#{i + 1}</span>
          <span className="flex-1 truncate">{g ? g.raw : "—"}</span>
          <span className="ml-2">{g ? (g.correct ? "✅" : "❌") : ""}</span>
        </li>
      ))}
    </ol>
  );
}
