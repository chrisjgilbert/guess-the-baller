"use client";

import { useState } from "react";
import type { Guess, GameStatus, Player } from "@/lib/types";

function buildShare(date: string, status: GameStatus, guesses: Guess[], maxGuesses: number): string {
  const header = `Guess the Baller — ${date}`;
  const score =
    status === "won" ? `${guesses.length}/${maxGuesses}` : `X/${maxGuesses}`;
  const grid = Array.from({ length: maxGuesses }, (_, i) => {
    const g = guesses[i];
    if (!g) return "⬛";
    return g.correct ? "🟩" : "🟥";
  }).join("");
  return `${header} ${score}\n${grid}\nguesstheballer.app`;
}

export function ResultModal({
  open,
  date,
  status,
  player,
  guesses,
  maxGuesses,
  onClose,
}: {
  open: boolean;
  date: string;
  status: GameStatus;
  player: Player;
  guesses: Guess[];
  maxGuesses: number;
  onClose: () => void;
}) {
  const [copied, setCopied] = useState(false);
  if (!open) return null;

  const title = status === "won" ? "Back of the net!" : "Unlucky — try again tomorrow";
  const wikiUrl = `https://en.wikipedia.org/wiki/${encodeURIComponent(
    player.wikipediaTitle.replace(/ /g, "_"),
  )}`;

  async function share() {
    const text = buildShare(date, status, guesses, maxGuesses);
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // noop
    }
  }

  return (
    <div
      className="fixed inset-0 z-20 flex items-center justify-center bg-black/40 p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className="text-xl font-bold text-pitch-900">{title}</h2>
        <p className="mt-1 text-sm text-pitch-700">Today's baller was</p>
        <p className="mt-1 text-2xl font-bold text-pitch-500">{player.name}</p>
        <p className="mt-1 text-sm text-pitch-700">
          {player.nationality} · {player.position}
        </p>

        <div className="mt-4 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={share}
            className="rounded-lg bg-pitch-500 px-4 py-2 text-sm font-medium text-white hover:bg-pitch-700"
          >
            {copied ? "Copied!" : "Share result"}
          </button>
          <a
            href={wikiUrl}
            target="_blank"
            rel="noreferrer"
            className="rounded-lg border border-pitch-100 px-4 py-2 text-sm font-medium text-pitch-900 hover:bg-pitch-50"
          >
            Wikipedia
          </a>
          <button
            type="button"
            onClick={onClose}
            className="ml-auto rounded-lg px-3 py-2 text-sm text-pitch-700 hover:bg-pitch-50"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
