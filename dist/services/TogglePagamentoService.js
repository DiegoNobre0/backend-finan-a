"use strict";
// src/services/TogglePagamentoService.ts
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
exports.TogglePagamentoService = void 0;
const prisma_1 = __importDefault(require("../prisma"));
class TogglePagamentoService {
    execute(_a) {
        return __awaiter(this, arguments, void 0, function* ({ id, userId }) {
            // 1. Busca a conta
            const conta = yield prisma_1.default.conta.findUnique({
                where: { id: id },
            });
            if (!conta) {
                throw new Error("Conta não encontrada.");
            }
            // 2. VERIFICAÇÃO DE SEGURANÇA
            if (conta.userId !== userId) {
                throw new Error("Não autorizado.");
            }
            // 3. Inverte o status de pagamento
            const novoStatusPagamento = !conta.pagamento;
            // 4. Atualiza APENAS o campo 'pagamento' no banco
            const contaAtualizada = yield prisma_1.default.conta.update({
                where: { id: id },
                data: {
                    pagamento: novoStatusPagamento,
                },
            });
            return contaAtualizada;
        });
    }
}
exports.TogglePagamentoService = TogglePagamentoService;
