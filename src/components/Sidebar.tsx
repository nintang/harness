import { CHAT_ID, SERVICES } from "../services";
import { ServiceButton } from "./ServiceButton";

type Props = {
  activeId: string | null;
  onSelect: (id: string) => void;
  collapsed: boolean;
  onToggleCollapsed: () => void;
};

/** Inline SVG used for the Broadcast item (no network fetch). */
function BroadcastIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="2" />
      <path d="M16.24 7.76a6 6 0 0 1 0 8.49" />
      <path d="M7.76 16.24a6 6 0 0 1 0-8.49" />
      <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
      <path d="M4.93 19.07a10 10 0 0 1 0-14.14" />
    </svg>
  );
}

/** Inline chevron used for the collapse/expand button. */
function ChevronIcon({ direction }: { direction: "left" | "right" }) {
  const d =
    direction === "left"
      ? "M15 18l-6-6 6-6"
      : "M9 6l6 6-6 6";
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={d} />
    </svg>
  );
}

export function Sidebar({
  activeId,
  onSelect,
  collapsed,
  onToggleCollapsed,
}: Props) {
  return (
    <aside className={`sidebar${collapsed ? " collapsed" : ""}`}>
      {/* Extra drag region at the top; the real titlebar is also draggable
          but this gives more surface area for grabbing the window. */}
      <div className="sidebar-drag" data-tauri-drag-region />

      <div className="sidebar-header">
        {!collapsed && <span className="sidebar-title">Harness</span>}
        <button
          type="button"
          className="sidebar-toggle"
          onClick={onToggleCollapsed}
          title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          <ChevronIcon direction={collapsed ? "right" : "left"} />
        </button>
      </div>

      <nav className="sidebar-nav">
        <ServiceButton
          icon={<BroadcastIcon />}
          name="Chat"
          active={activeId === CHAT_ID}
          collapsed={collapsed}
          onClick={() => onSelect(CHAT_ID)}
        />

        <div className="sidebar-divider" />

        {SERVICES.map((s) => (
          <ServiceButton
            key={s.id}
            icon={<img src={s.logo} alt="" />}
            name={s.name}
            active={activeId === s.id}
            collapsed={collapsed}
            onClick={() => onSelect(s.id)}
          />
        ))}
      </nav>
    </aside>
  );
}
