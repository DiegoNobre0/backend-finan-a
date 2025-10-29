// src/services/SendEmailService.ts
import nodemailer from 'nodemailer';
import dotenv from 'dotenv';

dotenv.config();

// Configuração do transporter (mantida fora da classe)
const transporter = nodemailer.createTransport({
  host: process.env.EMAIL_HOST,
  port: Number(process.env.EMAIL_PORT),
  // secure: use true para porta 465 (SSL), false para outras (como 587 - TLS)
  secure: process.env.EMAIL_SECURE === 'true', 
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
  // requireTLS: true é geralmente usado com a porta 587
  requireTLS: process.env.EMAIL_REQUIRE_TLS !== 'false', 
  // logger: true para debug detalhado, false ou omitido em produção
  logger: process.env.NODE_ENV !== 'production' 
});

// Verifica a conexão ao iniciar
transporter.verify((error: Error | null, success: boolean) => {
  if (error) {
    console.error('Erro ao verificar conexão SMTP:', error);
  } else {
    console.log('Servidor SMTP pronto para enviar e-mails.');
  }
});

// Interface para as opções de envio
export interface EmailOptions {
  to: string;
  subject: string;
  text: string;
  html?: string;
  replyTo?: string; // Opcional: para onde as respostas devem ir
}

// Classe SendEmailService
class SendEmailService {

  // Método para enviar o e-mail
  async execute({ to, subject, text, html, replyTo }: EmailOptions): Promise<void> {

    const mailOptions = {
      from: process.env.EMAIL_FROM || `"${process.env.APP_NAME || 'App'}" <${process.env.EMAIL_USER}>`, // Remetente formatado
      to: to,
      subject: subject,
      text: text,
      html: html,
      replyTo: replyTo // Define o cabeçalho Reply-To se fornecido
    };

    try {
      const info = await transporter.sendMail(mailOptions);
      console.log(`Email enviado para ${to}. Message ID: ${info.messageId}`);
    } catch (error: any) {
      console.error(`Erro ao enviar email para ${to}:`, error);
      throw new Error(`Falha ao enviar e-mail: ${error.message}`);
    }
  }
}

export { SendEmailService }; // Exporta a classe