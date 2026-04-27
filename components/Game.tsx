"use client";

import { useEffect, useMemo, useState } from "react";
import { CareerTable } from "./CareerTable";
import { GuessInput } from "./GuessInput";
import { GuessList } from "./GuessList";
import { HintPanel } from "./HintPanel";
import { ResultModal } from "./ResultModal";
import { dailyPlayer, dateKey } from "@/lib/daily";
import { lookup } from "@/lib/matchGuess";
import { loadDaily, saveDaily, recordResult } from "@/lib/storage";
import type { DailyState, Guess, Player } from "@/lib/types";

const MAX_GUESSES = 6;

export function Game() {
  const [player, setPlayer] = useState<Player | null>(null);
  const [date, setDate] = useState<string>("");
  const [state, setState] = useState<DailyState | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [flash, setFlash] = useState<string | null>(null);

  useEffect(() => {
    const now = new Date();
    const today = dateKey(now);
    const p = dailyPlayer(now);
    setPlayer(p);
    setDate(today);

    const existing = loadDaily(today);
    if (existing && existing.playerId === p.id) {
      setState(existing);
      if (existing.status !== "playing") setShowModal(true);
    } else {
      const fresh: DailyState = {
        date: today,
        playerId: p.id,
        guesses: [],
        status: "playing",
      };
      setState(fresh);
      saveDaily(fresh);
    }
  }, []);

  const missCount = useMemo(() => (state ? state.guesses.filter((g) => !g.correct).length : 0), [state]);

  if (!player || !state) {
    return <div className="p-8 text-center text-pitch-700">Loading today's baller…</div>;
  }

  function submitGuess(raw: string) {
    if (!state || !player) return;
    if (state.status !== "playing") return;

    const result = lookup(raw, player);
    if (result.kind === "unknown") {
      setFlash(`"${raw}" isn't in our player list — try again.`);
      setTimeout(() => setFlash(null), 2200);
      return;
    }

    const matchedPlayer = result.player;
    const guess: Guess = {
      raw: matchedPlayer.name,
      playerId: matchedPlayer.id,
      correct: result.kind === "correct",
      at: Date.now(),
    };
    const guesses = [...state.guesses, guess];
    const won = guess.correct;
    const exhausted = guesses.length >= MAX_GUESSES;
    const status: DailyState["status"] = won ? "won" : exhausted ? "lost" : "playing";
    const next: DailyState = { ...state, guesses, status };
    setState(next);
    saveDaily(next);

    if (status !== "playing") {
      recordResult(state.date, status === "won");
      setShowModal(true);
    }
  }

  return (
    <div className="mx-auto flex max-w-lg flex-col gap-4 px-4 py-6">
      <header className="text-center">
        <h1 className="text-2xl font-bold text-pitch-900">Guess the Baller</h1>
        <p className="text-sm text-pitch-700">{date} · 6 guesses</p>
      </header>

      <CareerTable rows={player.seniorCareer} totals={player.totals} />

      <HintPanel player={player} missCount={missCount} />

      <GuessInput
        disabled={state.status !== "playing"}
        onSubmit={submitGuess}
        placeholder={
          state.status === "playing"
            ? `Guess (${MAX_GUESSES - state.guesses.length} left)…`
            : "Game over — come back tomorrow"
        }
      />

      {flash ? (
        <div className="rounded-md bg-amber-50 border border-amber-200 px-3 py-2 text-sm text-amber-900">
          {flash}
        </div>
      ) : null}

      <GuessList guesses={state.guesses} maxGuesses={MAX_GUESSES} />

      {state.status !== "playing" ? (
        <button
          type="button"
          onClick={() => setShowModal(true)}
          className="mx-auto text-sm text-pitch-700 underline"
        >
          Show result
        </button>
      ) : null}

      <ResultModal
        open={showModal}
        date={date}
        status={state.status}
        player={player}
        guesses={state.guesses}
        maxGuesses={MAX_GUESSES}
        onClose={() => setShowModal(false)}
      />
    </div>
  );
}
