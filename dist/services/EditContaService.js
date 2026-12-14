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
exports.UpdateContasService = void 0;
const prisma_1 = __importDefault(require("../prisma"));
const AppError_1 = require("../errors/AppError");
const familyAuth_1 = require("../utils/familyAuth");
const dateUtils_1 = require("../utils/dateUtils");
const OrcamentoService_1 = require("./OrcamentoService");
class UpdateContasService {
    constructor(prisma = prisma_1.default, pushService) {
        this.prisma = prisma;
        this.pushService = pushService;
    }
    execute(_a) {
        return __awaiter(this, arguments, void 0, function* ({ id, familyId, descricao, dataRegistro, pagamento, valor, categoria, tipoCadastro, responsavelScope, responsavelUserId, }) {
            const contaExists = yield this.prisma.conta.findUnique({ where: { id } });
            (0, familyAuth_1.assertFamilyAccess)(contaExists, familyId, 'Conta não encontrada!');
            const data = {};
            if (descricao !== undefined) {
                const cleanDesc = descricao.trim();
                if (!cleanDesc)
                    throw new AppError_1.AppError('Descrição não pode ficar vazia.', 400);
                data.descricao = cleanDesc;
            }
            if (dataRegistro !== undefined) {
                const normalized = (0, dateUtils_1.normalizeCalendarDate)(dataRegistro);
                data.dataRegistro = normalized;
                data.competenciaMes = (0, dateUtils_1.getCompetenciaMes)(normalized);
            }
            if (pagamento !== undefined)
                data.pagamento = Boolean(pagamento);
            if (valor !== undefined) {
                if (valor <= 0)
                    throw new AppError_1.AppError('Valor deve ser maior que zero.', 400);
                data.valor = valor;
            }
            if (categoria !== undefined)
                data.categoria = categoria;
            if (tipoCadastro !== undefined)
                data.tipoCadastro = tipoCadastro;
            if (responsavelScope !== undefined) {
                const scope = responsavelScope === 'INDIVIDUAL' ? 'INDIVIDUAL' : 'CASA';
                data.responsavelScope = scope;
                if (scope === 'CASA') {
                    data.responsavelUserId = null;
                }
                else if (responsavelUserId) {
                    const member = yield this.prisma.user.findUnique({ where: { id: responsavelUserId } });
                    (0, familyAuth_1.assertFamilyAccess)(member, familyId, 'Responsável não pertence à família.');
                    data.responsavelUserId = responsavelUserId;
                }
            }
            const updatedConta = yield this.prisma.conta.update({
                where: { id },
                data,
                include: {
                    responsavelUser: {
                        select: { id: true, name: true, displayName: true, avatarColor: true },
                    },
                    user: {
                        select: { id: true, name: true, displayName: true, avatarColor: true },
                    },
                },
            });
            if (updatedConta.tipoCadastro === 'EXPENSE' && this.pushService) {
                const mes = updatedConta.competenciaMes || (0, dateUtils_1.getCompetenciaMes)(updatedConta.dataRegistro);
                const diff = contaExists.categoria === updatedConta.categoria
                    ? Math.max(0, updatedConta.valor - contaExists.valor)
                    : updatedConta.valor;
                if (diff > 0) {
                    const orcamentoService = new OrcamentoService_1.OrcamentoService(this.prisma, this.pushService);
                    yield orcamentoService
                        .checkThresholdAndNotify(familyId, updatedConta.categoria, mes, diff)
                        .catch(() => undefined);
                }
            }
            return updatedConta;
        });
    }
}
exports.UpdateContasService = UpdateContasService;
