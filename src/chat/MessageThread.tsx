import { useEffect, useRef } from "react";
import type { Turn as TurnType } from "./types";
import { Turn } from "./Turn";

type Props = { turns: TurnType[] };

export function MessageThread({ turns }: Props) {
  const sentinelRef = useRef<HTMLDivElement | null>(null);
  // Auto-scroll only when a new turn is appended (not on every streaming token,
  // which would steal scroll position from a user reading older content).
  useEffect(() => {
    sentinelRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [turns.length]);

  if (turns.length === 0) {
    return (
      <div className="chat-thread">
        <div className="chat-thread-empty">Type a prompt below to ask your selected AIs.</div>
      </div>
    );
  }

  return (
    <div className="chat-thread">
      {turns.map((t) => (
        <Turn key={t.id} turn={t} />
      ))}
      <div ref={sentinelRef} />
    </div>
  );
}
