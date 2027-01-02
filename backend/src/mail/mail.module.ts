import { Module } from '@nestjs/common';
import { getEnv } from '../config/env';
import { ConsoleMailer, MAILER, Mailer } from './mailer';
import { SmtpMailer } from './smtp-mailer';

// Uses SMTP when SMTP_URL is set. Without it, development prints mail to the console and production refuses to send.
// Read the environment inside the factory, not at import time, so tests can set it first.
@Module({
  providers: [
    {
      provide: MAILER,
      useFactory: (): Mailer => (getEnv().SMTP_URL ? new SmtpMailer() : new ConsoleMailer()),
    },
  ],
  exports: [MAILER],
})
export class MailModule {}
