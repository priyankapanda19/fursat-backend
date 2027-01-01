import { Injectable, Logger } from '@nestjs/common';
import { getEnv } from '../config/env';

export const MAILER = Symbol('MAILER');

export interface Mail {
  to: string;
  subject: string;
  text: string;
}

export interface Mailer {
  send(mail: Mail): Promise<void>;
}

// Development only: writes the mail to the console. Email links contain one-time tokens,
// so this refuses to run in production. Replace with Resend (or Brevo) before deploying.
@Injectable()
export class ConsoleMailer implements Mailer {
  private readonly logger = new Logger('Mail');

  async send(mail: Mail): Promise<void> {
    if (getEnv().NODE_ENV === 'production') {
      throw new Error('No email provider is configured for production.');
    }
    this.logger.log(`To ${mail.to}: ${mail.subject}\n${mail.text}`);
  }
}
