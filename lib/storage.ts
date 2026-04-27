"use client";

import type { DailyState, StreakState } from "./types";

const DAILY_KEY = "gtb:daily";
const STREAK_KEY = "gtb:streak";

function isBrowser(): boolean {
  return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
}

export function loadDaily(date: string): DailyState | null {
  if (!isBrowser()) return null;
  try {
    const raw = window.localStorage.getItem(DAILY_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as DailyState;
    return parsed.date === date ? parsed : null;
  } catch {
    return null;
  }
}

export function saveDaily(state: DailyState): void {
  if (!isBrowser()) return;
  try {
    window.localStorage.setItem(DAILY_KEY, JSON.stringify(state));
  } catch {
    // storage may be disabled — fail silently
  }
}

export function loadStreak(): StreakState {
  const fallback: StreakState = { current: 0, max: 0, lastPlayed: null };
  if (!isBrowser()) return fallback;
  try {
    const raw = window.localStorage.getItem(STREAK_KEY);
    return raw ? (JSON.parse(raw) as StreakState) : fallback;
  } catch {
    return fallback;
  }
}

export function saveStreak(state: StreakState): void {
  if (!isBrowser()) return;
  try {
    window.localStorage.setItem(STREAK_KEY, JSON.stringify(state));
  } catch {
    // noop
  }
}

export function recordResult(date: string, won: boolean): StreakState {
  const s = loadStreak();
  if (s.lastPlayed === date) return s;

  if (!won) {
    const next: StreakState = { current: 0, max: s.max, lastPlayed: date };
    saveStreak(next);
    return next;
  }

  const consecutive = s.lastPlayed === prevDateKey(date);
  const current = consecutive ? s.current + 1 : 1;
  const next: StreakState = {
    current,
    max: Math.max(s.max, current),
    lastPlayed: date,
  };
  saveStreak(next);
  return next;
}

function prevDateKey(date: string): string {
  const [y, m, d] = date.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  dt.setUTCDate(dt.getUTCDate() - 1);
  return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, "0")}-${String(dt.getUTCDate()).padStart(2, "0")}`;
}
