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
exports.CheckContasVencendoService = void 0;
const date_fns_1 = require("date-fns");
const prisma_1 = __importDefault(require("../prisma"));
const PushNotificationService_1 = require("./PushNotificationService");
const familyAuth_1 = require("../utils/familyAuth");
class CheckContasVencendoService {
    constructor(prisma = prisma_1.default, pushService = new PushNotificationService_1.PushNotificationService(prisma_1.default)) {
        this.prisma = prisma;
        this.pushService = pushService;
    }
    execute() {
        return __awaiter(this, arguments, void 0, function* (referenceDate = new Date()) {
            var _a;
            const hojeInicio = (0, date_fns_1.startOfDay)(referenceDate);
            const dataLimite = (0, date_fns_1.endOfDay)((0, date_fns_1.addDays)(hojeInicio, 3));
            const contasPendentes = yield this.prisma.conta.findMany({
                where: {
                    pagamento: false,
                    tipoCadastro: 'EXPENSE',
                    dataRegistro: { lte: dataLimite },
                },
                orderBy: { dataRegistro: 'asc' },
            });
            if (contasPendentes.length === 0) {
                return { familiesNotified: 0, totalSent: 0 };
            }
            const porFamilia = new Map();
            for (const conta of contasPendentes) {
                const list = (_a = porFamilia.get(conta.familyId)) !== null && _a !== void 0 ? _a : [];
                list.push(conta);
                porFamilia.set(conta.familyId, list);
            }
            let familiesNotified = 0;
            let totalSent = 0;
            for (const [familyId, contas] of porFamilia.entries()) {
                const vencidas = contas.filter((c) => c.dataRegistro < hojeInicio);
                const aVencer = contas.filter((c) => c.dataRegistro >= hojeInicio);
                const totalValor = contas.reduce((sum, c) => sum + c.valor, 0);
                let title = 'Contas da casa a vencer';
                if (vencidas.length > 0 && aVencer.length > 0) {
                    title = `${vencidas.length} vencida(s) e ${aVencer.length} a vencer`;
                }
                else if (vencidas.length > 0) {
                    title = `${vencidas.length} conta(s) vencida(s) em aberto`;
                }
                else {
                    title = `${aVencer.length} conta(s) vencendo nos próximos dias`;
                }
                const primeira = contas[0];
                const body = contas.length === 1
                    ? `${primeira.descricao} • ${(0, familyAuth_1.formatBRL)(primeira.valor)}`
                    : `Total: ${(0, familyAuth_1.formatBRL)(totalValor)} (incl. ${primeira.descricao})`;
                const res = yield this.pushService.notifyFamily(familyId, {
                    title,
                    body,
                    url: '/tabs/lancamentos?status=pendente',
                    tag: `cron-vencimentos-${familyId}`,
                });
                if (res.sent > 0) {
                    familiesNotified += 1;
                    totalSent += res.sent;
                }
            }
            return { familiesNotified, totalSent };
        });
    }
}
exports.CheckContasVencendoService = CheckContasVencendoService;
