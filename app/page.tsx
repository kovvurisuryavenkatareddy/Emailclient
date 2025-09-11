"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { AlertCircle } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { useState, type FC } from "react";
import { Mail, Attachment } from "@/types/mail";
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from "@/components/ui/resizable";
import { MailNav } from "@/components/mail/mail-nav";
import { MailList } from "@/components/mail/mail-list";
import { MailDisplay } from "@/components/mail/mail-display";
import { ComposeMail, ComposeFormValues } from "@/components/mail/compose-mail";
import { showSuccess, showError, showLoading, dismissToast } from "@/utils/toast";
import { PaginationControls } from "@/components/mail/pagination-controls";

const formSchema = z.object({
  imapHost: z.string().min(1, "IMAP Host is required"),
  imapPort: z.coerce.number().default(993),
  smtpHost: z.string().min(1, "SMTP Host is required"),
  smtpPort: z.coerce.number().default(587),
  username: z.string().email("Invalid email address").min(1, "Username is required"),
  password: z.string().min(1, "Password is required"),
});

type FormValues = z.infer<typeof formSchema>;

interface MailAccount extends FormValues {}

interface LoginFormProps {
  onSubmit: (values: FormValues) => Promise<void>;
  isLoading: boolean;
  error: string | null;
}

const LoginForm: FC<LoginFormProps> = ({ onSubmit, isLoading, error }) => {
  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      imapHost: "imap.hostinger.in",
      imapPort: 993,
      smtpHost: "smtp.hostinger.in",
      smtpPort: 587,
      username: "",
      password: "",
    },
  });

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>Connect to Mail Server</CardTitle>
        </CardHeader>
        <CardContent>
          {error && (
            <Alert variant="destructive" role="alert" className="mb-4">
              <AlertCircle className="h-4 w-4" />
              <AlertTitle>Connection Failed</AlertTitle>
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="imapHost"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>IMAP Host</FormLabel>
                      <FormControl>
                        <Input placeholder="imap.example.com" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="imapPort"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>IMAP Port</FormLabel>
                      <FormControl>
                        <Input type="number" placeholder="993" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="smtpHost"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>SMTP Host</FormLabel>
                      <FormControl>
                        <Input placeholder="smtp.example.com" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="smtpPort"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>SMTP Port</FormLabel>
                      <FormControl>
                        <Input type="number" placeholder="465" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              <FormField
                control={form.control}
                name="username"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Username (Email)</FormLabel>
                    <FormControl>
                      <Input placeholder="user@example.com" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="password"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Password</FormLabel>
                    <FormControl>
                      <Input type="password" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <Button type="submit" disabled={isLoading} className="w-full">
                {isLoading ? "Connecting..." : "Connect"}
              </Button>
            </form>
          </Form>
        </CardContent>
      </Card>
    </div>
  );
};

export default function IndexPage() {
  const [account, setAccount] = useState<MailAccount | null>(null);
  const [emails, setEmails] = useState<Mail[]>([]);
  const [selectedMailId, setSelectedMailId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isComposeOpen, setIsComposeOpen] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [isSavingDraft, setIsSavingDraft] = useState(false);
  const [selectedMailbox, setSelectedMailbox] = useState("INBOX");
  const [composeInitialValues, setComposeInitialValues] = useState<Partial<ComposeFormValues> | undefined>(undefined);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalEmails, setTotalEmails] = useState(0);

  const selectedMail = emails.find((m) => m.id === selectedMailId) || null;

  const fetchEmails = async (acc: MailAccount, mailbox: string, page: number) => {
    setIsLoading(true);
    setEmails([]);
    setSelectedMailId(null);
    try {
      const response = await fetch("/api/mail/list", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          host: acc.imapHost,
          port: acc.imapPort,
          username: acc.username,
          password: acc.password,
          mailbox: mailbox,
          page: page,
          searchQuery: "",
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || `Failed to fetch emails from ${mailbox}.`);
      }

      setEmails(data.emails);
      setTotalEmails(data.total);
      if (data.emails.length > 0) {
        setSelectedMailId(data.emails[0].id);
      } else {
        setSelectedMailId(null);
      }
    } catch (e: any) {
      showError(e.message || "An unknown error occurred.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleLogin = async (values: FormValues) => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/mail/list", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          host: values.imapHost,
          port: values.imapPort,
          username: values.username,
          password: values.password,
          mailbox: "INBOX",
          page: 1,
          searchQuery: "",
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to connect to mail server.");
      }

      setAccount(values);
      setEmails(data.emails);
      setTotalEmails(data.total);
      setCurrentPage(1);
      if (data.emails.length > 0) {
        setSelectedMailId(data.emails[0].id);
      } else {
        setSelectedMailId(null);
      }
    } catch (e: any) {
      setError(e.message || "An unknown error occurred.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleSelectMailbox = (mailbox: string) => {
    if (account) {
      setSelectedMailbox(mailbox);
      setCurrentPage(1);
      fetchEmails(account, mailbox, 1);
    }
  };

  const handleMarkAsRead = async (mailId: string) => {
    if (!account) return;

    setEmails(prevEmails =>
      prevEmails.map(email =>
        email.id === mailId ? { ...email, seen: true } : email
      )
    );

    try {
      await fetch('/api/mail/mark-as-read', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          host: account.imapHost,
          port: account.imapPort,
          username: account.username,
          password: account.password,
          mailbox: selectedMailbox,
          uid: mailId,
        }),
      });
    } catch (e) {
      console.error("Failed to mark as read on server", e);
      setEmails(prevEmails =>
        prevEmails.map(email =>
          email.id === mailId ? { ...email, seen: false } : email
        )
      );
    }
  };

  const handleMarkAsImportant = async (mailId: string, isImportant: boolean) => {
    if (!account) return;

    const originalEmails = [...emails];
    setEmails(prevEmails =>
      prevEmails.map(email =>
        email.id === mailId ? { ...email, important: isImportant } : email
      )
    );

    try {
      const response = await fetch('/api/mail/mark-as-important', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          host: account.imapHost,
          port: account.imapPort,
          username: account.username,
          password: account.password,
          mailbox: selectedMailbox,
          uid: mailId,
          isImportant: isImportant,
        }),
      });
      if (!response.ok) throw new Error("Failed to update importance");
    } catch (e) {
      console.error("Failed to mark as important on server", e);
      showError("Failed to update importance.");
      setEmails(originalEmails);
    }
  };

  const handleSelectMail = (id: string) => {
    const mail = emails.find((m) => m.id === id);
    if (!mail) return;

    if (selectedMailbox === 'INBOX.Drafts') {
      setComposeInitialValues({
        to: mail.to?.map(t => t.address).join(', '),
        cc: mail.cc?.map(t => t.address).join(', '),
        bcc: mail.bcc?.map(t => t.address).join(', '),
        subject: mail.subject,
        body: mail.text,
      });
      setIsComposeOpen(true);
    } else {
      if (!mail.seen) {
        handleMarkAsRead(id);
      }
    }
    setSelectedMailId(id);
  };

  const handleSendMail = async (values: ComposeFormValues, attachments: File[]) => {
    if (!account) return;
    setIsSending(true);
    try {
      const formData = new FormData();
      formData.append('smtpHost', account.smtpHost);
      formData.append('smtpPort', String(account.smtpPort));
      formData.append('username', account.username);
      formData.append('password', account.password);
      formData.append('to', values.to);
      formData.append('cc', values.cc || '');
      formData.append('bcc', values.bcc || '');
      formData.append('subject', values.subject);
      formData.append('text', values.body);
      attachments.forEach(file => {
        formData.append('attachments', file);
      });

      const response = await fetch("/api/mail/send", {
        method: "POST",
        body: formData,
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || "Failed to send email.");
      }
      showSuccess("Email sent successfully!");
      setIsComposeOpen(false);
      handleSelectMailbox("INBOX.Sent");
    } catch (e: any) {
      showError(e.message || "An unknown error occurred.");
    } finally {
      setIsSending(false);
    }
  };

  const handleSaveDraft = async (values: ComposeFormValues) => {
    if (!account) return;
    setIsSavingDraft(true);
    try {
      const response = await fetch("/api/mail/save-draft", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          host: account.imapHost,
          port: account.imapPort,
          username: account.username,
          password: account.password,
          ...values,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || "Failed to save draft.");
      }
      showSuccess("Draft saved successfully!");
      setIsComposeOpen(false);
      handleSelectMailbox("INBOX.Drafts");
    } catch (e: any) {
      showError(e.message || "An unknown error occurred.");
    } finally {
      setIsSavingDraft(false);
    }
  };

  const handleDeleteMail = async () => {
    if (!account || !selectedMail) return;
    const toastId = showLoading("Deleting email...");
    try {
      const response = await fetch("/api/mail/delete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          host: account.imapHost,
          port: account.imapPort,
          username: account.username,
          password: account.password,
          mailbox: selectedMailbox,
          uid: selectedMail.id,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || "Failed to delete email.");
      }
      showSuccess("Email deleted.");
      
      fetchEmails(account, selectedMailbox, currentPage);

    } catch (e: any) {
      showError(e.message || "An unknown error occurred.");
    } finally {
      if(toastId) dismissToast(toastId);
    }
  };

  const handleDownloadAttachment = async (attachment: Attachment) => {
    if (!account || !selectedMail) return;
    const toastId = showLoading(`Downloading ${attachment.filename}...`);
    try {
      const response = await fetch('/api/mail/attachment', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          host: account.imapHost,
          port: account.imapPort,
          username: account.username,
          password: account.password,
          mailbox: selectedMailbox,
          uid: selectedMail.id,
          attachmentId: attachment.id,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to download attachment.');
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = attachment.filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
      showSuccess(`${attachment.filename} downloaded.`);
    } catch (e: any) {
      showError(e.message || 'An unknown error occurred.');
    } finally {
      if(toastId) dismissToast(toastId);
    }
  };

  const handleReply = () => {
    if (!selectedMail) return;
    const replySubject = selectedMail.subject.startsWith("Re: ") ? selectedMail.subject : `Re: ${selectedMail.subject}`;
    const replyBody = `\n\n\n--- On ${new Date(selectedMail.date).toLocaleString()}, ${selectedMail.from.name || selectedMail.from.address} wrote: ---\n>${selectedMail.text.split('\n').join('\n> ')}`;
    
    const replyToAddress = selectedMail.replyTo?.[0]?.address || selectedMail.from.address;

    setComposeInitialValues({
        to: replyToAddress,
        subject: replySubject,
        body: replyBody,
    });
    setIsComposeOpen(true);
  };

  const handleReplyAll = () => {
    if (!selectedMail || !account) return;

    const replySubject = selectedMail.subject.startsWith("Re: ") ? selectedMail.subject : `Re: ${selectedMail.subject}`;
    const replyBody = `\n\n\n--- On ${new Date(selectedMail.date).toLocaleString()}, ${selectedMail.from.name || selectedMail.from.address} wrote: ---\n>${selectedMail.text.split('\n').join('\n> ')}`;
    
    const replyToAddress = selectedMail.replyTo?.[0]?.address || selectedMail.from.address;

    const allRecipients = [
      ...(selectedMail.to || []),
      ...(selectedMail.cc || []),
    ];

    const ccAddresses = allRecipients
      .map(r => r.address)
      .filter(address => 
        address && 
        address.toLowerCase() !== account.username.toLowerCase() && 
        address.toLowerCase() !== replyToAddress.toLowerCase()
      );
    
    const uniqueCcAddresses = [...new Set(ccAddresses)];

    setComposeInitialValues({
        to: replyToAddress,
        cc: uniqueCcAddresses.join(', '),
        subject: replySubject,
        body: replyBody,
    });
    setIsComposeOpen(true);
  };

  const handleForward = () => {
    if (!selectedMail) return;
    const forwardSubject = selectedMail.subject.startsWith("Fwd: ") ? selectedMail.subject : `Fwd: ${selectedMail.subject}`;
    const forwardBody = `\n\n\n---------- Forwarded message ---------\nFrom: ${selectedMail.from.name} <${selectedMail.from.address}>\nDate: ${new Date(selectedMail.date).toLocaleString()}\nSubject: ${selectedMail.subject}\nTo: ${selectedMail.to.map(t => t.address).join(', ')}\n\n${selectedMail.text}`;
    
    setComposeInitialValues({
        subject: forwardSubject,
        body: forwardBody,
    });
    setIsComposeOpen(true);
  };

  const handleLogout = () => {
    setAccount(null);
    setEmails([]);
    setSelectedMailId(null);
    setError(null);
  };

  const handleNextPage = () => {
    if (account && (currentPage * 10 < totalEmails)) {
      const nextPage = currentPage + 1;
      setCurrentPage(nextPage);
      fetchEmails(account, selectedMailbox, nextPage);
    }
  };

  const handlePrevPage = () => {
    if (account && currentPage > 1) {
      const prevPage = currentPage - 1;
      setCurrentPage(prevPage);
      fetchEmails(account, selectedMailbox, prevPage);
    }
  };

  if (!account) {
    return <LoginForm onSubmit={handleLogin} isLoading={isLoading} error={error} />;
  }

  return (
    <div className="h-screen overflow-hidden">
      <ResizablePanelGroup direction="horizontal" className="min-h-screen max-h-screen items-stretch">
        <ResizablePanel defaultSize={15} minSize={15} maxSize={20}>
          <MailNav
            onLogout={handleLogout}
            onCompose={() => setIsComposeOpen(true)}
            onSelectMailbox={handleSelectMailbox}
            selectedMailbox={selectedMailbox}
          />
        </ResizablePanel>
        <ResizableHandle withHandle />
        <ResizablePanel defaultSize={30} minSize={25}>
          {isLoading ? (
            <div className="flex items-center justify-center h-full">Loading emails...</div>
          ) : (
            <div className="flex flex-col h-full">
              <div className="flex-1 overflow-hidden">
                <MailList items={emails} selectedMailId={selectedMailId} onSelectMail={handleSelectMail} onToggleImportant={handleMarkAsImportant} />
              </div>
              <PaginationControls
                currentPage={currentPage}
                totalEmails={totalEmails}
                onNextPage={handleNextPage}
                onPrevPage={handlePrevPage}
              />
            </div>
          )}
        </ResizablePanel>
        <ResizableHandle withHandle />
        <ResizablePanel defaultSize={55}>
          <MailDisplay mail={selectedMail} onDownloadAttachment={handleDownloadAttachment} onDelete={handleDeleteMail} onReply={handleReply} onReplyAll={handleReplyAll} onForward={handleForward} onToggleImportant={handleMarkAsImportant} />
        </ResizablePanel>
      </ResizablePanelGroup>
      <ComposeMail
        isOpen={isComposeOpen}
        onOpenChange={(isOpen) => {
          setIsComposeOpen(isOpen);
          if (!isOpen) {
            setComposeInitialValues(undefined);
          }
        }}
        onSend={handleSendMail}
        isSending={isSending}
        onSaveDraft={handleSaveDraft}
        isSavingDraft={isSavingDraft}
        initialValues={composeInitialValues}
      />
    </div>
  );
}