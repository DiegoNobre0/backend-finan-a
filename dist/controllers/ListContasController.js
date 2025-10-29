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
exports.ListContasController = void 0;
const ListContasService_1 = require("../services/ListContasService");
class ListContasController {
    handle(request, reply) {
        return __awaiter(this, void 0, void 0, function* () {
            // 1. Pegamos o ID do usuário (subject 'sub') de dentro do token
            const { sub } = request.user;
            // 2. Instanciamos o serviço
            const listContasService = new ListContasService_1.ListContasService();
            // 3. Executamos o serviço, passando o ID do usuário
            const contas = yield listContasService.execute({ userId: sub });
            return reply.send(contas);
        });
    }
}
exports.ListContasController = ListContasController;
