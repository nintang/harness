type Props = { prompt: string };

export function UserBubble({ prompt }: Props) {
  return (
    <div className="user-bubble">
      <div className="user-bubble-text">{prompt}</div>
    </div>
  );
}
