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
exports.UpdateParcelamentoService = void 0;
const prisma_1 = __importDefault(require("../prisma"));
const AppError_1 = require("../errors/AppError");
const familyAuth_1 = require("../utils/familyAuth");
class UpdateParcelamentoService {
    constructor(prisma = prisma_1.default) {
        this.prisma = prisma;
    }
    execute(_a) {
        return __awaiter(this, arguments, void 0, function* ({ contaId, familyId, descricao, categoria }) {
            const parcela = yield this.prisma.conta.findUnique({
                where: { id: contaId },
                select: { idCompra: true, familyId: true },
            });
            (0, familyAuth_1.assertFamilyAccess)(parcela, familyId, 'Parcela não encontrada.');
            if (!(parcela === null || parcela === void 0 ? void 0 : parcela.idCompra)) {
                throw new AppError_1.AppError('Esta não é uma compra parcelada.', 400);
            }
            if (!descricao && !categoria) {
                throw new AppError_1.AppError('Nenhum dado fornecido para atualização.', 400);
            }
            const parcelasDaCompra = yield this.prisma.conta.findMany({
                where: { idCompra: parcela.idCompra, familyId },
                select: { id: true, parcelaAtual: true, parcelasTotal: true },
            });
            const cleanBase = descricao === null || descricao === void 0 ? void 0 : descricao.trim().replace(/\s*\(Parcela \d+\/\d+\)$/, '');
            yield Promise.all(parcelasDaCompra.map((item) => this.prisma.conta.update({
                where: { id: item.id },
                data: Object.assign(Object.assign({}, (cleanBase
                    ? {
                        descricao: item.parcelaAtual && item.parcelasTotal
                            ? `${cleanBase} (Parcela ${item.parcelaAtual}/${item.parcelasTotal})`
                            : cleanBase,
                    }
                    : {})), (categoria ? { categoria } : {})),
            })));
            return { message: `Dados de ${parcelasDaCompra.length} parcela(s) atualizados.` };
        });
    }
}
exports.UpdateParcelamentoService = UpdateParcelamentoService;
