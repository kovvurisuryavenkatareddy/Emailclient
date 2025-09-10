import { Mail } from "@/types/mail";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { format } from "date-fns";
import { Separator } from "@/components/ui/separator";

interface MailDisplayProps {
  mail: Mail | null;
}

export function MailDisplay({ mail }: MailDisplayProps) {
  if (!mail) {
    return (
      <div className="p-8 text-center text-muted-foreground">
        No message selected
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col">
      <div className="flex-1 overflow-y-auto p-4">
        <div className="flex items-start justify-between">
          <div className="flex items-start gap-4 text-sm">
            <Avatar>
              <AvatarImage alt={mail.from.name} />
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
            </div>
          </div>
          {mail.date && (
            <div className="ml-auto text-xs text-muted-foreground">
              {format(new Date(mail.date), "PPpp")}
            </div>
          )}
        </div>
        <Separator className="my-4" />
        <div className="mt-4">
          <h2 className="text-xl font-bold">{mail.subject}</h2>
        </div>
        <div className="mt-8 whitespace-pre-wrap text-sm text-foreground">
          {mail.text}
        </div>
      </div>
    </div>
  );
}