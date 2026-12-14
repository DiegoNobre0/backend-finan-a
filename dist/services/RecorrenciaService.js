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
exports.RecorrenciaService = void 0;
const prisma_1 = __importDefault(require("../prisma"));
const AppError_1 = require("../errors/AppError");
const familyAuth_1 = require("../utils/familyAuth");
const dateUtils_1 = require("../utils/dateUtils");
class RecorrenciaService {
    constructor(prisma = prisma_1.default) {
        this.prisma = prisma;
    }
    list(familyId) {
        return __awaiter(this, void 0, void 0, function* () {
            return this.prisma.recorrencia.findMany({
                where: { familyId },
                include: {
                    responsavelUser: {
                        select: { id: true, name: true, displayName: true, avatarColor: true },
                    },
                },
                orderBy: [{ ativa: 'desc' }, { diaVencimento: 'asc' }],
            });
        });
    }
    create(input) {
        return __awaiter(this, void 0, void 0, function* () {
            var _a;
            const cleanDesc = (_a = input.descricao) === null || _a === void 0 ? void 0 : _a.trim();
            if (!cleanDesc)
                throw new AppError_1.AppError('Descrição é obrigatória.', 400);
            if (!input.valor || input.valor <= 0)
                throw new AppError_1.AppError('Valor deve ser maior que zero.', 400);
            if (!['INCOME', 'EXPENSE'].includes(input.tipoCadastro)) {
                throw new AppError_1.AppError('Tipo de cadastro inválido.', 400);
            }
            const dia = Math.min(31, Math.max(1, Math.round(input.diaVencimento)));
            const scope = input.responsavelScope === 'INDIVIDUAL' ? 'INDIVIDUAL' : 'CASA';
            let respUserId = scope === 'INDIVIDUAL' ? input.responsavelUserId || input.userId : null;
            if (respUserId) {
                const member = yield this.prisma.user.findUnique({ where: { id: respUserId } });
                (0, familyAuth_1.assertFamilyAccess)(member, input.familyId, 'Responsável não encontrado na família.');
            }
            const dataInicio = input.dataInicio
                ? (0, dateUtils_1.normalizeCalendarDate)(input.dataInicio)
                : (0, dateUtils_1.normalizeCalendarDate)(new Date());
            const recorrencia = yield this.prisma.recorrencia.create({
                data: {
                    descricao: cleanDesc,
                    valor: input.valor,
                    categoria: input.categoria || 'Contas e serviços',
                    tipoCadastro: input.tipoCadastro,
                    diaVencimento: dia,
                    responsavelScope: scope,
                    responsavelUserId: respUserId,
                    ativa: true,
                    dataInicio,
                    dataFim: input.dataFim ? (0, dateUtils_1.normalizeCalendarDate)(input.dataFim) : null,
                    userId: input.userId,
                    familyId: input.familyId,
                },
                include: {
                    responsavelUser: {
                        select: { id: true, name: true, displayName: true, avatarColor: true },
                    },
                },
            });
            yield this.gerarContasDoMes(input.familyId, (0, dateUtils_1.getCompetenciaMes)(dataInicio));
            return recorrencia;
        });
    }
    update(input) {
        return __awaiter(this, void 0, void 0, function* () {
            var _a;
            const existing = yield this.prisma.recorrencia.findUnique({ where: { id: input.id } });
            (0, familyAuth_1.assertFamilyAccess)(existing, input.familyId, 'Conta fixa não encontrada.');
            const data = {};
            if (input.descricao !== undefined)
                data.descricao = input.descricao.trim();
            if (input.valor !== undefined) {
                if (input.valor <= 0)
                    throw new AppError_1.AppError('Valor deve ser positivo.', 400);
                data.valor = input.valor;
            }
            if (input.categoria !== undefined)
                data.categoria = input.categoria;
            if (input.tipoCadastro !== undefined)
                data.tipoCadastro = input.tipoCadastro;
            if (input.diaVencimento !== undefined) {
                data.diaVencimento = Math.min(31, Math.max(1, Math.round(input.diaVencimento)));
            }
            if (input.ativa !== undefined)
                data.ativa = input.ativa;
            if (input.responsavelScope !== undefined) {
                const scope = input.responsavelScope === 'INDIVIDUAL' ? 'INDIVIDUAL' : 'CASA';
                data.responsavelScope = scope;
                data.responsavelUserId = scope === 'INDIVIDUAL' ? (_a = input.responsavelUserId) !== null && _a !== void 0 ? _a : null : null;
            }
            return this.prisma.recorrencia.update({
                where: { id: input.id },
                data,
                include: {
                    responsavelUser: {
                        select: { id: true, name: true, displayName: true, avatarColor: true },
                    },
                },
            });
        });
    }
    toggle(id, familyId) {
        return __awaiter(this, void 0, void 0, function* () {
            const existing = yield this.prisma.recorrencia.findUnique({ where: { id } });
            (0, familyAuth_1.assertFamilyAccess)(existing, familyId, 'Conta fixa não encontrada.');
            return this.prisma.recorrencia.update({
                where: { id },
                data: { ativa: !existing.ativa },
                include: {
                    responsavelUser: {
                        select: { id: true, name: true, displayName: true, avatarColor: true },
                    },
                },
            });
        });
    }
    remove(id, familyId) {
        return __awaiter(this, void 0, void 0, function* () {
            const existing = yield this.prisma.recorrencia.findUnique({ where: { id } });
            (0, familyAuth_1.assertFamilyAccess)(existing, familyId, 'Conta fixa não encontrada.');
            yield this.prisma.recorrencia.delete({ where: { id } });
            return { message: 'Conta fixa excluída com sucesso.' };
        });
    }
    gerarContasDoMes(familyId, mes) {
        return __awaiter(this, void 0, void 0, function* () {
            const { year, monthIndex0, start, end } = (0, dateUtils_1.parseMonthRange)(mes);
            const [recorrenciasAtivas, contasExistentes] = yield Promise.all([
                this.prisma.recorrencia.findMany({
                    where: { familyId, ativa: true },
                }),
                this.prisma.conta.findMany({
                    where: {
                        familyId,
                        competenciaMes: mes,
                        recorrenciaId: { not: null },
                    },
                    select: { recorrenciaId: true },
                }),
            ]);
            const jaGeradas = new Set(contasExistentes.map((c) => c.recorrenciaId).filter(Boolean));
            const contasCriadas = [];
            for (const rec of recorrenciasAtivas) {
                if (jaGeradas.has(rec.id))
                    continue;
                if (rec.dataInicio > end)
                    continue;
                if (rec.dataFim && rec.dataFim < start)
                    continue;
                const dataRegistro = (0, dateUtils_1.makeDateInMonth)(year, monthIndex0, rec.diaVencimento);
                const created = yield this.prisma.conta.create({
                    data: {
                        descricao: rec.descricao,
                        dataRegistro,
                        pagamento: false,
                        valor: rec.valor,
                        categoria: rec.categoria,
                        tipoCadastro: rec.tipoCadastro,
                        isParcelado: false,
                        parcelaAtual: null,
                        parcelasTotal: null,
                        idCompra: null,
                        recorrenciaId: rec.id,
                        competenciaMes: mes,
                        responsavelScope: rec.responsavelScope,
                        responsavelUserId: rec.responsavelUserId,
                        userId: rec.userId,
                        familyId,
                    },
                });
                contasCriadas.push(created);
            }
            return {
                mes,
                createdCount: contasCriadas.length,
                contasCriadas,
            };
        });
    }
}
exports.RecorrenciaService = RecorrenciaService;
