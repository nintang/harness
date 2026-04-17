import { ServiceToggleBar } from "./ServiceToggleBar";
import { MessageThread } from "./MessageThread";
import { Composer } from "./Composer";
import type { ChatController } from "./useChat";

type Props = { chat: ChatController };

export function Chat({ chat }: Props) {
  return (
    <div className="chat">
      <MessageThread turns={chat.turns} layout={chat.layout} />
      <div className="composer-area">
        <Composer
          onSend={chat.send}
          enabledCount={chat.enabledCount}
          busy={chat.busy}
        />
        <ServiceToggleBar
          enabled={chat.enabled}
          onToggle={chat.toggleService}
          onNewChat={chat.newChat}
          hasTurns={chat.turns.length > 0}
          layout={chat.layout}
          onToggleLayout={chat.toggleLayout}
        />
      </div>
    </div>
  );
}
