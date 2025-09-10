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
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Checkbox } from "@/components/ui/checkbox";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { AlertCircle } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

const formSchema = z.object({
  host: z.string().min(1, "Host is required"),
  port: z.coerce.number().min(1, "Port is required").max(65535, "Port must be between 1 and 65535"),
  security: z.enum(["ssl", "starttls"], { required_error: "Security option is required" }),
  username: z.string().min(1, "Username is required"),
  password: z.string().min(1, "Password is required"),
  remember: z.boolean().default(false),
});

type FormValues = z.infer<typeof formSchema>;

export default function IndexPage() {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      host: "",
      port: undefined,
      username: "",
      password: "",
      remember: false,
    },
  });

  useEffect(() => {
    const rememberedHost = localStorage.getItem("smtp_host");
    const rememberedUsername = localStorage.getItem("smtp_username");
    if (rememberedHost && rememberedUsername) {
      form.setValue("host", rememberedHost);
      form.setValue("username", rememberedUsername);
      form.setValue("remember", true);
    }
  }, [form]);

  const security = form.watch("security");
  useEffect(() => {
    const currentPort = form.getValues("port");
    if (security === "ssl" && (!currentPort || currentPort === 587)) {
      form.setValue("port", 465);
    } else if (security === "starttls" && (!currentPort || currentPort === 465)) {
      form.setValue("port", 587);
    }
  }, [security, form]);

  const onSubmit = async (values: FormValues) => {
    setIsLoading(true);
    setError(null);

    if (values.remember) {
      localStorage.setItem("smtp_host", values.host);
      localStorage.setItem("smtp_username", values.username);
    } else {
      localStorage.removeItem("smtp_host");
      localStorage.removeItem("smtp_username");
    }

    try {
      const response = await fetch("/api/smtp/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          host: values.host.trim(),
          port: values.port, // react-hook-form with Zod coercion provides a number
          security: values.security,
          username: values.username.trim(),
          password: values.password,
        }),
      });

      const data = await response.json();

      if (response.ok && data.ok) {
        router.push(`/success?host=${encodeURIComponent(values.host)}`);
      } else {
        if (data?.issues?.length) {
          setError(
            "Invalid form: " +
            data.issues.map((i: any) => `${i.path?.join(".")}: ${i.message}`).join(", ")
          );
        } else {
          const friendlyMessage = {
            "invalid-credentials": "Invalid username or password.",
            "tls-error": "TLS/Certificate error. Check SSL vs STARTTLS or the server certificate.",
            "security-mismatch": "Security/port mismatch. Try SSL:465 or STARTTLS:587.",
          }[data?.reason] || "Server unreachable or bad request. Check host and port.";
          setError(friendlyMessage);
        }
      }
    } catch (e) {
      setError("Network error. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleReset = () => {
    form.reset({
      host: "",
      port: undefined,
      username: "",
      password: "",
      remember: false,
      security: undefined,
    });
    setError(null);
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>SMTP Connection Tester</CardTitle>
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
              <FormField
                control={form.control}
                name="host"
                render={({ field }) => (
                  <FormItem>
                    <label htmlFor="host">SMTP Host</label>
                    <FormControl>
                      <Input id="host" placeholder="smtp.example.com" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="port"
                  render={({ field }) => (
                    <FormItem>
                      <label htmlFor="port">Port</label>
                      <FormControl>
                        <Input id="port" type="number" placeholder="465" {...field} value={field.value ?? ''} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="security"
                  render={({ field }) => (
                    <FormItem className="space-y-3">
                       <label>Security</label>
                      <FormControl>
                        <RadioGroup
                          onValueChange={field.onChange}
                          value={field.value ?? ''}
                          className="flex items-center space-x-4 pt-2"
                        >
                          <FormItem className="flex items-center space-x-2 space-y-0">
                            <FormControl>
                              <RadioGroupItem value="ssl" id="ssl" />
                            </FormControl>
                            <label htmlFor="ssl" className="font-normal">SSL</label>
                          </FormItem>
                          <FormItem className="flex items-center space-x-2 space-y-0">
                            <FormControl>
                              <RadioGroupItem value="starttls" id="starttls" />
                            </FormControl>
                            <label htmlFor="starttls" className="font-normal">STARTTLS</label>
                          </FormItem>
                        </RadioGroup>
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
                    <label htmlFor="username">Username</label>
                    <FormControl>
                      <Input id="username" placeholder="user@example.com" {...field} />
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
                    <label htmlFor="password">Password</label>
                    <FormControl>
                      <Input id="password" type="password" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="remember"
                render={({ field }) => (
                  <FormItem className="flex flex-row items-start space-x-3 space-y-0">
                    <FormControl>
                      <Checkbox
                        checked={field.value}
                        onCheckedChange={field.onChange}
                        id="remember"
                      />
                    </FormControl>
                    <div className="space-y-1 leading-none">
                      <label htmlFor="remember">
                        Remember host & username
                      </label>
                    </div>
                  </FormItem>
                )}
              />
              <div className="flex items-center justify-between">
                <Button type="submit" disabled={isLoading || !form.formState.isValid}>
                  {isLoading ? "Connecting..." : "Connect"}
                </Button>
                <Button type="button" variant="link" onClick={handleReset}>
                  Reset
                </Button>
              </div>
            </form>
          </Form>
        </CardContent>
      </Card>
    </div>
  );
}