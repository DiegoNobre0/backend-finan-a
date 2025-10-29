"use strict";
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.SendEmailService = void 0;
// src/services/SendEmailService.ts
const nodemailer_1 = __importDefault(require("nodemailer"));
const dotenv_1 = __importDefault(require("dotenv"));
dotenv_1.default.config();
// Configuração do transporter (mantida fora da classe)
const transporter = nodemailer_1.default.createTransport({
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
transporter.verify((error, success) => {
    if (error) {
        console.error('Erro ao verificar conexão SMTP:', error);
    }
    else {
        console.log('Servidor SMTP pronto para enviar e-mails.');
    }
});
// Classe SendEmailService
class SendEmailService {
    // Método para enviar o e-mail
    execute(_a) {
        return __awaiter(this, arguments, void 0, function* ({ to, subject, text, html, replyTo }) {
            const mailOptions = {
                from: process.env.EMAIL_FROM || `"${process.env.APP_NAME || 'App'}" <${process.env.EMAIL_USER}>`, // Remetente formatado
                to: to,
                subject: subject,
                text: text,
                html: html,
                replyTo: replyTo // Define o cabeçalho Reply-To se fornecido
            };
            try {
                const info = yield transporter.sendMail(mailOptions);
                console.log(`Email enviado para ${to}. Message ID: ${info.messageId}`);
            }
            catch (error) {
                console.error(`Erro ao enviar email para ${to}:`, error);
                throw new Error(`Falha ao enviar e-mail: ${error.message}`);
            }
        });
    }
}
exports.SendEmailService = SendEmailService;
