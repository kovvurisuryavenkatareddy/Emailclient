import { NextRequest, NextResponse } from "next/server";
import imaps from "imap-simple";
import { simpleParser } from "mailparser";
import { z } from "zod";
import { Writable } from "stream";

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
        authTimeout: 8000,
        tlsOptions: {
          rejectUnauthorized: false,
        },
      },
    };

    connection = await imaps.connect(config);
    await connection.openBox("INBOX");

    const results = await connection.search(["ALL"], { struct: true });
    const uids = results.map((res) => res.attributes.uid).slice(-25).reverse();

    if (uids.length === 0) {
      if (connection) connection.end();
      return NextResponse.json([]);
    }

    const messages = await connection.fetch(uids, { bodies: [""] });

    const mails = await Promise.all(
      messages.map(async (item) => {
        const rawEmailPart = item.parts.find((part) => part.which === "");
        if (!rawEmailPart || !rawEmailPart.body) return null;

        // The body can be a stream or a string/buffer
        const rawEmail = typeof rawEmailPart.body === 'string' 
          ? rawEmailPart.body 
          : await streamToBuffer(rawEmailPart.body as NodeJS.ReadableStream);

        const parsed = await simpleParser(rawEmail);
        return {
          id: item.attributes.uid.toString(),
          from: {
            name: parsed.from?.value[0]?.name || "",
            address: parsed.from?.value[0]?.address || "",
          },
          to: parsed.to?.value.map((t) => ({ name: t.name || "", address: t.address || "" })) || [],
          subject: parsed.subject || "",
          date: parsed.date?.toISOString() || new Date().toISOString(),
          text: parsed.text || "",
          html: typeof parsed.html === "string" ? parsed.html : "",
        };
      })
    );

    const filteredMails = mails.filter((m) => m !== null);

    if (connection) {
      connection.end();
    }

    return NextResponse.json(filteredMails);
  } catch (err: any) {
    if (connection) {
      connection.end();
    }
    if (err?.issues) {
      return NextResponse.json(
        { ok: false, reason: "invalid-body", issues: err.issues },
        { status: 400 }
      );
    }

    const msg = String(err?.message ?? "Unknown error");
    let reason: string = "connection-failed";
    if (/invalid credentials/i.test(msg)) reason = "invalid-credentials";

    return NextResponse.json({ ok: false, reason, message: msg }, { status: 400 });
  }
}