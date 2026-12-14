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
exports.ListTarefasService = void 0;
const prisma_1 = __importDefault(require("../prisma"));
class ListTarefasService {
    constructor(prisma = prisma_1.default) {
        this.prisma = prisma;
    }
    execute(_a) {
        return __awaiter(this, arguments, void 0, function* ({ familyId }) {
            return this.prisma.tarefa.findMany({
                where: { familyId },
                include: {
                    assignedTo: {
                        select: { id: true, name: true, displayName: true, avatarColor: true },
                    },
                    user: {
                        select: { id: true, name: true, displayName: true, avatarColor: true },
                    },
                },
                orderBy: [{ concluida: 'asc' }, { dataVencimento: 'asc' }, { createdAt: 'desc' }],
            });
        });
    }
}
exports.ListTarefasService = ListTarefasService;
