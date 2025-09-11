export interface Attachment {
  id: string;
  filename: string;
  contentType: string;
  size: number;
}

export interface Mail {
  id: string;
  from: {
    name: string;
    address: string;
  };
  to: {
    name: string;
    address: string;
  }[];
  cc?: {
    name: string;
    address: string;
  }[];
  bcc?: {
    name: string;
    address: string;
  }[];
  replyTo?: {
    name: string;
    address: string;
  }[];
  followUpTo?: string;
  subject: string;
  date: string;
  text: string;
  html: string;
  attachments: Attachment[];
  seen: boolean;
  important: boolean;
}