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
exports.CreateContasService = void 0;
const crypto_1 = __importDefault(require("crypto"));
const prisma_1 = __importDefault(require("../prisma"));
const AppError_1 = require("../errors/AppError");
const dateUtils_1 = require("../utils/dateUtils");
const familyAuth_1 = require("../utils/familyAuth");
const OrcamentoService_1 = require("./OrcamentoService");
class CreateContasService {
    constructor(prisma = prisma_1.default, pushService) {
        this.prisma = prisma;
        this.pushService = pushService;
    }
    execute(input) {
        return __awaiter(this, void 0, void 0, function* () {
            const { descricao, dataRegistro, pagamento, isParcelado, valorTotal, categoria, tipoCadastro, parcelasTotal = 1, responsavelScope = 'CASA', responsavelUserId, userId, familyId, } = input;
            const cleanDesc = descricao === null || descricao === void 0 ? void 0 : descricao.trim();
            if (!cleanDesc)
                throw new AppError_1.AppError('Descrição é obrigatória.', 400);
            if (!valorTotal || valorTotal <= 0)
                throw new AppError_1.AppError('Valor deve ser maior que zero.', 400);
            if (!['INCOME', 'EXPENSE'].includes(tipoCadastro)) {
                throw new AppError_1.AppError('Tipo de cadastro deve ser INCOME ou EXPENSE.', 400);
            }
            const baseDate = (0, dateUtils_1.normalizeCalendarDate)(dataRegistro);
            const scope = responsavelScope === 'INDIVIDUAL' ? 'INDIVIDUAL' : 'CASA';
            const resolvedRespUserId = scope === 'INDIVIDUAL' ? responsavelUserId || userId : null;
            if (resolvedRespUserId) {
                const member = yield this.prisma.user.findUnique({ where: { id: resolvedRespUserId } });
                (0, familyAuth_1.assertFamilyAccess)(member, familyId, 'Responsável não pertence à família.');
            }
            const actor = yield this.prisma.user.findUnique({
                where: { id: userId },
                select: { displayName: true, name: true },
            });
            const actorName = (actor === null || actor === void 0 ? void 0 : actor.displayName) || (actor === null || actor === void 0 ? void 0 : actor.name) || 'Alguém';
            const includeRelations = {
                responsavelUser: {
                    select: { id: true, name: true, displayName: true, avatarColor: true },
                },
                user: {
                    select: { id: true, name: true, displayName: true, avatarColor: true },
                },
            };
            if (isParcelado && parcelasTotal > 1) {
                const totalParcelas = Math.round(parcelasTotal);
                const baseParcela = parseFloat((valorTotal / totalParcelas).toFixed(2));
                const somaParcial = parseFloat((baseParcela * (totalParcelas - 1)).toFixed(2));
                const ultimaParcela = parseFloat((valorTotal - somaParcial).toFixed(2));
                const idCompra = crypto_1.default.randomUUID();
                const parcelas = [];
                for (let i = 0; i < totalParcelas; i++) {
                    const dataParcela = (0, dateUtils_1.addMonthsPreservingDay)(baseDate, i);
                    const valorParcela = i === totalParcelas - 1 ? ultimaParcela : baseParcela;
                    const parcela = yield this.prisma.conta.create({
                        data: {
                            descricao: `${cleanDesc} (Parcela ${i + 1}/${totalParcelas})`,
                            dataRegistro: dataParcela,
                            pagamento: i === 0 ? Boolean(pagamento) : false,
                            valor: valorParcela,
                            categoria: categoria || 'Outros',
                            isParcelado: true,
                            tipoCadastro,
                            parcelaAtual: i + 1,
                            parcelasTotal: totalParcelas,
                            idCompra,
                            competenciaMes: (0, dateUtils_1.getCompetenciaMes)(dataParcela),
                            responsavelScope: scope,
                            responsavelUserId: resolvedRespUserId,
                            userId,
                            familyId,
                        },
                        include: includeRelations,
                    });
                    parcelas.push(parcela);
                }
                yield this.dispatchSideEffects({
                    familyId,
                    userId,
                    actorName,
                    tipoCadastro,
                    descricao: `${cleanDesc} (${totalParcelas}x)`,
                    valorReferencia: valorTotal,
                    valorPrimeiraParcela: baseParcela,
                    categoria: categoria || 'Outros',
                    mes: (0, dateUtils_1.getCompetenciaMes)(baseDate),
                });
                return parcelas;
            }
            const competenciaMes = (0, dateUtils_1.getCompetenciaMes)(baseDate);
            const conta = yield this.prisma.conta.create({
                data: {
                    descricao: cleanDesc,
                    dataRegistro: baseDate,
                    pagamento: Boolean(pagamento),
                    valor: valorTotal,
                    categoria: categoria || 'Outros',
                    isParcelado: false,
                    tipoCadastro,
                    parcelaAtual: null,
                    parcelasTotal: null,
                    idCompra: null,
                    competenciaMes,
                    responsavelScope: scope,
                    responsavelUserId: resolvedRespUserId,
                    userId,
                    familyId,
                },
                include: includeRelations,
            });
            yield this.dispatchSideEffects({
                familyId,
                userId,
                actorName,
                tipoCadastro,
                descricao: cleanDesc,
                valorReferencia: valorTotal,
                valorPrimeiraParcela: valorTotal,
                categoria: categoria || 'Outros',
                mes: competenciaMes,
            });
            return conta;
        });
    }
    dispatchSideEffects(params) {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                if (this.pushService) {
                    const acao = params.tipoCadastro === 'INCOME' ? 'lançou receita' : 'lançou despesa';
                    yield this.pushService.notifyPartner(params.familyId, params.userId, {
                        title: `${params.actorName} ${acao}`,
                        body: `${params.descricao} • ${(0, familyAuth_1.formatBRL)(params.valorReferencia)}`,
                        url: '/tabs/lancamentos',
                        tag: `new-conta-${Date.now()}`,
                    });
                }
                if (params.tipoCadastro === 'EXPENSE' && this.pushService) {
                    const orcamentoService = new OrcamentoService_1.OrcamentoService(this.prisma, this.pushService);
                    yield orcamentoService.checkThresholdAndNotify(params.familyId, params.categoria, params.mes, params.valorPrimeiraParcela);
                }
            }
            catch (err) {
                console.error('Erro em efeitos colaterais de notificação:', err);
            }
        });
    }
}
exports.CreateContasService = CreateContasService;
