import { invoke } from "@tauri-apps/api/core";
import { CHAT_ID, SERVICES } from "../services";

type Props = {
  activeId: string | null;
};

type Icon = "back" | "forward" | "reload";

function IconSvg({ kind }: { kind: Icon }) {
  const common = {
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 2,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true,
  };
  if (kind === "back") {
    return (
      <svg {...common}>
        <path d="M15 18l-6-6 6-6" />
      </svg>
    );
  }
  if (kind === "forward") {
    return (
      <svg {...common}>
        <path d="M9 6l6 6-6 6" />
      </svg>
    );
  }
  // reload
  return (
    <svg {...common}>
      <path d="M3 12a9 9 0 1 0 3.2-6.9" />
      <path d="M3 4v6h6" />
    </svg>
  );
}

export function NavBar({ activeId }: Props) {
  const service = SERVICES.find((s) => s.id === activeId) ?? null;
  const onChat = activeId === CHAT_ID;

  function run(action: Icon) {
    if (!service) return;
    invoke("service_nav", { id: service.id, action }).catch((err) => {
      console.error(`service_nav(${action}) failed:`, err);
    });
  }

  return (
    <div className="nav-bar" data-tauri-drag-region>
      {service ? (
        <>
          <button
            type="button"
            className="nav-btn"
            onClick={() => run("back")}
            title="Back"
            aria-label="Back"
          >
            <IconSvg kind="back" />
          </button>
          <button
            type="button"
            className="nav-btn"
            onClick={() => run("forward")}
            title="Forward"
            aria-label="Forward"
          >
            <IconSvg kind="forward" />
          </button>
          <button
            type="button"
            className="nav-btn"
            onClick={() => run("reload")}
            title="Reload"
            aria-label="Reload"
          >
            <IconSvg kind="reload" />
          </button>
          <span className="nav-label" data-tauri-drag-region>
            <img src={service.logo} alt="" className="nav-service-logo" />
            {service.name}
          </span>
        </>
      ) : onChat ? (
        <span className="nav-label nav-label-center" data-tauri-drag-region>
          Chat
        </span>
      ) : null}
    </div>
  );
}
