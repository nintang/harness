import { SERVICES } from "../services";
import type { ServiceId, Turn as TurnType } from "./types";
import { UserBubble } from "./UserBubble";
import { ResponseBubble } from "./ResponseBubble";

type Props = { turn: TurnType };

export function Turn({ turn }: Props) {
  return (
    <div className="chat-turn">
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
