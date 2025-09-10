import { NextResponse } from "next/server";
import nodemailer from "nodemailer";
import { z } from "zod";

const smtpSchema = z.object({
  host: z.string().min(1),
  port: z.number().min(1).max(65535),
  security: z.enum(["ssl", "starttls"]),
  username: z.string().min(1),
  password: z.string().min(1),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const validation = smtpSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json({ ok: false, reason: "validation-error", message: "Invalid input." }, { status: 400 });
    }

    const { host, port, security, username, password } = validation.data;

    const transporter = nodemailer.createTransport({
      host,
      port,
      secure: security === "ssl",
      auth: {
        user: username,
        pass: password,
      },
      requireTLS: security === "starttls",
      connectionTimeout: 10000, // 10 seconds
      greetingTimeout: 10000,
      socketTimeout: 10000,
    });

    await transporter.verify();

    return NextResponse.json({ ok: true });
  } catch (error: any) {
    let reason = "unreachable";
    let message = "Server unreachable. Check host, port, or network.";

    if (error.code === "EAUTH" || error.code === "ELOGIN") {
      reason = "invalid-credentials";
      message = "Invalid username or password.";
    } else if (error.code && error.code.includes("TLS") || error.message.includes("certificate")) {
      reason = "tls-error";
      message = "TLS/Certificate error. Check SSL vs STARTTLS or the server certificate.";
    } else if (error.code === "ECONNECTION" || error.code === "ETIMEDOUT") {
      reason = "unreachable";
      message = "Server unreachable. Check host, port, or network.";
    }
    
    // Do not log the full error in production to avoid leaking sensitive info
    console.error(`SMTP verification failed with reason: ${reason}`);

    return NextResponse.json({ ok: false, reason, message }, { status: 400 });
  }
}