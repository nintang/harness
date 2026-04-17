import { SERVICES } from "../services";
import type { ServiceId } from "./types";

type Layout = "stack" | "side";

type Props = {
  enabled: Record<ServiceId, boolean>;
  onToggle: (id: ServiceId) => void;
  onNewChat: () => void;
  hasTurns: boolean;
  layout: Layout;
  onToggleLayout: () => void;
};

export function ServiceToggleBar({
  enabled,
  onToggle,
  onNewChat,
  hasTurns,
  layout,
  onToggleLayout,
}: Props) {
  const side = layout === "side";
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
        <button
          type="button"
          className="layout-toggle-btn"
          onClick={onToggleLayout}
          aria-pressed={side}
          title={
            side
              ? "Switch to stacked layout"
              : "Switch to side-by-side layout to compare responses"
          }
          aria-label="Toggle response layout"
        >
          {side ? (
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              width="14"
              height="14"
              aria-hidden="true"
            >
              <rect x="4" y="5" width="5" height="14" rx="1" />
              <rect x="15" y="5" width="5" height="14" rx="1" />
            </svg>
          ) : (
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              width="14"
              height="14"
              aria-hidden="true"
            >
              <rect x="4" y="6" width="16" height="4" rx="1" />
              <rect x="4" y="14" width="16" height="4" rx="1" />
            </svg>
          )}
        </button>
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
