import { useState, type FormEvent, type KeyboardEvent } from "react";

type Props = {
  onSend: (prompt: string) => void;
  enabledCount: number;
  busy: boolean;
};

export function Composer({ onSend, enabledCount, busy }: Props) {
  const [value, setValue] = useState("");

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
    if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
      e.preventDefault();
      submit();
    }
  };

  return (
    <form className="composer" onSubmit={handleSubmit}>
      <textarea
        className="composer-textarea"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={handleKeyDown}
        placeholder="Type a message to your AIs…"
        rows={3}
        disabled={busy}
      />
      <div className="composer-footer">
        <span className="composer-hint">⌘ + Enter to send</span>
        <button
          className="composer-send"
          type="submit"
          disabled={busy || !value.trim() || enabledCount === 0}
        >
          {busy ? "Sending…" : `Send to ${enabledCount}`}
        </button>
      </div>
    </form>
  );
}
