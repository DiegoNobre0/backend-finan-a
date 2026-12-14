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
exports.authMiddleware = void 0;
exports.createAuthMiddleware = createAuthMiddleware;
const prisma_1 = __importDefault(require("../prisma"));
function createAuthMiddleware(prisma = prisma_1.default) {
    return function authMiddleware(request, reply) {
        return __awaiter(this, void 0, void 0, function* () {
            var _a, _b;
            try {
                yield request.jwtVerify();
                const payload = request.user;
                if (!(payload === null || payload === void 0 ? void 0 : payload.sub)) {
                    return reply.status(401).send({ message: 'Não autorizado: Token inválido.' });
                }
                let familyId = payload.familyId;
                let name = (_a = payload.name) !== null && _a !== void 0 ? _a : '';
                let email = (_b = payload.email) !== null && _b !== void 0 ? _b : '';
                if (!familyId) {
                    const dbUser = yield prisma.user.findUnique({
                        where: { id: payload.sub },
                        select: { familyId: true, name: true, email: true },
                    });
                    if (!(dbUser === null || dbUser === void 0 ? void 0 : dbUser.familyId)) {
                        return reply.status(401).send({ message: 'Não autorizado: Usuário sem família vinculada.' });
                    }
                    familyId = dbUser.familyId;
                    name = dbUser.name;
                    email = dbUser.email;
                }
                request.auth = {
                    userId: payload.sub,
                    familyId,
                    name,
                    email,
                };
            }
            catch (_c) {
                return reply.status(401).send({ message: 'Não autorizado: Token inválido ou expirado.' });
            }
        });
    };
}
exports.authMiddleware = createAuthMiddleware();
