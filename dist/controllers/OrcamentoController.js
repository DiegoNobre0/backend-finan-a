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
exports.OrcamentoController = void 0;
const prisma_1 = __importDefault(require("../prisma"));
const OrcamentoService_1 = require("../services/OrcamentoService");
const auth_1 = require("../types/auth");
class OrcamentoController {
    constructor(prisma = prisma_1.default) {
        this.service = new OrcamentoService_1.OrcamentoService(prisma);
    }
    list(request, reply) {
        return __awaiter(this, void 0, void 0, function* () {
            const { familyId } = (0, auth_1.getAuthContext)(request);
            const { mes } = request.query;
            const items = yield this.service.listByMonth(familyId, mes);
            return reply.send(items);
        });
    }
    upsert(request, reply) {
        return __awaiter(this, void 0, void 0, function* () {
            const { familyId } = (0, auth_1.getAuthContext)(request);
            const body = request.body;
            const item = yield this.service.upsert(Object.assign({ familyId }, body));
            return reply.send(item);
        });
    }
    remove(request, reply) {
        return __awaiter(this, void 0, void 0, function* () {
            const { familyId } = (0, auth_1.getAuthContext)(request);
            const { id } = request.params;
            const result = yield this.service.remove(id, familyId);
            return reply.send(result);
        });
    }
}
exports.OrcamentoController = OrcamentoController;
