import type { CSSProperties } from "react";
import { SERVICES } from "../services";
import type { ServiceId, Turn as TurnType } from "./types";
import { UserBubble } from "./UserBubble";
import { ResponseBubble } from "./ResponseBubble";

type Layout = "stack" | "side";
type Props = { turn: TurnType; layout: Layout };

export function Turn({ turn, layout }: Props) {
  const responseCount = SERVICES.reduce(
    (n, s) => (turn.responses[s.id as ServiceId] ? n + 1 : n),
    0,
  );
  const side = layout === "side";
  const className = `chat-turn${side ? " chat-turn--side" : ""}`;
  const style = side
    ? ({ "--response-cols": Math.max(responseCount, 1) } as CSSProperties)
    : undefined;

  return (
    <div className={className} style={style}>
      <UserBubble prompt={turn.prompt} />
      {SERVICES.map((s) => {
        const id = s.id as ServiceId;
        const response = turn.responses[id];
        if (!response) return null;
        return <ResponseBubble key={id} serviceId={id} response={response} />;
      })}
    </div>
  );
}
