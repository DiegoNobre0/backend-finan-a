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
exports.GetSaldoEvolucaoController = void 0;
const GetSaldoEvolucaoService_1 = require("../services/GetSaldoEvolucaoService");
class GetSaldoEvolucaoController {
    handle(request, reply) {
        return __awaiter(this, void 0, void 0, function* () {
            const { sub } = request.user; // ID do usuário
            // Pega as datas dos query parameters (ex: /saldo-evolucao?startDate=...&endDate=...)
            const { startDate, endDate } = request.query;
            const getSaldoEvolucaoService = new GetSaldoEvolucaoService_1.GetSaldoEvolucaoService();
            try {
                const saldoEvolucao = yield getSaldoEvolucaoService.execute({ userId: sub, startDate, endDate });
                return reply.send(saldoEvolucao);
            }
            catch (error) {
                const message = error instanceof Error ? error.message : 'Erro ao buscar evolução do saldo';
                return reply.status(400).send({ message });
            }
        });
    }
}
exports.GetSaldoEvolucaoController = GetSaldoEvolucaoController;
