import { Inbox, Send, Trash2, File, Archive, LogOut, PenSquare } from "lucide-react";
import { Button } from "@/components/ui/button";

export function MailNav({ onLogout, onCompose }: { onLogout: () => void; onCompose: () => void }) {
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
          <Button variant="ghost" className="justify-start gap-2 bg-muted">
            <Inbox className="h-4 w-4" />
            Inbox
          </Button>
          <Button variant="ghost" className="justify-start gap-2 text-muted-foreground">
            <File className="h-4 w-4" />
            Drafts
          </Button>
          <Button variant="ghost" className="justify-start gap-2 text-muted-foreground">
            <Send className="h-4 w-4" />
            Sent
          </Button>
          <Button variant="ghost" className="justify-start gap-2 text-muted-foreground">
            <Archive className="h-4 w-4" />
            Archive
          </Button>
          <Button variant="ghost" className="justify-start gap-2 text-muted-foreground">
            <Trash2 className="h-4 w-4" />
            Trash
          </Button>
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