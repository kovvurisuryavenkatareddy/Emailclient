import { NextRequest, NextResponse } from "next/server";
import imaps from "imap-simple";
import { z } from "zod";

export const maxDuration = 30;

const BodySchema = z.object({
  host: z.string().trim().min(1),
  port: z.number().int().min(1),
  username: z.string().trim().min(1),
  password: z.string().min(1),
  to: z.string(),
  cc: z.string().optional(),
  bcc: z.string().optional(),
  replyTo: z.string().optional(),
  followUpTo: z.string().optional(),
  subject: z.string(),
  body: z.string(),
});

function buildMail(from: string, body: z.infer<typeof BodySchema>) {
  const headers = [
    `From: ${from}`,
    `To: ${body.to}`,
    `Subject: ${body.subject}`,
    `Date: ${new Date().toUTCString()}`,
  ];
  if (body.cc) headers.push(`Cc: ${body.cc}`);
  if (body.bcc) headers.push(`Bcc: ${body.bcc}`);
  if (body.replyTo) headers.push(`Reply-To: ${body.replyTo}`);
  if (body.followUpTo) headers.push(`Follow-Up-To: ${body.followUpTo}`);
  
  headers.push('Content-Type: text/plain; charset=utf-8');
  headers.push(''); // empty line separates headers from body
  headers.push(body.body);

  return headers.join('\r\n');
}

export async function POST(req: NextRequest) {
  let connection: imaps.ImapSimple | null = null;
  try {
    const json = await req.json();
    const body = BodySchema.parse(json);

    const config = {
      imap: {
        user: body.username,
        password: body.password,
        host: body.host,
        port: body.port,
        tls: true,
        authTimeout: 30000,
        tlsOptions: { rejectUnauthorized: false },
      },
    };

    const rawMail = buildMail(body.username, body);

    connection = await imaps.connect(config);
    await connection.append(rawMail, { mailbox: 'INBOX.Drafts' });
    
    return NextResponse.json({ ok: true, message: "Draft saved successfully" });
  } catch (err: any) {
    if (err?.issues) {
      return NextResponse.json({ reason: "invalid-body", issues: err.issues }, { status: 400 });
    }
    const msg = String(err?.message ?? "Unknown error");
    return NextResponse.json({ message: msg }, { status: 500 });
  } finally {
    if (connection) {
      connection.end();
    }
  }
}