"use strict";
// src/services/CheckContasVencendoService.ts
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
exports.CheckContasVencendoService = void 0;
// import prismaClient from "../prisma"; // Mantenha este se for o seu padrão
const prisma_1 = __importDefault(require("../prisma"));
const SendEmailService_1 = require("./SendEmailService"); // Importa a CLASSE e a INTERFACE
const date_fns_1 = require("date-fns");
class CheckContasVencendoService {
    execute() {
        return __awaiter(this, void 0, void 0, function* () {
            var _a;
            console.log(`[${new Date().toISOString()}] Executando verificação de contas a vencer (E-mail)...`);
            const hoje = (0, date_fns_1.startOfDay)(new Date());
            const dataLimite = (0, date_fns_1.endOfDay)((0, date_fns_1.addDays)(hoje, 3));
            // Ajuste para prismaClient se necessário
            const contasAVencer = yield prisma_1.default.conta.findMany({
                where: {
                    pagamento: false,
                    dataRegistro: { gte: hoje, lte: dataLimite }
                },
                include: {
                    user: { select: { email: true, name: true } }
                },
                orderBy: { userId: 'asc', dataRegistro: 'asc' }
            });
            if (contasAVencer.length === 0) {
                console.log('Nenhuma conta a vencer encontrada no período.');
                return;
            }
            const contasPorUsuario = {};
            for (const conta of contasAVencer) {
                if (!contasPorUsuario[conta.userId]) {
                    contasPorUsuario[conta.userId] = [];
                }
                contasPorUsuario[conta.userId].push(conta);
            }
            // Instancia a CLASSE
            const emailService = new SendEmailService_1.SendEmailService();
            for (const userId in contasPorUsuario) {
                const contasDoUsuario = contasPorUsuario[userId];
                // Verifica se o usuário ainda existe (pode ter sido deletado)
                if (!((_a = contasDoUsuario[0]) === null || _a === void 0 ? void 0 : _a.user))
                    continue;
                const usuario = contasDoUsuario[0].user;
                let corpoEmail = `Olá ${usuario.name},\n\nVocê tem as seguintes contas vencendo nos próximos dias:\n\n`;
                contasDoUsuario.forEach((conta) => {
                    corpoEmail += `- ${conta.descricao} (R$ ${conta.valor.toFixed(2)}) - Vencimento: ${new Date(conta.dataRegistro).toLocaleDateString('pt-BR')}\n`;
                });
                corpoEmail += `\nAcesse ${process.env.FRONTEND_URL || 'seu aplicativo'} para mais detalhes.\n\nAtenciosamente,\nEquipe ${process.env.APP_NAME || 'Finanças'}`;
                try {
                    // Monta o objeto EmailOptions
                    const emailData = {
                        to: usuario.email,
                        subject: `Lembrete: Contas a Vencer - ${process.env.APP_NAME || 'Finanças'}`,
                        text: corpoEmail
                        // html: '<p>Versão HTML...</p>' // Opcional
                    };
                    // Chama o método execute com o objeto
                    yield emailService.execute(emailData);
                    console.log(`Email de lembrete enviado para ${usuario.email}`);
                }
                catch (error) {
                    console.error(`Erro ao enviar email para ${usuario.email}:`, error);
                }
            }
            console.log(`Verificação (E-mail) concluída. ${Object.keys(contasPorUsuario).length} usuário(s) notificado(s).`);
        });
    }
}
exports.CheckContasVencendoService = CheckContasVencendoService;
