import { useState, useRef, useEffect, type FormEvent, type KeyboardEvent } from "react";

type Props = {
  onSend: (prompt: string) => void;
  enabledCount: number;
  busy: boolean;
};

export function Composer({ onSend, enabledCount, busy }: Props) {
  const [value, setValue] = useState("");
  const ref = useRef<HTMLTextAreaElement>(null);

  const submit = () => {
    if (busy || !value.trim() || enabledCount === 0) return;
    onSend(value);
    setValue("");
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    submit();
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.metaKey && !e.ctrlKey && !e.shiftKey) {
      e.preventDefault();
      submit();
    }
  };

  // Auto-resize textarea to content
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = Math.min(el.scrollHeight, 150) + "px";
  }, [value]);

  return (
    <form className="composer" onSubmit={handleSubmit}>
      <div className="composer-pill">
        <textarea
          ref={ref}
          className="composer-textarea"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Send a message"
          rows={1}
          disabled={busy}
        />
        <button
          className="composer-send"
          type="submit"
          disabled={busy || !value.trim() || enabledCount === 0}
          aria-label="Send"
        >
          {busy ? (
            <span className="composer-send-dots">···</span>
          ) : (
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <path
                d="M8 14V2M8 2L3 7M8 2L13 7"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          )}
        </button>
      </div>
    </form>
  );
}
