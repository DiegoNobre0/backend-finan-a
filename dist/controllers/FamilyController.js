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
exports.FamilyController = void 0;
const prisma_1 = __importDefault(require("../prisma"));
const FamilyService_1 = require("../services/FamilyService");
const auth_1 = require("../types/auth");
class FamilyController {
    constructor(prisma = prisma_1.default) {
        this.familyService = new FamilyService_1.FamilyService(prisma);
    }
    get(request, reply) {
        return __awaiter(this, void 0, void 0, function* () {
            const { familyId } = (0, auth_1.getAuthContext)(request);
            const family = yield this.familyService.getFamily(familyId);
            return reply.send(family);
        });
    }
    update(request, reply) {
        return __awaiter(this, void 0, void 0, function* () {
            const { familyId } = (0, auth_1.getAuthContext)(request);
            const { name } = request.body;
            const updated = yield this.familyService.updateFamily(familyId, name);
            return reply.send(updated);
        });
    }
    regenerateInvite(request, reply) {
        return __awaiter(this, void 0, void 0, function* () {
            const { familyId } = (0, auth_1.getAuthContext)(request);
            const updated = yield this.familyService.regenerateInvite(familyId);
            return reply.send(updated);
        });
    }
}
exports.FamilyController = FamilyController;
