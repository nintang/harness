import { SERVICES } from "../services";
import type { ServiceId } from "./types";

type Props = {
  enabled: Record<ServiceId, boolean>;
  onToggle: (id: ServiceId) => void;
  onNewChat: () => void;
  hasTurns: boolean;
};

export function ServiceToggleBar({
  enabled,
  onToggle,
  onNewChat,
  hasTurns,
}: Props) {
  return (
    <div className="service-toggle-bar">
      <div className="service-toggle-chips">
        {SERVICES.map((s) => {
          const id = s.id as ServiceId;
          const on = enabled[id];
          const cls = `toggle-chip ${on ? "toggle-chip-on" : "toggle-chip-off"}`;
          return (
            <button
              key={s.id}
              type="button"
              className={cls}
              onClick={() => onToggle(id)}
              aria-pressed={on}
            >
              <img src={s.logo} alt="" />
              {s.name}
            </button>
          );
        })}
      </div>
      <button
        type="button"
        className="new-chat-btn"
        onClick={onNewChat}
        title="Clear this conversation and start a fresh chat in every enabled service"
        aria-label="New chat"
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
          width="14"
          height="14"
        >
          <path d="M12 5v14" />
          <path d="M5 12h14" />
        </svg>
        {hasTurns ? "New chat" : "New"}
      </button>
    </div>
  );
}
