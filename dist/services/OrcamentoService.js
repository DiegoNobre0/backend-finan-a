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
exports.OrcamentoService = void 0;
const prisma_1 = __importDefault(require("../prisma"));
const AppError_1 = require("../errors/AppError");
const familyAuth_1 = require("../utils/familyAuth");
const dateUtils_1 = require("../utils/dateUtils");
class OrcamentoService {
    constructor(prisma = prisma_1.default, pushService) {
        this.prisma = prisma;
        this.pushService = pushService;
    }
    listByMonth(familyId, mes) {
        return __awaiter(this, void 0, void 0, function* () {
            var _a;
            const targetMes = mes || (0, dateUtils_1.getCompetenciaMes)(new Date());
            const { start, end } = (0, dateUtils_1.parseMonthRange)(targetMes);
            const [orcamentos, despesas] = yield Promise.all([
                this.prisma.orcamento.findMany({
                    where: {
                        familyId,
                        mesReferencia: { in: ['DEFAULT', targetMes] },
                    },
                    orderBy: { categoria: 'asc' },
                }),
                this.prisma.conta.findMany({
                    where: {
                        familyId,
                        tipoCadastro: 'EXPENSE',
                        dataRegistro: { gte: start, lte: end },
                    },
                    select: { categoria: true, valor: true, pagamento: true },
                }),
            ]);
            const mergedLimits = new Map();
            for (const item of orcamentos) {
                const existing = mergedLimits.get(item.categoria);
                if (!existing || item.mesReferencia === targetMes) {
                    mergedLimits.set(item.categoria, item);
                }
            }
            const totalsByCategory = new Map();
            for (const despesa of despesas) {
                const cat = despesa.categoria || 'Outros';
                const acc = (_a = totalsByCategory.get(cat)) !== null && _a !== void 0 ? _a : { pago: 0, pendente: 0 };
                if (despesa.pagamento) {
                    acc.pago += despesa.valor;
                }
                else {
                    acc.pendente += despesa.valor;
                }
                totalsByCategory.set(cat, acc);
            }
            return Array.from(mergedLimits.values()).map((orc) => {
                var _a;
                const gasto = (_a = totalsByCategory.get(orc.categoria)) !== null && _a !== void 0 ? _a : { pago: 0, pendente: 0 };
                const gastoTotal = parseFloat((gasto.pago + gasto.pendente).toFixed(2));
                const percentual = orc.valorLimite > 0 ? parseFloat(((gastoTotal / orc.valorLimite) * 100).toFixed(1)) : 0;
                let status = 'OK';
                if (percentual >= 100) {
                    status = 'EXCEEDED';
                }
                else if (percentual >= orc.alertaPercentual) {
                    status = 'WARNING';
                }
                return {
                    id: orc.id,
                    categoria: orc.categoria,
                    valorLimite: orc.valorLimite,
                    mesReferencia: orc.mesReferencia,
                    alertaPercentual: orc.alertaPercentual,
                    gastoTotal,
                    gastoPago: parseFloat(gasto.pago.toFixed(2)),
                    gastoPendente: parseFloat(gasto.pendente.toFixed(2)),
                    percentual,
                    status,
                };
            });
        });
    }
    upsert(_a) {
        return __awaiter(this, arguments, void 0, function* ({ familyId, categoria, valorLimite, mesReferencia = 'DEFAULT', alertaPercentual = 80, }) {
            const cleanCategory = categoria === null || categoria === void 0 ? void 0 : categoria.trim();
            if (!cleanCategory) {
                throw new AppError_1.AppError('Categoria é obrigatória.', 400);
            }
            if (!valorLimite || valorLimite <= 0) {
                throw new AppError_1.AppError('Valor limite deve ser maior que zero.', 400);
            }
            if (mesReferencia !== 'DEFAULT') {
                (0, dateUtils_1.parseMonthRange)(mesReferencia);
            }
            return this.prisma.orcamento.upsert({
                where: {
                    familyId_categoria_mesReferencia: {
                        familyId,
                        categoria: cleanCategory,
                        mesReferencia,
                    },
                },
                create: {
                    familyId,
                    categoria: cleanCategory,
                    valorLimite,
                    mesReferencia,
                    alertaPercentual: Math.min(100, Math.max(10, alertaPercentual)),
                },
                update: {
                    valorLimite,
                    alertaPercentual: Math.min(100, Math.max(10, alertaPercentual)),
                },
            });
        });
    }
    remove(id, familyId) {
        return __awaiter(this, void 0, void 0, function* () {
            const orcamento = yield this.prisma.orcamento.findUnique({ where: { id } });
            (0, familyAuth_1.assertFamilyAccess)(orcamento, familyId, 'Orçamento não encontrado.');
            yield this.prisma.orcamento.delete({ where: { id } });
            return { message: 'Orçamento removido com sucesso.' };
        });
    }
    checkThresholdAndNotify(familyId_1, categoria_1, mes_1) {
        return __awaiter(this, arguments, void 0, function* (familyId, categoria, mes, previousAmount = 0) {
            if (!this.pushService)
                return;
            const list = yield this.listByMonth(familyId, mes);
            const budget = list.find((b) => b.categoria === categoria);
            if (!budget || budget.valorLimite <= 0)
                return;
            const prevPercent = ((budget.gastoTotal - previousAmount) / budget.valorLimite) * 100;
            const currPercent = budget.percentual;
            if (currPercent >= 100 && prevPercent < 100) {
                yield this.pushService.notifyFamily(familyId, {
                    title: `Orçamento estourado: ${categoria}`,
                    body: `Os gastos em ${categoria} chegaram a ${(0, familyAuth_1.formatBRL)(budget.gastoTotal)} (meta de ${(0, familyAuth_1.formatBRL)(budget.valorLimite)}).`,
                    url: '/tabs/planejamento',
                    tag: `budget-100-${categoria}-${mes}`,
                });
            }
            else if (currPercent >= budget.alertaPercentual && prevPercent < budget.alertaPercentual) {
                yield this.pushService.notifyFamily(familyId, {
                    title: `Alerta de orçamento: ${categoria}`,
                    body: `Vocês já usaram ${currPercent}% da meta de ${categoria} (${(0, familyAuth_1.formatBRL)(budget.gastoTotal)} de ${(0, familyAuth_1.formatBRL)(budget.valorLimite)}).`,
                    url: '/tabs/planejamento',
                    tag: `budget-warn-${categoria}-${mes}`,
                });
            }
        });
    }
}
exports.OrcamentoService = OrcamentoService;
