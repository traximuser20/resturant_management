import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import nodemailer from 'nodemailer';
import type { Transporter } from 'nodemailer';

export interface OutgoingEmail {
  to: string;
  subject: string;
  html: string;
  text: string;
}

@Injectable()
export class NotificationsEmailService {
  private readonly logger = new Logger(NotificationsEmailService.name);
  private readonly from: string;
  private readonly transporter: Transporter;

  constructor(private readonly config: ConfigService) {
    this.from = this.config.get<string>('SMTP_FROM') || 'no-reply@local';
    const host = this.config.get<string>('SMTP_HOST');
    this.transporter = host
      ? nodemailer.createTransport({
          host,
          port: Number(this.config.get('SMTP_PORT') ?? 587),
          auth: this.config.get('SMTP_USER')
            ? {
                user: this.config.get<string>('SMTP_USER'),
                pass: this.config.get<string>('SMTP_PASS') ?? undefined,
              }
            : undefined,
        })
      : nodemailer.createTransport({ jsonTransport: true });
  }

  async send(message: OutgoingEmail): Promise<void> {
    if (!message.to) return;
    const info = await this.transporter.sendMail({ from: this.from, ...message });
    this.logger.log(`Notification email sent to ${message.to} (${info.messageId ?? 'ok'})`);
  }
}
