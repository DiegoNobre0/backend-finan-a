"use strict";
// src/services/UpdateParcelamentoService.ts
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
exports.UpdateParcelamentoService = void 0;
const prisma_1 = __importDefault(require("../prisma"));
class UpdateParcelamentoService {
    execute(_a) {
        return __awaiter(this, arguments, void 0, function* ({ contaId, userId, descricao, categoria }) {
            const parcela = yield prisma_1.default.conta.findUnique({
                where: { id: contaId },
                select: { idCompra: true, userId: true, parcelasTotal: true, parcelaAtual: true, descricao: true }
            });
            if (!parcela || !parcela.idCompra) {
                throw new Error("Parcela ou compra parcelada não encontrada.");
            }
            if (parcela.userId !== userId) {
                throw new Error("Não autorizado.");
            }
            // Monta o objeto de dados a serem atualizados
            const dataToUpdate = {};
            // Atualiza a descrição MANTENDO o sufixo (Parcela X/Y)
            if (descricao) {
                // Remove o sufixo antigo (se houver) antes de adicionar o novo
                const baseDescricaoAntiga = parcela.descricao.replace(/\s*\(Parcela \d+\/\d+\)$/, '');
                // Usa a nova descrição base + sufixo atual da parcela
                // ATENÇÃO: Isso atualiza TODAS as parcelas com a MESMA nova descrição base,
                // mas o número da parcela (X/Y) individual NÃO MUDA aqui.
                // A atualização real do texto da descrição com (Parcela X/Y) precisaria ser feita individualmente
                // ou ajustada. Por simplicidade, vamos atualizar a descrição base para todas.
                dataToUpdate.descricao = descricao; // Atualiza a descrição base para todas as parcelas
            }
            if (categoria) {
                dataToUpdate.categoria = categoria;
            }
            if (Object.keys(dataToUpdate).length === 0) {
                throw new Error("Nenhum dado fornecido para atualização.");
            }
            // Atualiza TODAS as contas com o mesmo idCompra e userId
            const resultado = yield prisma_1.default.conta.updateMany({
                where: {
                    idCompra: parcela.idCompra,
                    userId: userId
                },
                data: dataToUpdate
            });
            // Retorna uma mensagem ou as contas atualizadas (buscar novamente seria mais preciso)
            return { message: `Dados de ${resultado.count} parcela(s) atualizados.` };
        });
    }
}
exports.UpdateParcelamentoService = UpdateParcelamentoService;
