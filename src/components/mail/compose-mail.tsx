import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import React, { useRef, useState } from "react";
import { Paperclip, X } from "lucide-react";
import { showError } from "@/utils/toast";

const composeSchema = z.object({
  to: z.string().min(1, "To field is required").refine(val => val.split(',').every(email => z.string().email().safeParse(email.trim()).success), { message: "One or more 'To' emails are invalid" }),
  cc: z.string().optional().refine(val => !val || val.split(',').every(email => z.string().email().safeParse(email.trim()).success), { message: "One or more 'Cc' emails are invalid" }),
  bcc: z.string().optional().refine(val => !val || val.split(',').every(email => z.string().email().safeParse(email.trim()).success), { message: "One or more 'Bcc' emails are invalid" }),
  subject: z.string().min(1, "Subject is required"),
  body: z.string(),
});

export type ComposeFormValues = z.infer<typeof composeSchema>;

interface ComposeMailProps {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  onSend: (values: ComposeFormValues, attachments: File[]) => Promise<void>;
  isSending: boolean;
  onSaveDraft: (values: ComposeFormValues) => Promise<void>;
  isSavingDraft: boolean;
  initialValues?: Partial<ComposeFormValues>;
}

export function ComposeMail({ isOpen, onOpenChange, onSend, isSending, onSaveDraft, isSavingDraft, initialValues }: ComposeMailProps) {
  const form = useForm<ComposeFormValues>({
    resolver: zodResolver(composeSchema),
    defaultValues: {
      to: "",
      cc: "",
      bcc: "",
      subject: "",
      body: "",
    },
  });

  const [attachments, setAttachments] = useState<File[]>([]);
  const [showCc, setShowCc] = useState(false);
  const [showBcc, setShowBcc] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    if (isOpen) {
      setShowCc(!!initialValues?.cc);
      setShowBcc(!!initialValues?.bcc);
      form.reset(initialValues || { to: "", cc: "", bcc: "", subject: "", body: "" });
    } else {
      form.reset({ to: "", cc: "", bcc: "", subject: "", body: "" });
      setAttachments([]);
      setShowCc(false);
      setShowBcc(false);
    }
  }, [isOpen, initialValues, form]);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (event.target.files) {
      const newFiles = Array.from(event.target.files);
      const totalSize = [...attachments, ...newFiles].reduce((acc, file) => acc + file.size, 0);
      if (totalSize > 34 * 1024 * 1024) {
        showError("Total attachment size cannot exceed 34MB.");
        return;
      }
      setAttachments(prev => [...prev, ...newFiles]);
    }
  };

  const removeAttachment = (index: number) => {
    setAttachments(prev => prev.filter((_, i) => i !== index));
  };

  const onSubmit = async (values: ComposeFormValues) => {
    await onSend(values, attachments);
  };

  const handleSaveDraft = async () => {
    const values = form.getValues();
    await onSaveDraft(values);
  };

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[625px]">
        <DialogHeader>
          <DialogTitle>New Message</DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="to"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>To</FormLabel>
                  <FormControl>
                    <Input placeholder="To" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="flex items-center gap-4 text-sm">
              {!showCc && <Button type="button" variant="link" className="p-0 h-auto" onClick={() => setShowCc(true)}>Add Cc</Button>}
              {!showBcc && <Button type="button" variant="link" className="p-0 h-auto" onClick={() => setShowBcc(true)}>Add Bcc</Button>}
            </div>

            {showCc && (
              <FormField
                control={form.control}
                name="cc"
                render={({ field }) => (
                  <FormItem>
                    <div className="flex items-center">
                      <FormLabel>Cc</FormLabel>
                      <Button type="button" variant="ghost" size="icon" className="h-6 w-6 ml-auto" onClick={() => { setShowCc(false); form.setValue('cc', ''); }}>
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                    <FormControl><Input placeholder="Cc" {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}

            {showBcc && (
              <FormField
                control={form.control}
                name="bcc"
                render={({ field }) => (
                  <FormItem>
                    <div className="flex items-center">
                      <FormLabel>Bcc</FormLabel>
                      <Button type="button" variant="ghost" size="icon" className="h-6 w-6 ml-auto" onClick={() => { setShowBcc(false); form.setValue('bcc', ''); }}>
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                    <FormControl><Input placeholder="Bcc" {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}

            <FormField
              control={form.control}
              name="subject"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="sr-only">Subject</FormLabel>
                  <FormControl>
                    <Input placeholder="Subject" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="body"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="sr-only">Body</FormLabel>
                  <FormControl>
                    <Textarea placeholder="Write your message here..." className="min-h-[200px]" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            
            <div className="flex flex-col gap-2">
              <div className="flex items-center gap-2">
                <Button type="button" variant="outline" size="icon" onClick={() => fileInputRef.current?.click()} title="Add attachment">
                  <Paperclip className="h-4 w-4" />
                </Button>
                <input type="file" multiple ref={fileInputRef} onChange={handleFileChange} className="hidden" />
              </div>
              <div className="space-y-2">
                {attachments.map((file, index) => (
                  <div key={index} className="flex items-center justify-between text-sm p-2 border rounded-md bg-muted/50">
                    <span className="truncate">{file.name}</span>
                    <Button type="button" variant="ghost" size="icon" onClick={() => removeAttachment(index)} className="h-6 w-6">
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
              </div>
            </div>

            <DialogFooter className="gap-2">
              <Button type="button" variant="outline" onClick={handleSaveDraft} disabled={isSending || isSavingDraft}>
                {isSavingDraft ? "Saving..." : "Save Draft"}
              </Button>
              <Button type="submit" disabled={isSending || isSavingDraft}>
                {isSending ? "Sending..." : "Send"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}