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
exports.CreateTarefaService = void 0;
const prisma_1 = __importDefault(require("../prisma"));
const AppError_1 = require("../errors/AppError");
const familyAuth_1 = require("../utils/familyAuth");
const dateUtils_1 = require("../utils/dateUtils");
class CreateTarefaService {
    constructor(prisma = prisma_1.default, pushService) {
        this.prisma = prisma;
        this.pushService = pushService;
    }
    execute(_a) {
        return __awaiter(this, arguments, void 0, function* ({ descricao, dataVencimento, assignedToUserId, userId, familyId, }) {
            var _b, _c;
            const cleanDesc = descricao === null || descricao === void 0 ? void 0 : descricao.trim();
            if (!cleanDesc) {
                throw new AppError_1.AppError('Descrição é obrigatória.', 400);
            }
            if (assignedToUserId) {
                const member = yield this.prisma.user.findUnique({ where: { id: assignedToUserId } });
                (0, familyAuth_1.assertFamilyAccess)(member, familyId, 'Membro não pertence à família.');
            }
            const tarefa = yield this.prisma.tarefa.create({
                data: {
                    descricao: cleanDesc,
                    dataVencimento: dataVencimento ? (0, dateUtils_1.normalizeCalendarDate)(dataVencimento) : null,
                    concluida: false,
                    assignedToUserId: assignedToUserId || null,
                    userId,
                    familyId,
                },
                include: {
                    assignedTo: {
                        select: { id: true, name: true, displayName: true, avatarColor: true },
                    },
                    user: {
                        select: { id: true, name: true, displayName: true, avatarColor: true },
                    },
                },
            });
            if (this.pushService) {
                const actorName = ((_b = tarefa.user) === null || _b === void 0 ? void 0 : _b.displayName) || ((_c = tarefa.user) === null || _c === void 0 ? void 0 : _c.name) || 'Alguém';
                yield this.pushService
                    .notifyPartner(familyId, userId, {
                    title: `${actorName} adicionou uma tarefa`,
                    body: cleanDesc,
                    url: '/tabs/tarefas',
                    tag: `new-tarefa-${tarefa.id}`,
                })
                    .catch(() => undefined);
            }
            return tarefa;
        });
    }
}
exports.CreateTarefaService = CreateTarefaService;
