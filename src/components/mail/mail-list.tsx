import { formatDistanceToNow } from "date-fns";
import { Mail } from "@/types/mail";
import { cn } from "@/lib/utils";
import { ScrollArea } from "@/components/ui/scroll-area";

interface MailListProps {
  items: Mail[];
  selectedMailId: string | null;
  onSelectMail: (id: string) => void;
}

export function MailList({ items, selectedMailId, onSelectMail }: MailListProps) {
  return (
    <ScrollArea className="h-full">
      <div className="flex flex-col gap-2 p-4 pt-2">
        {items.map((item) => (
          <button
            key={item.id}
            className={cn(
              "flex flex-col items-start gap-2 rounded-lg border p-3 text-left text-sm transition-all hover:bg-accent",
              selectedMailId === item.id && "bg-muted",
              !item.seen && "bg-accent"
            )}
            onClick={() => onSelectMail(item.id)}
          >
            <div className="flex w-full flex-col gap-1">
              <div className="flex items-center">
                <div className="flex items-center gap-2">
                  <div className={cn("font-semibold", !item.seen && "font-bold")}>
                    {item.from.name || item.from.address}
                  </div>
                </div>
                <div className={cn("ml-auto text-xs", selectedMailId === item.id ? "text-foreground" : "text-muted-foreground")}>
                  {formatDistanceToNow(new Date(item.date), { addSuffix: true })}
                </div>
              </div>
              <div className={cn("text-xs font-medium", !item.seen && "font-bold")}>{item.subject}</div>
            </div>
            <div className="line-clamp-2 text-xs text-muted-foreground">
              {item.text.substring(0, 300)}
            </div>
          </button>
        ))}
      </div>
    </ScrollArea>
  );
}