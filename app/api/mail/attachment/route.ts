import { NextRequest, NextResponse } from "next/server";
import imaps from "imap-simple";
import { simpleParser } from "mailparser";
import { z } from "zod";

export const maxDuration = 60; // Allow up to 60 seconds for attachment downloads

const BodySchema = z.object({
  host: z.string().trim().min(1),
  port: z.number().int().min(1),
  username: z.string().trim().min(1),
  password: z.string().min(1),
  mailbox: z.string().min(1),
  uid: z.string().min(1),
  attachmentId: z.string().min(1),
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
        authTimeout: 30000, // Increased auth timeout
        tlsOptions: { rejectUnauthorized: false },
      },
    };

    connection = await imaps.connect(config);
    await connection.openBox(body.mailbox);

    const fetchOptions = { bodies: [""] };
    const messages = await connection.search([["UID", body.uid]], fetchOptions);

    if (messages.length === 0) {
      return NextResponse.json({ message: "Email not found" }, { status: 404 });
    }

    const message = messages[0];
    const rawEmailPart = message.parts.find((part) => part.which === "");
    if (!rawEmailPart || !rawEmailPart.body) {
      return NextResponse.json({ message: "Email body not found" }, { status: 404 });
    }

    const parsed = await simpleParser(rawEmailPart.body);
    
    const attachment = (parsed.attachments || []).find((att, index) => {
      const currentId = att.contentId || att.cid || `${att.filename}-${index}`;
      return currentId === body.attachmentId;
    });

    if (!attachment) {
      return NextResponse.json({ message: "Attachment not found" }, { status: 404 });
    }

    const buffer = Buffer.isBuffer(attachment.content)
      ? attachment.content
      : Buffer.from(attachment.content);

    return new NextResponse(buffer, {
      headers: {
        "Content-Type": attachment.contentType,
        "Content-Disposition": `attachment; filename="${attachment.filename}"`,
      },
    });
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