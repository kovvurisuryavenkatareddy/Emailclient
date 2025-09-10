import { format } from "date-fns";
import { Mail } from "@/types/mail";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Separator } from "@/components/ui/separator";
import { ScrollArea } from "../ui/scroll-area";

interface MailDisplayProps {
  mail: Mail | null;
}

export function MailDisplay({ mail }: MailDisplayProps) {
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
        {/* Add mail actions here later */}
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
            <div className="ml-auto text-xs text-muted-foreground">
              {format(new Date(mail.date), "PPpp")}
            </div>
          </div>
          <Separator className="my-4" />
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