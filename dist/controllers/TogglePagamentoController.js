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
exports.TogglePagamentoController = void 0;
const TogglePagamentoService_1 = require("../services/TogglePagamentoService");
class TogglePagamentoController {
    handle(request, reply) {
        return __awaiter(this, void 0, void 0, function* () {
            const { sub } = request.user; // ID do usuário
            const { id } = request.params; // ID da conta
            const togglePagamentoService = new TogglePagamentoService_1.TogglePagamentoService();
            // O try/catch no server.ts pegará erros (404, 401)
            const contaAtualizada = yield togglePagamentoService.execute({ id: id, userId: sub });
            return reply.send(contaAtualizada);
        });
    }
}
exports.TogglePagamentoController = TogglePagamentoController;
