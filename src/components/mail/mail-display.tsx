import { format } from "date-fns";
import { Mail, Attachment } from "@/types/mail";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Separator } from "@/components/ui/separator";
import { ScrollArea } from "../ui/scroll-area";
import { Paperclip, Download, Trash2, Reply, Forward, Star, ReplyAll } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { ThemeToggle } from "../theme-toggle";
import { cn } from "@/lib/utils";

interface MailDisplayProps {
  mail: Mail | null;
  onDownloadAttachment: (attachment: Attachment) => Promise<void>;
  onDelete: () => void;
  onReply: () => void;
  onReplyAll: () => void;
  onForward: () => void;
  onToggleImportant: (id: string, isImportant: boolean) => void;
}

export function MailDisplay({ mail, onDownloadAttachment, onDelete, onReply, onReplyAll, onForward, onToggleImportant }: MailDisplayProps) {
  if (!mail) {
    return (
      <div className="p-8 text-center text-muted-foreground">
        Select an email to read
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center p-2">
        <div className="flex items-center gap-2">
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="ghost" size="icon" onClick={onDelete} disabled={!mail}>
                  <Trash2 className="h-4 w-4" />
                  <span className="sr-only">Delete</span>
                </Button>
              </TooltipTrigger>
              <TooltipContent>Delete</TooltipContent>
            </Tooltip>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="ghost" size="icon" onClick={onReply} disabled={!mail}>
                  <Reply className="h-4 w-4" />
                  <span className="sr-only">Reply</span>
                </Button>
              </TooltipTrigger>
              <TooltipContent>Reply</TooltipContent>
            </Tooltip>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="ghost" size="icon" onClick={onReplyAll} disabled={!mail}>
                  <ReplyAll className="h-4 w-4" />
                  <span className="sr-only">Reply All</span>
                </Button>
              </TooltipTrigger>
              <TooltipContent>Reply All</TooltipContent>
            </Tooltip>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="ghost" size="icon" onClick={onForward} disabled={!mail}>
                  <Forward className="h-4 w-4" />
                  <span className="sr-only">Forward</span>
                </Button>
              </TooltipTrigger>
              <TooltipContent>Forward</TooltipContent>
            </Tooltip>
          </TooltipProvider>
        </div>
        <div className="ml-auto">
          <ThemeToggle />
        </div>
      </div>
      <Separator />
      <ScrollArea className="flex-1">
        <div className="p-4">
          <div className="flex items-start gap-4">
            <Avatar className="flex h-10 w-10 items-center justify-center">
              <AvatarImage src="/placeholder.svg" alt={mail.from.name} />
              <AvatarFallback>
                {mail.from.name
                  .split(" ")
                  .map((chunk) => chunk[0])
                  .join("")}
              </AvatarFallback>
            </Avatar>
            <div className="grid gap-1">
              <div className="font-semibold">{mail.from.name}</div>
              <div className="line-clamp-1 text-xs">{mail.from.address}</div>
              <div className="line-clamp-1 text-xs">
                To: {mail.to.map((t) => t.address).join(", ")}
              </div>
            </div>
            <div className="ml-auto flex items-center gap-2 text-xs text-muted-foreground">
              {format(new Date(mail.date), "PPpp")}
              <Button
                variant="ghost"
                size="icon"
                onClick={() => onToggleImportant(mail.id, !mail.important)}
                aria-label={mail.important ? "Unmark as important" : "Mark as important"}
              >
                <Star className={cn("h-5 w-5", mail.important && "fill-amber-400 text-amber-500")} />
              </Button>
            </div>
          </div>
          <Separator className="my-4" />
          {mail.attachments && mail.attachments.length > 0 && (
            <>
              <div className="pb-4">
                <h3 className="text-sm font-medium mb-2 flex items-center">
                  <Paperclip className="h-4 w-4 mr-2" />
                  Attachments ({mail.attachments.length})
                </h3>
                <div className="flex flex-col gap-2">
                  {mail.attachments.map((att) => (
                    <div key={att.id} className="flex items-center gap-2 rounded-md border p-2 text-sm">
                      <div className="flex-1">
                        <p className="font-medium truncate">{att.filename}</p>
                        <p className="text-xs text-muted-foreground">
                          {Math.round(att.size / 1024)} KB
                        </p>
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => onDownloadAttachment(att)}
                        className="gap-1"
                      >
                        <Download className="h-4 w-4" />
                        Download
                      </Button>
                    </div>
                  ))}
                </div>
              </div>
              <Separator className="my-4" />
            </>
          )}
          <div className="prose prose-sm max-w-none dark:prose-invert">
            {mail.html ? (
              <iframe
                srcDoc={mail.html}
                className="w-full h-[60vh] border-0"
                sandbox="allow-same-origin"
              />
            ) : (
              <p>{mail.text}</p>
            )}
          </div>
        </div>
      </ScrollArea>
    </div>
  );
}