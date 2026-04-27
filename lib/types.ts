export type CareerRow = {
  years: string;
  club: string;
  loan: boolean;
  apps: number;
  goals: number;
};

export type Player = {
  id: string;
  name: string;
  aliases: string[];
  nationality: string;
  position: string;
  dob: string;
  seniorCareer: CareerRow[];
  totals: { apps: number; goals: number };
  wikipediaTitle: string;
};

export type GameStatus = "playing" | "won" | "lost";

export type Guess = {
  raw: string;
  playerId: string | null;
  correct: boolean;
  at: number;
};

export type DailyState = {
  date: string;
  playerId: string;
  guesses: Guess[];
  status: GameStatus;
};

export type StreakState = {
  current: number;
  max: number;
  lastPlayed: string | null;
};
