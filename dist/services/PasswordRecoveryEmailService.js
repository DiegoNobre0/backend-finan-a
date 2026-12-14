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
exports.PasswordRecoveryEmailService = void 0;
const nodemailer_1 = __importDefault(require("nodemailer"));
const AppError_1 = require("../errors/AppError");
class PasswordRecoveryEmailService {
    sendRecoveryEmail(_a) {
        return __awaiter(this, arguments, void 0, function* ({ to, displayName, username, code, }) {
            var _b, _c, _d, _e;
            const host = (_b = process.env.EMAIL_HOST) === null || _b === void 0 ? void 0 : _b.trim();
            const user = (_c = process.env.EMAIL_USER) === null || _c === void 0 ? void 0 : _c.trim();
            const pass = (_d = process.env.EMAIL_PASS) === null || _d === void 0 ? void 0 : _d.trim();
            const port = Number(process.env.EMAIL_PORT || 587);
            const secure = process.env.EMAIL_SECURE === 'true';
            if (!host || !user || !pass) {
                if (process.env.NODE_ENV === 'production') {
                    throw new AppError_1.AppError('Recuperação por e-mail indisponível: configure EMAIL_HOST, EMAIL_USER e EMAIL_PASS no servidor.', 503);
                }
                console.log(`[DEV RECOVERY] Para: ${to} | Login: ${username} | Código de redefinição: ${code}`);
                return { delivered: false };
            }
            const transporter = nodemailer_1.default.createTransport({
                host,
                port,
                secure,
                auth: { user, pass },
            });
            const from = ((_e = process.env.EMAIL_FROM) === null || _e === void 0 ? void 0 : _e.trim()) || `"Finanças Nobre" <${user}>`;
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
            yield transporter.sendMail({
                from,
                to,
                subject: 'Finanças Nobre — Lembrar login / Código de nova senha',
                text: `Olá ${displayName}!\n\nSeu usuário de login é: ${username}\nCódigo para trocar sua senha (válido por 15 min): ${code}\n`,
                html,
            });
            return { delivered: true };
        });
    }
}
exports.PasswordRecoveryEmailService = PasswordRecoveryEmailService;
