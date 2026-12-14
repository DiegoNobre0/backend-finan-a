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
exports.CreateContaController = void 0;
const prisma_1 = __importDefault(require("../prisma"));
const CreateContasService_1 = require("../services/CreateContasService");
const auth_1 = require("../types/auth");
class CreateContaController {
    constructor(prisma = prisma_1.default, pushService) {
        this.createContaService = new CreateContasService_1.CreateContasService(prisma, pushService);
    }
    handle(request, reply) {
        return __awaiter(this, void 0, void 0, function* () {
            var _a;
            const { userId, familyId } = (0, auth_1.getAuthContext)(request);
            const body = request.body;
            const conta = yield this.createContaService.execute({
                descricao: body.descricao,
                dataRegistro: body.dataRegistro,
                pagamento: body.pagamento,
                valorTotal: Number((_a = body.valorTotal) !== null && _a !== void 0 ? _a : body.valor),
                categoria: body.categoria,
                tipoCadastro: body.tipoCadastro,
                isParcelado: Boolean(body.isParcelado),
                parcelasTotal: body.parcelasTotal ? Number(body.parcelasTotal) : undefined,
                responsavelScope: body.responsavelScope,
                responsavelUserId: body.responsavelUserId,
                userId,
                familyId,
            });
            return reply.status(201).send(conta);
        });
    }
}
exports.CreateContaController = CreateContaController;
