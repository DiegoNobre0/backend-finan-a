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
exports.UserService = void 0;
const bcryptjs_1 = require("bcryptjs");
const prisma_1 = __importDefault(require("../prisma"));
class UserService {
    login(_a) {
        return __awaiter(this, arguments, void 0, function* ({ email, password }) {
            // 1. Encontrar o usuário pelo e-mail
            const user = yield prisma_1.default.user.findUnique({
                where: { email },
            });
            if (!user) {
                throw new Error('E-mail ou senha inválidos.');
            }
            // 2. Comparar a senha enviada com o hash salvo no banco
            const isPasswordCorrect = yield (0, bcryptjs_1.compare)(password, user.password);
            if (!isPasswordCorrect) {
                throw new Error('E-mail ou senha inválidos.');
                // (Usamos a mesma msg de erro para não dar dicas a hackers)
            }
            // 3. Se deu tudo certo, retornamos o usuário
            // (O controller vai usar isso para gerar o token)
            return user;
        });
    }
    // Método para criar um novo usuário
    create(_a) {
        return __awaiter(this, arguments, void 0, function* ({ name, email, password }) {
            // 1. Verificar se o e-mail já está em uso
            const emailAlreadyExists = yield prisma_1.default.user.findUnique({
                where: { email },
            });
            if (emailAlreadyExists) {
                // Usar 'throw new Error' permite que o controller capture o erro
                throw new Error('Este e-mail já está em uso.');
            }
            // 2. Criptografar a senha (nunca salve a senha pura!)
            const passwordHash = yield (0, bcryptjs_1.hash)(password, 8); // 8 "rounds" de salt
            // 3. Criar o usuário no banco de dados
            const user = yield prisma_1.default.user.create({
                data: {
                    name,
                    email,
                    password: passwordHash,
                },
            });
            // Retornamos o usuário criado (sem a senha)
            // O Prisma não retorna a senha por padrão, o que é bom,
            // mas se retornasse, teríamos que removê-la aqui.
            return user;
        });
    }
}
exports.UserService = UserService;
