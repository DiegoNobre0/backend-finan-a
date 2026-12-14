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
exports.GetSaldoEvolucaoService = void 0;
const prisma_1 = __importDefault(require("../prisma"));
const dateUtils_1 = require("../utils/dateUtils");
function toUtcDateKey(date) {
    const y = date.getUTCFullYear();
    const m = String(date.getUTCMonth() + 1).padStart(2, '0');
    const d = String(date.getUTCDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
}
function listUtcDays(startKey, endKey) {
    const [sy, sm, sd] = startKey.split('-').map(Number);
    const [ey, em, ed] = endKey.split('-').map(Number);
    const cursor = new Date(Date.UTC(sy, sm - 1, sd, 12, 0, 0));
    const end = new Date(Date.UTC(ey, em - 1, ed, 12, 0, 0));
    const keys = [];
    while (cursor <= end) {
        keys.push(toUtcDateKey(cursor));
        cursor.setUTCDate(cursor.getUTCDate() + 1);
    }
    return keys;
}
class GetSaldoEvolucaoService {
    constructor(prisma = prisma_1.default) {
        this.prisma = prisma;
    }
    execute(_a) {
        return __awaiter(this, arguments, void 0, function* ({ familyId, startDate, endDate, responsavelScope, responsavelUserId, }) {
            var _b;
            const now = new Date();
            const defaultStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1, 0, 0, 0, 0));
            const defaultEnd = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), (0, dateUtils_1.daysInMonth)(now.getUTCFullYear(), now.getUTCMonth()), 23, 59, 59, 999));
            const startNorm = startDate ? (0, dateUtils_1.normalizeCalendarDate)(startDate) : defaultStart;
            const endNorm = endDate ? (0, dateUtils_1.normalizeCalendarDate)(endDate) : defaultEnd;
            const startKey = toUtcDateKey(startNorm);
            const endKey = toUtcDateKey(endNorm);
            const dataFimQuery = new Date(Date.UTC(endNorm.getUTCFullYear(), endNorm.getUTCMonth(), endNorm.getUTCDate(), 23, 59, 59, 999));
            const where = {
                familyId,
                pagamento: true,
                dataRegistro: { lte: dataFimQuery },
            };
            if (responsavelScope === 'CASA') {
                where.responsavelScope = 'CASA';
            }
            else if (responsavelUserId) {
                where.responsavelScope = 'INDIVIDUAL';
                where.responsavelUserId = responsavelUserId;
            }
            const contasPagas = yield this.prisma.conta.findMany({
                where,
                orderBy: { dataRegistro: 'asc' },
                select: {
                    valor: true,
                    tipoCadastro: true,
                    dataRegistro: true,
                },
            });
            let saldoAtual = 0;
            const deltaPorDia = new Map();
            for (const conta of contasPagas) {
                const key = toUtcDateKey(new Date(conta.dataRegistro));
                const delta = conta.tipoCadastro === 'INCOME' ? conta.valor : -conta.valor;
                if (key < startKey) {
                    saldoAtual += delta;
                }
                else if (key <= endKey) {
                    deltaPorDia.set(key, ((_b = deltaPorDia.get(key)) !== null && _b !== void 0 ? _b : 0) + delta);
                }
            }
            const dias = listUtcDays(startKey, endKey);
            return dias.map((key) => {
                var _a;
                saldoAtual += (_a = deltaPorDia.get(key)) !== null && _a !== void 0 ? _a : 0;
                return {
                    data: key,
                    saldo: parseFloat(saldoAtual.toFixed(2)),
                };
            });
        });
    }
}
exports.GetSaldoEvolucaoService = GetSaldoEvolucaoService;
