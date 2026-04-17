import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { SERVICES } from "../services";
import type { ResponseState, ServiceId } from "./types";

type Props = {
  serviceId: ServiceId;
  response: ResponseState;
};

export function ResponseBubble({ serviceId, response }: Props) {
  const service = SERVICES.find((s) => s.id === serviceId);
  const name = service?.name ?? serviceId;
  const logo = service?.logo;

  return (
    <div className={`response-bubble response-bubble-${response.status}`}>
      <div className="response-bubble-header">
        {logo && <img src={logo} alt="" className="response-bubble-logo" />}
        <span className="response-bubble-name">{name}</span>
        {response.status === "pending" && <span aria-label="pending">…</span>}
        {response.status === "streaming" && (
          <span className="response-bubble-cursor" aria-hidden>
            ▍
          </span>
        )}
        {response.status === "error" && <span aria-label="error">⚠</span>}
      </div>
      <div className="response-bubble-text">
        {response.status === "pending" ? (
          <span className="response-bubble-dots">•••</span>
        ) : (
          <div className="markdown">
            <ReactMarkdown remarkPlugins={[remarkGfm]}>
              {response.text}
            </ReactMarkdown>
          </div>
        )}
        {response.status === "streaming" && (
          <span className="response-bubble-cursor" aria-hidden>
            ▍
          </span>
        )}
      </div>
      {response.status === "error" && (
        <div className="response-bubble-error">{response.error ?? "Unknown error"}</div>
      )}
    </div>
  );
}
