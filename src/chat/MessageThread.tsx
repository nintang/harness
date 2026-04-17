import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { Turn as TurnType } from "./types";
import { Turn } from "./Turn";

type Layout = "stack" | "side";
type Props = { turns: TurnType[]; layout: Layout };

const PIN_THRESHOLD_PX = 80;

/**
 * Compute total streamed character count across every turn. When this
 * changes, a streaming response grew by at least one token — so if the
 * user is pinned to the bottom we scroll to follow. We deliberately track
 * a cheap number instead of re-deep-comparing turns.
 */
function totalTextLength(turns: TurnType[]): number {
  let n = 0;
  for (const t of turns) {
    n += t.prompt.length;
    for (const k in t.responses) {
      n += t.responses[k as keyof typeof t.responses]?.text.length ?? 0;
    }
  }
  return n;
}

export function MessageThread({ turns, layout }: Props) {
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const sentinelRef = useRef<HTMLDivElement | null>(null);
  // Whether the user is currently pinned to the bottom. If they scroll
  // up to read older content we stop auto-following streaming tokens.
  const [pinned, setPinned] = useState(true);

  const textLen = totalTextLength(turns);

  // Observe scroll position; update pinned flag.
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const onScroll = () => {
      const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
      setPinned(distanceFromBottom < PIN_THRESHOLD_PX);
    };
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => el.removeEventListener("scroll", onScroll);
  }, []);

  // Follow streaming: scroll before paint to avoid a visible jitter.
  // Always jump when a new turn appears, regardless of pin state — the
  // user just sent a prompt and expects to see the response.
  useLayoutEffect(() => {
    if (!pinned) return;
    sentinelRef.current?.scrollIntoView({ block: "end" });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [textLen]);

  useEffect(() => {
    sentinelRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
    setPinned(true);
  }, [turns.length]);

  const threadClass = `chat-thread${layout === "side" ? " chat-thread--side" : ""}`;

  if (turns.length === 0) {
    return (
      <div className={threadClass} ref={scrollRef}>
        <div className="chat-thread-empty">Type a prompt below to ask your selected AIs.</div>
      </div>
    );
  }

  return (
    <div className={threadClass} ref={scrollRef}>
      {turns.map((t) => (
        <Turn key={t.id} turn={t} layout={layout} />
      ))}
      <div ref={sentinelRef} />
    </div>
  );
}
