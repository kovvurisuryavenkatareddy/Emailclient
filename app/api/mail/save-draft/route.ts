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
  subject: z.string(),
  body: z.string(),
});

function buildMail(from: string, to: string, subject: string, body: string) {
  const headers = [
    `From: ${from}`,
    `To: ${to}`,
    `Subject: ${subject}`,
    `Date: ${new Date().toUTCString()}`,
    'Content-Type: text/plain; charset=utf-8',
    '', // empty line separates headers from body
    body,
  ];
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

    const rawMail = buildMail(body.username, body.to, body.subject, body.body);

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