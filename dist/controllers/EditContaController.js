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
exports.EditContaController = void 0;
const prisma_1 = __importDefault(require("../prisma"));
const EditContaService_1 = require("../services/EditContaService");
const auth_1 = require("../types/auth");
class EditContaController {
    constructor(prisma = prisma_1.default, pushService) {
        this.service = new EditContaService_1.UpdateContasService(prisma, pushService);
    }
    handle(request, reply) {
        return __awaiter(this, void 0, void 0, function* () {
            const { familyId } = (0, auth_1.getAuthContext)(request);
            const { id } = request.params;
            const body = request.body;
            const updatedConta = yield this.service.execute(Object.assign({ id,
                familyId }, body));
            return reply.status(200).send(updatedConta);
        });
    }
}
exports.EditContaController = EditContaController;
