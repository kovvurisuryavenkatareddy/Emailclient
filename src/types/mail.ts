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
  subject: string;
  date: string;
  text: string;
  html: string;
}