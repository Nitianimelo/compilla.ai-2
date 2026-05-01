type MessageBubbleProps = {
  role: string;
  content: string;
};

export function MessageBubble({ role, content }: MessageBubbleProps) {
  const user = role === "user";
  return (
    <div className={`flex ${user ? "justify-end" : "justify-start"}`}>
      <div
        className={`max-w-[88%] rounded-md border px-4 py-3 text-sm leading-6 ${
          user ? "border-accent/40 bg-accent/10" : "border-border/80 bg-surface1"
        }`}
      >
        {content}
      </div>
    </div>
  );
}
