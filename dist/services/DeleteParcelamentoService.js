"use strict";
// src/services/DeleteParcelamentoService.ts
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
exports.DeleteParcelamentoService = void 0;
const prisma_1 = __importDefault(require("../prisma"));
class DeleteParcelamentoService {
    execute(_a) {
        return __awaiter(this, arguments, void 0, function* ({ contaId, userId }) {
            // 1. Busca a parcela informada para encontrar o idCompra
            const parcela = yield prisma_1.default.conta.findUnique({
                where: { id: contaId },
                select: { idCompra: true, userId: true } // Seleciona só o que precisamos
            });
            if (!parcela) {
                throw new Error("Parcela não encontrada.");
            }
            // 2. VERIFICAÇÃO DE SEGURANÇA
            if (parcela.userId !== userId) {
                throw new Error("Não autorizado.");
            }
            // 3. Verifica se realmente era uma compra parcelada
            if (!parcela.idCompra) {
                throw new Error("Esta não é uma conta parcelada.");
            }
            // 4. Deleta TODAS as contas com o mesmo idCompra e userId
            const resultado = yield prisma_1.default.conta.deleteMany({
                where: {
                    idCompra: parcela.idCompra,
                    userId: userId // Segurança extra
                },
            });
            // resultado.count conterá o número de parcelas deletadas
            return { message: `${resultado.count} parcela(s) deletada(s) com sucesso.` };
        });
    }
}
exports.DeleteParcelamentoService = DeleteParcelamentoService;
