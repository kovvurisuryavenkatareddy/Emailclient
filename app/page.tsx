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
import { MailNav } from "@/components/mail/mail-nav";
import { ComposeMail, ComposeFormValues } from "@/components/mail/compose-mail";
import { showSuccess, showError } from "@/utils/toast";

const formSchema = z.object({
  smtpHost: z.string().min(1, "SMTP Host is required"),
  smtpPort: z.coerce.number().default(465),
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
      smtpHost: "smtp.hostinger.com",
      smtpPort: 465,
      username: "",
      password: "",
    },
  });

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>Connect to SMTP Server</CardTitle>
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
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isComposeOpen, setIsComposeOpen] = useState(false);
  const [isSending, setIsSending] = useState(false);

  const onSubmit = async (values: FormValues) => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/mail/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          smtpHost: values.smtpHost,
          smtpPort: values.smtpPort,
          username: values.username,
          password: values.password,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to connect to SMTP server.");
      }

      setAccount(values);
    } catch (e: any) {
      setError(e.message || "An unknown error occurred.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleSendMail = async (values: ComposeFormValues) => {
    if (!account) return;
    setIsSending(true);
    try {
      const response = await fetch("/api/mail/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          smtpHost: account.smtpHost,
          smtpPort: account.smtpPort,
          username: account.username,
          password: account.password,
          to: values.to,
          subject: values.subject,
          text: values.body,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || "Failed to send email.");
      }
      showSuccess("Email sent successfully!");
      setIsComposeOpen(false);
    } catch (e: any) {
      showError(e.message || "An unknown error occurred.");
    } finally {
      setIsSending(false);
    }
  };

  const handleLogout = () => {
    setAccount(null);
    setError(null);
  };

  if (!account) {
    return <LoginForm onSubmit={onSubmit} isLoading={isLoading} error={error} />;
  }

  return (
    <div className="h-screen flex">
      <div className="w-64 border-r">
        <MailNav onLogout={handleLogout} onCompose={() => setIsComposeOpen(true)} />
      </div>
      <div className="flex-1 flex items-center justify-center bg-muted/20">
        <div className="text-center">
          <h1 className="text-2xl font-semibold">SMTP Mail Sender</h1>
          <p className="text-muted-foreground">
            You are connected. Click "Compose" to send an email.
          </p>
        </div>
      </div>
      <ComposeMail
        isOpen={isComposeOpen}
        onOpenChange={setIsComposeOpen}
        onSend={handleSendMail}
        isSending={isSending}
      />
    </div>
  );
}