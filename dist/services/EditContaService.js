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
class UpdateContasService {
    execute(_a) {
        return __awaiter(this, arguments, void 0, function* ({ id, descricao, dataRegistro, pagamento, valor, categoria, tipoCadastro }) {
            // Verifica se a conta existe
            const contaExists = yield prisma_1.default.conta.findUnique({
                where: { id }
            });
            if (!contaExists) {
                throw new Error('Conta não encontrada!');
            }
            // Atualiza os dados
            const updatedConta = yield prisma_1.default.conta.update({
                where: { id },
                data: Object.assign(Object.assign(Object.assign(Object.assign(Object.assign(Object.assign({}, (descricao && { descricao })), (dataRegistro && { dataRegistro })), (pagamento !== undefined && { pagamento })), (valor && { valor })), (categoria && { categoria })), (tipoCadastro && { tipoCadastro }))
            });
            return updatedConta;
        });
    }
}
exports.UpdateContasService = UpdateContasService;
