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
exports.ListContasService = void 0;
const prisma_1 = __importDefault(require("../prisma"));
class ListContasService {
    // Agora 'execute' espera receber o userId
    execute(_a) {
        return __awaiter(this, arguments, void 0, function* ({ userId }) {
            if (!userId) {
                throw new Error("ID do usuário não fornecido.");
            }
            // A MUDANÇA: Adicionamos o 'where' para filtrar
            // pelo 'userId' que recebemos.
            const contas = yield prisma_1.default.conta.findMany({
                where: {
                    userId: userId,
                },
                // (Opcional) Ordenar pela data mais recente
                orderBy: {
                    dataRegistro: 'desc'
                }
            });
            return contas;
        });
    }
}
exports.ListContasService = ListContasService;
