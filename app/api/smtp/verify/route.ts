import { NextRequest, NextResponse } from "next/server";
import nodemailer from "nodemailer";
import { z } from "zod";

const BodySchema = z.object({
  host: z.string().trim().min(1, "host required"),
  port: z.number().int().min(1).max(65535),
  security: z.enum(["ssl", "starttls"]),
  username: z.string().trim().min(1, "username required"),
  password: z.string().min(1, "password required"),
});

export async function POST(req: NextRequest) {
  try {
    const json = await req.json();
    const body = BodySchema.parse(json);

    const isSSL = body.security === "ssl";
    const transporter = nodemailer.createTransport({
      host: body.host,
      port: body.port,
      secure: isSSL,
      auth: { user: body.username, pass: body.password },
      requireTLS: !isSSL,
      connectionTimeout: 8000,
      greetingTimeout: 8000,
      socketTimeout: 10000,
    });

    await transporter.verify();
    return NextResponse.json({ ok: true });
  } catch (err: any) {
    // Zod validation errors -> 400 with details
    if (err?.issues) {
      return NextResponse.json(
        { ok: false, reason: "invalid-body", issues: err.issues },
        { status: 400 }
      );
    }

    const msg = String(err?.message ?? "Unknown error");
    let reason: string = "unreachable";
    if (/Invalid login|AUTH/i.test(msg)) reason = "invalid-credentials";
    else if (/self signed certificate|certificate|TLS/i.test(msg)) reason = "tls-error";
    else if (/unsupported protocol/i.test(msg)) reason = "security-mismatch";
    else if (/ENOTFOUND|ECONNREFUSED|ETIMEDOUT|EHOSTUNREACH/i.test(msg)) reason = "unreachable";

    return NextResponse.json({ ok: false, reason, message: msg }, { status: 400 });
  }
}