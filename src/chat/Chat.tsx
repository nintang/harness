import { ServiceToggleBar } from "./ServiceToggleBar";
import { MessageThread } from "./MessageThread";
import { Composer } from "./Composer";
import type { ChatController } from "./useChat";

type Props = { chat: ChatController };

export function Chat({ chat }: Props) {
  return (
    <div className="chat">
      <ServiceToggleBar
        enabled={chat.enabled}
        onToggle={chat.toggleService}
        onNewChat={chat.newChat}
        hasTurns={chat.turns.length > 0}
      />
      <MessageThread turns={chat.turns} />
      <Composer
        onSend={chat.send}
        enabledCount={chat.enabledCount}
        busy={chat.busy}
      />
    </div>
  );
}
