export interface Message {
  to: string;
  subject: string;
  text: string;
}

export interface Mailer {
  send(message: Message): Promise<void>;
}

/** Dev transport: writes the message, link included, to the worker log. A real provider is a follow-up. */
export class LogMailer implements Mailer {
  async send(message: Message): Promise<void> {
    console.log(`[mail] to=${message.to} subject=${message.subject}\n${message.text}`);
  }
}

export function createMailer(transport = process.env.MAIL_TRANSPORT ?? 'log'): Mailer {
  if (transport === 'log') return new LogMailer();
  throw new Error(`MAIL_TRANSPORT "${transport}" is not supported; use "log"`);
}
