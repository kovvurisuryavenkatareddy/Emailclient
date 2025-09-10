import { NextRequest, NextResponse } from "next/server";
import nodemailer from "nodemailer";
import { z } from "zod";

export const maxDuration = 30;

const BodySchema = z.object({
  smtpHost: z.string().trim().min(1),
  smtpPort: z.number().int().min(1),
  username: z.string().trim().min(1),
  password: z.string().min(1),
  to: z.string().email(),
  subject: z.string(),
  text: z.string(),
});

export async function POST(req: NextRequest) {
  try {
    const json = await req.json();
    const body = BodySchema.parse(json);

    const transporter = nodemailer.createTransport({
      host: body.smtpHost,
      port: body.smtpPort,
      secure: body.smtpPort === 465, // true for 465, false for other ports
      auth: {
        user: body.username,
        pass: body.password,
      },
      connectionTimeout: 30000,
      greetingTimeout: 30000,
      socketTimeout: 30000,
      tls: {
        rejectUnauthorized: false,
      },
    });

    await transporter.verify(); // Verify connection configuration

    const mailOptions = {
      from: `"${body.username}" <${body.username}>`,
      to: body.to,
      subject: body.subject,
      text: body.text,
    };

    await transporter.sendMail(mailOptions);

    return NextResponse.json({ ok: true, message: "Email sent successfully" });
  } catch (err: any) {
    if (err?.issues) {
      return NextResponse.json(
        { ok: false, reason: "invalid-body", issues: err.issues },
        { status: 400 }
      );
    }
    
    const msg = String(err?.message ?? "Unknown error");
    return NextResponse.json({ ok: false, message: msg }, { status: 500 });
  }
}