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
exports.DeleteTarefaService = void 0;
const prisma_1 = __importDefault(require("../prisma"));
const familyAuth_1 = require("../utils/familyAuth");
class DeleteTarefaService {
    constructor(prisma = prisma_1.default) {
        this.prisma = prisma;
    }
    execute(_a) {
        return __awaiter(this, arguments, void 0, function* ({ tarefaId, familyId }) {
            const tarefa = yield this.prisma.tarefa.findUnique({ where: { id: tarefaId } });
            (0, familyAuth_1.assertFamilyAccess)(tarefa, familyId, 'Tarefa não encontrada.');
            yield this.prisma.tarefa.delete({ where: { id: tarefaId } });
            return { message: 'Tarefa deletada com sucesso.' };
        });
    }
}
exports.DeleteTarefaService = DeleteTarefaService;
