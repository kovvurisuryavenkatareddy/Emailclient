import { NextRequest, NextResponse } from "next/server";
import nodemailer from "nodemailer";
import { z } from "zod";

export const maxDuration = 60; // Increase duration for attachments

const BodySchema = z.object({
  smtpHost: z.string().trim().min(1),
  smtpPort: z.coerce.number().int().min(1),
  username: z.string().trim().min(1),
  password: z.string().min(1),
  to: z.string().min(1, "To field is required").refine(val => val.split(',').every(email => z.string().email().safeParse(email.trim()).success), { message: "One or more 'To' emails are invalid" }),
  cc: z.string().optional().refine(val => !val || val.split(',').every(email => z.string().email().safeParse(email.trim()).success), { message: "One or more 'Cc' emails are invalid" }),
  bcc: z.string().optional().refine(val => !val || val.split(',').every(email => z.string().email().safeParse(email.trim()).success), { message: "One or more 'Bcc' emails are invalid" }),
  replyTo: z.string().optional().refine(val => !val || z.string().email().safeParse(val.trim()).success, { message: "Invalid Reply-To email" }),
  followUpTo: z.string().optional().refine(val => !val || val.split(',').every(email => z.string().email().safeParse(email.trim()).success), { message: "One or more 'Follow-Up-To' emails are invalid" }),
  subject: z.string(),
  text: z.string(),
});

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    
    const rawBody = {
      smtpHost: formData.get("smtpHost"),
      smtpPort: formData.get("smtpPort"),
      username: formData.get("username"),
      password: formData.get("password"),
      to: formData.get("to"),
      cc: formData.get("cc"),
      bcc: formData.get("bcc"),
      replyTo: formData.get("replyTo"),
      followUpTo: formData.get("followUpTo"),
      subject: formData.get("subject"),
      text: formData.get("text"),
    };

    const body = BodySchema.parse(rawBody);
    const files = formData.getAll("attachments") as File[];

    const transporter = nodemailer.createTransport({
      host: body.smtpHost,
      port: body.smtpPort,
      secure: body.smtpPort === 465,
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

    await transporter.verify();

    const attachments = await Promise.all(
      files.map(async (file) => {
        const buffer = Buffer.from(await file.arrayBuffer());
        return {
          filename: file.name,
          content: buffer,
          contentType: file.type,
        };
      })
    );

    const mailOptions: nodemailer.SendMailOptions = {
      from: `"${body.username}" <${body.username}>`,
      to: body.to.split(',').map(e => e.trim()).join(', '),
      cc: body.cc ? body.cc.split(',').map(e => e.trim()).join(', ') : undefined,
      bcc: body.bcc ? body.bcc.split(',').map(e => e.trim()).join(', ') : undefined,
      replyTo: body.replyTo ? body.replyTo.trim() : undefined,
      subject: body.subject,
      text: body.text,
      attachments: attachments,
      headers: body.followUpTo ? { 'Follow-Up-To': body.followUpTo.split(',').map(e => e.trim()).join(', ') } : undefined,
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