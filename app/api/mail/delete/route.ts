import { NextRequest, NextResponse } from "next/server";
import imaps from "imap-simple";
import { z } from "zod";

export const maxDuration = 30;

const BodySchema = z.object({
  host: z.string().trim().min(1),
  port: z.number().int().min(1),
  username: z.string().trim().min(1),
  password: z.string().min(1),
  mailbox: z.string().min(1),
  uid: z.string().min(1),
});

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

    connection = await imaps.connect(config);
    await connection.openBox(body.mailbox);

    if (body.mailbox === "INBOX.Trash") {
      // Permanently delete from Trash
      await connection.addFlags(body.uid, '\\Deleted');
      await connection.closeBox(true); // true expunges messages with \Deleted flag
    } else {
      // Move to Trash
      await connection.moveMessage(body.uid, 'INBOX.Trash');
    }
    
    return NextResponse.json({ ok: true, message: "Email deleted successfully" });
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