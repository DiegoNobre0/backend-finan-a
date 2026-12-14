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
exports.RecorrenciaController = void 0;
const prisma_1 = __importDefault(require("../prisma"));
const RecorrenciaService_1 = require("../services/RecorrenciaService");
const auth_1 = require("../types/auth");
const dateUtils_1 = require("../utils/dateUtils");
class RecorrenciaController {
    constructor(prisma = prisma_1.default) {
        this.service = new RecorrenciaService_1.RecorrenciaService(prisma);
    }
    list(request, reply) {
        return __awaiter(this, void 0, void 0, function* () {
            const { familyId } = (0, auth_1.getAuthContext)(request);
            const items = yield this.service.list(familyId);
            return reply.send(items);
        });
    }
    create(request, reply) {
        return __awaiter(this, void 0, void 0, function* () {
            const { userId, familyId } = (0, auth_1.getAuthContext)(request);
            const body = request.body;
            const created = yield this.service.create(Object.assign(Object.assign({}, body), { userId,
                familyId }));
            return reply.status(201).send(created);
        });
    }
    update(request, reply) {
        return __awaiter(this, void 0, void 0, function* () {
            const { familyId } = (0, auth_1.getAuthContext)(request);
            const { id } = request.params;
            const body = request.body;
            const updated = yield this.service.update(Object.assign({ id, familyId }, body));
            return reply.send(updated);
        });
    }
    toggle(request, reply) {
        return __awaiter(this, void 0, void 0, function* () {
            const { familyId } = (0, auth_1.getAuthContext)(request);
            const { id } = request.params;
            const updated = yield this.service.toggle(id, familyId);
            return reply.send(updated);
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
    gerarMes(request, reply) {
        return __awaiter(this, void 0, void 0, function* () {
            var _a;
            const { familyId } = (0, auth_1.getAuthContext)(request);
            const body = (_a = request.body) !== null && _a !== void 0 ? _a : {};
            const mes = body.mes || (0, dateUtils_1.getCompetenciaMes)(new Date());
            const result = yield this.service.gerarContasDoMes(familyId, mes);
            return reply.send(result);
        });
    }
}
exports.RecorrenciaController = RecorrenciaController;
