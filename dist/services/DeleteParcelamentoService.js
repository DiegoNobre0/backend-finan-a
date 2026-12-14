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
exports.DeleteParcelamentoService = void 0;
const prisma_1 = __importDefault(require("../prisma"));
const AppError_1 = require("../errors/AppError");
const familyAuth_1 = require("../utils/familyAuth");
class DeleteParcelamentoService {
    constructor(prisma = prisma_1.default) {
        this.prisma = prisma;
    }
    execute(_a) {
        return __awaiter(this, arguments, void 0, function* ({ contaId, familyId }) {
            const parcela = yield this.prisma.conta.findUnique({
                where: { id: contaId },
                select: { idCompra: true, familyId: true },
            });
            (0, familyAuth_1.assertFamilyAccess)(parcela, familyId, 'Parcela não encontrada.');
            if (!(parcela === null || parcela === void 0 ? void 0 : parcela.idCompra)) {
                throw new AppError_1.AppError('Esta não é uma conta parcelada.', 400);
            }
            const resultado = yield this.prisma.conta.deleteMany({
                where: {
                    idCompra: parcela.idCompra,
                    familyId,
                },
            });
            return { message: `${resultado.count} parcela(s) deletada(s) com sucesso.` };
        });
    }
}
exports.DeleteParcelamentoService = DeleteParcelamentoService;
