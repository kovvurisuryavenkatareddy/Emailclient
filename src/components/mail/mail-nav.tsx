import { Inbox, Send, Trash2, File, Archive, LogOut, PenSquare } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface MailNavProps {
  onLogout: () => void;
  onCompose: () => void;
  onSelectMailbox: (mailbox: string) => void;
  selectedMailbox: string;
}

const mailboxes = [
  { name: "INBOX", icon: Inbox, label: "Inbox" },
  { name: "INBOX.Sent", icon: Send, label: "Sent" },
  { name: "INBOX.Drafts", icon: File, label: "Drafts" },
  { name: "INBOX.Archive", icon: Archive, label: "Archive" },
  { name: "INBOX.Trash", icon: Trash2, label: "Trash" },
];

export function MailNav({ onLogout, onCompose, onSelectMailbox, selectedMailbox }: MailNavProps) {
  return (
    <div className="flex h-full flex-col p-2 bg-muted/50">
      <div className="p-2">
        <Button className="w-full" onClick={onCompose}>
          <PenSquare className="mr-2 h-4 w-4" />
          Compose
        </Button>
      </div>
      <div className="flex-1">
        <nav className="grid items-start gap-1 px-2 text-sm font-medium">
          {mailboxes.map(({ name, icon: Icon, label }) => (
            <Button
              key={name}
              variant="ghost"
              className={cn(
                "justify-start gap-2",
                selectedMailbox === name ? "bg-muted" : "text-muted-foreground"
              )}
              onClick={() => onSelectMailbox(name)}
            >
              <Icon className="h-4 w-4" />
              {label}
            </Button>
          ))}
        </nav>
      </div>
      <div className="mt-auto p-2">
        <Button variant="ghost" className="w-full justify-start gap-2" onClick={onLogout}>
          <LogOut className="h-4 w-4" />
          Logout
        </Button>
      </div>
    </div>
  );
}