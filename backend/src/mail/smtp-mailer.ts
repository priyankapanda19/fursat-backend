import { Injectable } from '@nestjs/common';
import * as nodemailer from 'nodemailer';
import { getEnv } from '../config/env';
import { Mail, Mailer } from './mailer';

// Open-source path: any SMTP server (Postfix, Mailpit for local testing, or another self-hosted server).
@Injectable()
export class SmtpMailer implements Mailer {
  private readonly transport = nodemailer.createTransport(getEnv().SMTP_URL);

  async send(mail: Mail): Promise<void> {
    await this.transport.sendMail({
      from: getEnv().MAIL_FROM,
      to: mail.to,
      subject: mail.subject,
      text: mail.text,
    });
  }
}
