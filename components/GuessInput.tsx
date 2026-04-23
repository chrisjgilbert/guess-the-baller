"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { Player } from "@/lib/types";
import { searchPlayers } from "@/lib/matchGuess";

export function GuessInput({
  disabled,
  onSubmit,
  placeholder = "Type a player's name…",
}: {
  disabled?: boolean;
  onSubmit: (value: string) => void;
  placeholder?: string;
}) {
  const [value, setValue] = useState("");
  const [active, setActive] = useState(0);
  const [open, setOpen] = useState(false);
  const listRef = useRef<HTMLUListElement | null>(null);

  const suggestions = useMemo<Player[]>(
    () => (value.trim().length >= 2 ? searchPlayers(value, 6) : []),
    [value],
  );

  useEffect(() => {
    setActive(0);
  }, [value]);

  function submit(name: string) {
    if (!name.trim() || disabled) return;
    onSubmit(name.trim());
    setValue("");
    setOpen(false);
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (!open || suggestions.length === 0) {
      if (e.key === "Enter") submit(value);
      return;
    }
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((a) => Math.min(a + 1, suggestions.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => Math.max(a - 1, 0));
    } else if (e.key === "Enter") {
      e.preventDefault();
      const picked = suggestions[active];
      submit(picked ? picked.name : value);
    } else if (e.key === "Escape") {
      setOpen(false);
    }
  }

  return (
    <div className="relative w-full">
      <input
        type="text"
        value={value}
        placeholder={placeholder}
        disabled={disabled}
        onChange={(e) => {
          setValue(e.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 120)}
        onKeyDown={onKeyDown}
        aria-autocomplete="list"
        aria-expanded={open}
        className="w-full rounded-lg border border-pitch-100 bg-white px-4 py-3 text-base shadow-sm outline-none focus:border-pitch-500 focus:ring-2 focus:ring-pitch-500/30 disabled:opacity-50"
      />
      {open && suggestions.length > 0 ? (
        <ul
          ref={listRef}
          className="absolute z-10 mt-1 w-full overflow-hidden rounded-lg border border-pitch-100 bg-white shadow-lg"
        >
          {suggestions.map((p, i) => (
            <li
              key={p.id}
              onMouseDown={(e) => {
                e.preventDefault();
                submit(p.name);
              }}
              className={`cursor-pointer px-3 py-2 text-sm ${
                i === active ? "bg-pitch-50" : ""
              }`}
            >
              {p.name}
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
