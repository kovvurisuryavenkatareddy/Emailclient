import { Mail } from "@/types/mail";
import { cn } from "@/lib/utils";
import { formatDistanceToNow } from "date-fns";

interface MailListProps {
  items: Mail[];
  selectedMailId: string | null;
  onSelectMail: (id: string) => void;
}

export function MailList({ items, selectedMailId, onSelectMail }: MailListProps) {
  if (items.length === 0) {
    return (
      <div className="flex h-full items-center justify-center p-4">
        <p className="text-muted-foreground">No emails found.</p>
      </div>
    );
  }
  return (
    <div className="flex h-full flex-col">
      <div className="flex-1 overflow-y-auto">
        <div className="flex flex-col gap-2 p-2">
          {items.map((item) => (
            <button
              key={item.id}
              className={cn(
                "flex flex-col items-start gap-2 rounded-lg border p-3 text-left text-sm transition-all hover:bg-accent",
                selectedMailId === item.id && "bg-muted"
              )}
              onClick={() => onSelectMail(item.id)}
            >
              <div className="flex w-full flex-col gap-1">
                <div className="flex items-center">
                  <div className="flex items-center gap-2">
                    <div className="font-semibold">{item.from.name || item.from.address}</div>
                  </div>
                  <div className={cn("ml-auto text-xs", selectedMailId === item.id ? "text-foreground" : "text-muted-foreground")}>
                    {formatDistanceToNow(new Date(item.date), { addSuffix: true })}
                  </div>
                </div>
                <div className="text-xs font-medium">{item.subject}</div>
              </div>
              <div className="line-clamp-2 text-xs text-muted-foreground">
                {item.text.substring(0, 100)}
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}