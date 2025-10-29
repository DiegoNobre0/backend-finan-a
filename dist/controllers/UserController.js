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
Object.defineProperty(exports, "__esModule", { value: true });
exports.UserController = void 0;
const UserService_1 = require("../services/UserService");
class UserController {
    login(request, reply) {
        return __awaiter(this, void 0, void 0, function* () {
            const { email, password } = request.body;
            const userService = new UserService_1.UserService();
            try {
                // 1. Chama o serviço para validar o usuário e senha
                const user = yield userService.login({ email, password });
                // 2. Se o serviço NÃO deu erro, geramos o Token JWT
                // O 'reply.jwtSign' vem do plugin @fastify/jwt que registramos
                const token = yield reply.jwtSign({
                    // Dados que queremos guardar dentro do token
                    name: user.name,
                    email: user.email,
                }, {
                    // 'sub' (subject) é o ID do usuário, é o padrão do JWT
                    sub: user.id,
                    expiresIn: '7d', // Token expira em 7 dias
                });
                // 3. Retorna o token para o cliente
                return reply.status(200).send({ token });
            }
            catch (error) {
                const errorMessage = error instanceof Error ? error.message : 'Erro desconhecido';
                // Retorna 401 (Não Autorizado) se o login falhar
                return reply.status(401).send({ message: errorMessage });
            }
        });
    }
    // Método para lidar com a rota de criação
    create(request, reply) {
        return __awaiter(this, void 0, void 0, function* () {
            // 1. Pegar os dados do corpo da requisição
            const { name, email, password } = request.body; // (Vamos melhorar a validação depois)
            // 2. Instanciar o serviço
            const userService = new UserService_1.UserService();
            try {
                // 3. Chamar o serviço para executar a lógica
                const user = yield userService.create({ name, email, password });
                // 4. Retornar sucesso (201 - Created)
                return reply.status(201).send(user);
            }
            catch (error) {
                // 5. Se o serviço der um erro (ex: email duplicado), capturamos aqui
                const errorMessage = error instanceof Error ? error.message : 'Erro desconhecido';
                return reply.status(400).send({ message: errorMessage }); // 400 - Bad Request
            }
        });
    }
}
exports.UserController = UserController;
