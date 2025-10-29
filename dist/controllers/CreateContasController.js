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
exports.CreateContaController = void 0;
const CreateContasService_1 = require("../services/CreateContasService"); // Use o seu serviço
class CreateContaController {
    handle(request, reply) {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                // 1. Pegamos o ID do usuário
                const { sub } = request.user;
                // 2. Pegamos os dados do corpo
                const body = request.body;
                // 3. Instanciamos o serviço
                const createContaService = new CreateContasService_1.CreateContasService();
                // 4. Executamos, combinando o body com o userId
                //    e convertendo a data string para objeto Date
                const conta = yield createContaService.execute({
                    descricao: body.descricao,
                    dataRegistro: new Date(body.dataRegistro), // Convertendo string para Date
                    pagamento: body.pagamento,
                    valorTotal: body.valorTotal, // Usando valorTotal
                    categoria: body.categoria,
                    tipoCadastro: body.tipoCadastro,
                    isParcelado: body.isParcelado,
                    parcelasTotal: body.parcelasTotal,
                    userId: sub, // Adicionamos o ID do dono
                });
                return reply.status(201).send(conta);
            }
            catch (error) {
                // Tratamento de erro (caso 'new Date()' falhe ou outro erro ocorra)
                const errorMessage = error instanceof Error ? error.message : 'Erro ao criar conta';
                return reply.status(400).send({ message: errorMessage });
            }
        });
    }
}
exports.CreateContaController = CreateContaController;
