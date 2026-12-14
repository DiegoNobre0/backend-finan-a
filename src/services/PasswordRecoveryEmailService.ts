import nodemailer from 'nodemailer';
import { AppError } from '../errors/AppError';

export interface RecoveryEmailInput {
  to: string;
  displayName: string;
  username: string;
  code: string;
}

export interface RecoveryEmailSender {
  sendRecoveryEmail: (input: RecoveryEmailInput) => Promise<{ delivered: boolean }>;
}

export class PasswordRecoveryEmailService implements RecoveryEmailSender {
  public async sendRecoveryEmail({
    to,
    displayName,
    username,
    code,
  }: RecoveryEmailInput): Promise<{ delivered: boolean }> {
    const host = process.env.EMAIL_HOST?.trim();
    const user = process.env.EMAIL_USER?.trim();
    const pass = process.env.EMAIL_PASS?.trim();
    const port = Number(process.env.EMAIL_PORT || 587);
    const secure = process.env.EMAIL_SECURE === 'true';

    if (!host || !user || !pass) {
      if (process.env.NODE_ENV === 'production') {
        throw new AppError(
          'Recuperação por e-mail indisponível: configure EMAIL_HOST, EMAIL_USER e EMAIL_PASS no servidor.',
          503
        );
      }
      console.log(
        `[DEV RECOVERY] Para: ${to} | Login: ${username} | Código de redefinição: ${code}`
      );
      return { delivered: false };
    }

    const transporter = nodemailer.createTransport({
      host,
      port,
      secure,
      auth: { user, pass },
    });

    const from = process.env.EMAIL_FROM?.trim() || `"Finanças Nobre" <${user}>`;
    const html = `
      <div style="font-family: Inter, Arial, sans-serif; max-width: 520px; margin: 0 auto; padding: 24px; color: #0f172a; border: 1px solid #e2e8f0; border-radius: 16px;">
        <h2 style="margin-top: 0; color: #0f172a;">Recuperação de Acesso — Finanças Nobre</h2>
        <p>Olá, <strong>${displayName}</strong>!</p>
        <p>Recebemos uma solicitação para lembrar seu login ou trocar sua senha.</p>
        <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 14px 16px; margin: 16px 0;">
          <div style="font-size: 13px; color: #64748b;">Seu usuário de login:</div>
          <div style="font-size: 18px; font-weight: 700; margin-bottom: 12px;">${username}</div>
          <div style="font-size: 13px; color: #64748b;">Código para trocar a senha (válido por 15 minutos):</div>
          <div style="font-size: 28px; font-weight: 800; letter-spacing: 6px; color: #0ea5e9; margin-top: 4px;">${code}</div>
        </div>
        <p style="font-size: 13px; color: #64748b; margin-bottom: 0;">
          Se você não pediu isso, pode ignorar este e-mail com segurança.
        </p>
      </div>
    `;

    await transporter.sendMail({
      from,
      to,
      subject: 'Finanças Nobre — Lembrar login / Código de nova senha',
      text: `Olá ${displayName}!\n\nSeu usuário de login é: ${username}\nCódigo para trocar sua senha (válido por 15 min): ${code}\n`,
      html,
    });

    return { delivered: true };
  }
}
