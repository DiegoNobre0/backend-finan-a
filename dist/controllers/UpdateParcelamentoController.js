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
exports.UpdateParcelamentoController = void 0;
const UpdateParcelamentoService_1 = require("../services/UpdateParcelamentoService");
class UpdateParcelamentoController {
    handle(request, reply) {
        return __awaiter(this, void 0, void 0, function* () {
            const { sub } = request.user; // ID do usuário
            const { id } = request.params; // ID da parcela clicada
            const { descricao, categoria } = request.body; // Dados do corpo
            const updateParcelamentoService = new UpdateParcelamentoService_1.UpdateParcelamentoService();
            const result = yield updateParcelamentoService.execute({
                contaId: id,
                userId: sub,
                descricao,
                categoria
            });
            return reply.send(result);
        });
    }
}
exports.UpdateParcelamentoController = UpdateParcelamentoController;
