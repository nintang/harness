import type { ReactNode } from "react";

type Props = {
  /** Icon rendered on the left of the label. Can be an <img> for CDN logos or
   *  an inline <svg> for bundled icons like the Broadcast item. */
  icon: ReactNode;
  name: string;
  active: boolean;
  collapsed: boolean;
  onClick: () => void;
};

export function ServiceButton({ icon, name, active, collapsed, onClick }: Props) {
  return (
    <button
      type="button"
      className={`service-btn${active ? " active" : ""}${
        collapsed ? " collapsed" : ""
      }`}
      onClick={onClick}
      title={collapsed ? name : undefined}
    >
      <span className="service-icon">{icon}</span>
      {!collapsed && <span className="service-name">{name}</span>}
    </button>
  );
}
