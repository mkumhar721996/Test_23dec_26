import type { Message } from './mailer.js';

export type TemplateName = 'password-reset' | 'invitation';

/** Builds the message for an outbox row; the web link is built from WEB_BASE_URL. */
export function render(
  template: TemplateName,
  payload: Record<string, unknown>,
  webBaseUrl: string,
): Omit<Message, 'to'> {
  const link = (path: string): string => {
    const url = new URL(path, webBaseUrl);
    url.searchParams.set('token', String(payload.token ?? ''));
    return url.toString();
  };
  if (template === 'password-reset') {
    return {
      subject: 'Reset your password',
      text: `Use this link to choose a new password. It works once, for 24 hours:\n${link('/reset-password')}`,
    };
  }
  return {
    subject: 'You are invited to Web App',
    text: `You have been invited as ${String(payload.role ?? 'a team member')}. Use this link to create your account. It works once, for 7 days:\n${link('/accept-invitation')}`,
  };
}
