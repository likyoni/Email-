import { ImapFlow } from 'imapflow';
import { google } from 'googleapis';
import { storage } from '../storage';
import type { InsertEmail } from '@shared/schema';

export interface EmailConfig {
  type: 'gmail' | 'imap';
  credentials?: any;
  host?: string;
  port?: number;
  secure?: boolean;
  username?: string;
  password?: string;
}

export class EmailService {
  private async connectGmail(credentials: any) {
    const oauth2Client = new google.auth.OAuth2(
      process.env.GMAIL_CLIENT_ID,
      process.env.GMAIL_CLIENT_SECRET,
      process.env.GMAIL_REDIRECT_URI
    );

    oauth2Client.setCredentials(credentials);
    return google.gmail({ version: 'v1', auth: oauth2Client });
  }

  private async connectIMAP(config: EmailConfig) {
    const client = new ImapFlow({
      host: config.host!,
      port: config.port || 993,
      secure: config.secure !== false,
      auth: {
        user: config.username!,
        pass: config.password!,
      },
    });

    await client.connect();
    return client;
  }

  private isSupportEmail(subject: string): boolean {
    const keywords = ['support', 'query', 'request', 'help'];
    const lowerSubject = subject.toLowerCase();
    return keywords.some(keyword => lowerSubject.includes(keyword));
  }

  async fetchEmails(userId: string, config: EmailConfig): Promise<InsertEmail[]> {
    const emails: InsertEmail[] = [];

    try {
      if (config.type === 'gmail') {
        const gmail = await this.connectGmail(config.credentials);
        
        // Search for support-related emails from the last 24 hours
        const oneDayAgo = new Date();
        oneDayAgo.setDate(oneDayAgo.getDate() - 1);
        const query = `after:${Math.floor(oneDayAgo.getTime() / 1000)} (subject:support OR subject:query OR subject:request OR subject:help)`;
        
        const response = await gmail.users.messages.list({
          userId: 'me',
          q: query,
        });

        if (response.data.messages) {
          for (const message of response.data.messages) {
            try {
              const email = await gmail.users.messages.get({
                userId: 'me',
                id: message.id!,
              });

              const headers = email.data.payload?.headers || [];
              const subject = headers.find(h => h.name === 'Subject')?.value || '';
              const from = headers.find(h => h.name === 'From')?.value || '';
              const date = headers.find(h => h.name === 'Date')?.value || '';

              let body = '';
              if (email.data.payload?.body?.data) {
                body = Buffer.from(email.data.payload.body.data, 'base64').toString();
              } else if (email.data.payload?.parts) {
                const textPart = email.data.payload.parts.find(part => part.mimeType === 'text/plain');
                if (textPart?.body?.data) {
                  body = Buffer.from(textPart.body.data, 'base64').toString();
                }
              }

              if (this.isSupportEmail(subject)) {
                emails.push({
                  userId,
                  messageId: message.id!,
                  sender: from,
                  subject,
                  body,
                  receivedAt: new Date(date),
                  priority: 'normal', // Will be analyzed by AI
                  sentiment: 'neutral', // Will be analyzed by AI
                  status: 'pending',
                  extractedInfo: {},
                });
              }
            } catch (error) {
              console.error('Error processing Gmail message:', error);
            }
          }
        }
      } else if (config.type === 'imap') {
        const client = await this.connectIMAP(config);
        
        try {
          await client.selectMailbox('INBOX');
          
          // Search for emails from the last 24 hours
          const oneDayAgo = new Date();
          oneDayAgo.setDate(oneDayAgo.getDate() - 1);
          
          const messages = client.fetch(
            { since: oneDayAgo },
            { envelope: true, bodyText: true }
          );

          for await (const message of messages) {
            const subject = message.envelope.subject || '';
            const from = message.envelope.from?.[0]?.address || '';
            const date = message.envelope.date || new Date();
            const body = message.bodyText || '';

            if (this.isSupportEmail(subject)) {
              emails.push({
                userId,
                messageId: message.uid.toString(),
                sender: from,
                subject,
                body,
                receivedAt: date,
                priority: 'normal',
                sentiment: 'neutral',
                status: 'pending',
                extractedInfo: {},
              });
            }
          }
        } finally {
          await client.logout();
        }
      }
    } catch (error) {
      console.error('Error fetching emails:', error);
      throw new Error(`Failed to fetch emails: ${error}`);
    }

    return emails;
  }

  async sendResponse(config: EmailConfig, to: string, subject: string, content: string): Promise<boolean> {
    try {
      if (config.type === 'gmail') {
        const gmail = await this.connectGmail(config.credentials);
        
        const email = [
          'Content-Type: text/plain; charset="UTF-8"',
          'MIME-Version: 1.0',
          `To: ${to}`,
          `Subject: ${subject}`,
          '',
          content,
        ].join('\n');

        const encodedEmail = Buffer.from(email).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

        await gmail.users.messages.send({
          userId: 'me',
          requestBody: {
            raw: encodedEmail,
          },
        });

        return true;
      } else if (config.type === 'imap') {
        // For IMAP, we would need SMTP configuration
        console.warn('SMTP sending not implemented for IMAP configuration');
        return false;
      }
    } catch (error) {
      console.error('Error sending email:', error);
      return false;
    }

    return false;
  }
}

export const emailService = new EmailService();
