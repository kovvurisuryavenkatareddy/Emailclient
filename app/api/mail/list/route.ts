import { NextRequest, NextResponse } from "next/server";
import imaps from "imap-simple";
import { simpleParser } from "mailparser";
import { z } from "zod";

export const maxDuration = 30; // Increase timeout to 30 seconds

// Helper to convert stream to buffer
async function streamToBuffer(stream: NodeJS.ReadableStream): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    stream.on("data", (chunk) => chunks.push(chunk));
    stream.on("error", reject);
    stream.on("end", () => resolve(Buffer.concat(chunks)));
  });
}

const BodySchema = z.object({
  host: z.string().trim().min(1, "host required"),
  port: z.number().int().min(1).max(65535),
  username: z.string().trim().min(1, "username required"),
  password: z.string().min(1, "password required"),
  mailbox: z.string().min(1, "mailbox required"),
  page: z.number().int().min(1).default(1),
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
        tlsOptions: {
          rejectUnauthorized: false,
        },
      },
    };

    connection = await imaps.connect(config);
    await connection.openBox(body.mailbox);

    const allMessageHeaders = await connection.search(['ALL'], { bodies: [] });
    const allUids = allMessageHeaders.map(msg => msg.attributes.uid).reverse(); // Newest first
    const total = allUids.length;

    const limit = 10;
    const startIndex = (body.page - 1) * limit;
    const uidsForPage = allUids.slice(startIndex, startIndex + limit);

    if (uidsForPage.length === 0) {
      return NextResponse.json({ emails: [], total });
    }

    const fetchOptions = {
      bodies: [""],
      struct: true,
    };

    // Some IMAP servers do not correctly handle a comma-separated list of UIDs.
    // To work around this, we construct a nested OR query, which is more broadly compatible.
    // For a list of UIDs like [1, 2, 3], this creates a query like:
    // ['OR', ['UID', 3], ['OR', ['UID', 2], ['UID', 1]]]
    const buildSearchCriteria = (uids: number[]): any[] => {
      if (uids.length === 1) {
        return [['UID', uids[0]]];
      }
      const orClauses = uids.map(uid => ['UID', uid]);
      // Creates ['OR', clauseN, ['OR', clauseN-1, ... ['OR', clause2, clause1]...]]
      const nestedOr = orClauses.slice(1).reduce((acc, val) => ['OR', val, acc], orClauses[0]);
      return [nestedOr];
    };

    const searchCriteria = buildSearchCriteria(uidsForPage);
    const messages = await connection.search(searchCriteria, fetchOptions);

    const mails = await Promise.all(
      messages.map(async (item) => {
        const rawEmailPart = item.parts.find((part) => part.which === "");
        if (!rawEmailPart || !rawEmailPart.body) return null;

        const rawEmail =
          typeof rawEmailPart.body === "string"
            ? rawEmailPart.body
            : await streamToBuffer(rawEmailPart.body as NodeJS.ReadableStream);

        const parsed = await simpleParser(rawEmail);

        const attachments = (parsed.attachments || []).map((att, index) => ({
          id: att.contentId || att.cid || `${att.filename}-${index}`,
          filename: att.filename || "untitled",
          contentType: att.contentType || "application/octet-stream",
          size: att.size || 0,
        }));

        const followUpToHeader = parsed.headers.get('follow-up-to');
        const followUpTo = typeof followUpToHeader === 'string' ? followUpToHeader : undefined;

        return {
          id: item.attributes.uid.toString(),
          from: {
            name: parsed.from?.value[0]?.name || "",
            address: parsed.from?.value[0]?.address || "",
          },
          to:
            parsed.to?.value.map((t) => ({
              name: t.name || "",
              address: t.address || "",
            })) || [],
          cc:
            parsed.cc?.value.map((t) => ({
              name: t.name || "",
              address: t.address || "",
            })) || [],
          bcc:
            parsed.bcc?.value.map((t) => ({
              name: t.name || "",
              address: t.address || "",
            })) || [],
          replyTo:
            parsed.replyTo?.value.map((t) => ({
              name: t.name || "",
              address: t.address || "",
            })) || [],
          followUpTo: followUpTo,
          subject: parsed.subject || "",
          date: parsed.date?.toISOString() || new Date().toISOString(),
          text: parsed.text || "",
          html: typeof parsed.html === "string" ? parsed.html : "",
          attachments,
          seen: item.attributes.flags.includes('\\Seen'),
        };
      })
    );

    const filteredMails = mails.filter((m) => m !== null);
    
    // Sort final results by date descending to ensure newest are first.
    filteredMails.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

    return NextResponse.json({ emails: filteredMails, total });
  } catch (err: any) {
    if (err?.issues) {
      return NextResponse.json(
        { ok: false, reason: "invalid-body", issues: err.issues },
        { status: 400 }
      );
    }

    const msg = String(err?.message ?? "Unknown error");
    let reason: string = "connection-failed";
    if (/invalid credentials/i.test(msg)) reason = "invalid-credentials";

    return NextResponse.json(
      { ok: false, reason, message: msg },
      { status: 400 }
    );
  } finally {
    if (connection) {
      connection.end();
    }
  }
}