import { NextRequest, NextResponse } from "next/server";
import imaps from "imap-simple";
import { simpleParser, ParsedMail, AddressObject, Address } from "mailparser";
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

// Helper to safely and recursively parse address objects from mailparser, handling groups
const parseAddresses = (addressObject: AddressObject | undefined): { name: string; address: string }[] => {
  const addresses: { name: string; address: string }[] = [];
  if (!addressObject || !addressObject.value || !Array.isArray(addressObject.value)) {
    return addresses;
  }

  const flatten = (values: (Address | undefined)[]) => {
    for (const val of values) {
      if (!val) continue;
      if (val.group && Array.isArray(val.group)) {
        flatten(val.group);
      } else if (val.address) {
        addresses.push({
          name: val.name || "",
          address: val.address,
        });
      }
    }
  };

  flatten(addressObject.value);
  return addresses;
};

const BodySchema = z.object({
  host: z.string().trim().min(1, "host required"),
  port: z.number().int().min(1).max(65535),
  username: z.string().trim().min(1, "username required"),
  password: z.string().min(1, "password required"),
  mailbox: z.string().min(1, "mailbox required"),
  page: z.number().int().min(1).default(1),
  searchQuery: z.string().optional(),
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

    let searchCriteria: any[] = ['ALL'];
    if (body.searchQuery && body.searchQuery.trim() !== '') {
      const query = body.searchQuery.trim();
      searchCriteria = [
        'OR',
        ['SUBJECT', query],
        ['OR', 
          ['FROM', query],
          ['BODY', query]
        ]
      ];
    }

    const allMessageHeaders = await connection.search(searchCriteria, { bodies: [] });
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

    const buildSearchCriteria = (uids: number[]): any[] => {
      if (uids.length === 1) {
        return [['UID', uids[0]]];
      }
      const orClauses = uids.map(uid => ['UID', uid]);
      const nestedOr = orClauses.slice(1).reduce((acc, val) => ['OR', val, acc], orClauses[0]);
      return [nestedOr];
    };

    const messages = await connection.search(buildSearchCriteria(uidsForPage), fetchOptions);

    const mails = await Promise.all(
      messages.map(async (item) => {
        try {
          const rawEmailPart = item.parts.find((part) => part.which === "");
          if (!rawEmailPart || !rawEmailPart.body) return null;

          const rawEmail =
            typeof rawEmailPart.body === "string"
              ? rawEmailPart.body
              : await streamToBuffer(rawEmailPart.body as NodeJS.ReadableStream);

          const parsed: ParsedMail = await simpleParser(rawEmail);

          const attachments = (parsed.attachments || []).map((att, index) => ({
            id: att.contentId || att.cid || `${att.filename}-${index}`,
            filename: att.filename || "untitled",
            contentType: att.contentType || "application/octet-stream",
            size: att.size || 0,
          }));

          const followUpToHeader = parsed.headers.get('follow-up-to');
          const followUpTo = typeof followUpToHeader === 'string' ? followUpToHeader : undefined;

          const fromAddress = parseAddresses(parsed.from)[0] || { name: parsed.from?.text || "", address: "" };

          return {
            id: item.attributes.uid.toString(),
            from: {
              name: fromAddress.name || fromAddress.address,
              address: fromAddress.address,
            },
            to: parseAddresses(parsed.to),
            cc: parseAddresses(parsed.cc),
            bcc: parseAddresses(parsed.bcc),
            replyTo: parseAddresses(parsed.replyTo),
            followUpTo: followUpTo,
            subject: parsed.subject || "",
            date: parsed.date?.toISOString() || new Date().toISOString(),
            text: parsed.text || "",
            html: typeof parsed.html === "string" ? parsed.html : "",
            attachments,
            seen: item.attributes.flags.includes('\\Seen'),
            important: item.attributes.flags.includes('\\Flagged'),
          };
        } catch (parseError) {
          console.error(`Failed to parse email with UID ${item.attributes.uid}:`, parseError);
          return null; // Skip this email if it fails to parse
        }
      })
    );

    const filteredMails = mails.filter((m) => m !== null);
    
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