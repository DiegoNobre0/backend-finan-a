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
exports.UserController = void 0;
const prisma_1 = __importDefault(require("../prisma"));
const UserService_1 = require("../services/UserService");
const auth_1 = require("../types/auth");
const AppError_1 = require("../errors/AppError");
class UserController {
    constructor(prisma = prisma_1.default) {
        this.userService = new UserService_1.UserService(prisma);
    }
    login(request, reply) {
        return __awaiter(this, void 0, void 0, function* () {
            const { identifier, name, password } = request.body;
            const user = yield this.userService.login({ identifier, name, password });
            if (!user) {
                throw new AppError_1.AppError('Usuário ou senha inválidos.', 401);
            }
            const token = yield reply.jwtSign({
                name: user.name,
                email: user.email,
                familyId: user.familyId,
            }, { sub: user.id, expiresIn: '30d' });
            return reply.status(200).send({ token, user });
        });
    }
    refresh(request, reply) {
        return __awaiter(this, void 0, void 0, function* () {
            const { userId } = (0, auth_1.getAuthContext)(request);
            const user = yield this.userService.getById(userId);
            if (!user) {
                throw new AppError_1.AppError('Usuário não encontrado.', 404);
            }
            const token = yield reply.jwtSign({
                name: user.name,
                email: user.email,
                familyId: user.familyId,
            }, { sub: user.id, expiresIn: '30d' });
            return reply.status(200).send({ token, user });
        });
    }
    create(request, reply) {
        return __awaiter(this, void 0, void 0, function* () {
            const body = request.body;
            const user = yield this.userService.create(body);
            return reply.status(201).send(user);
        });
    }
    getMe(request, reply) {
        return __awaiter(this, void 0, void 0, function* () {
            const { userId } = (0, auth_1.getAuthContext)(request);
            const user = yield this.userService.getById(userId);
            if (!user) {
                throw new AppError_1.AppError('Usuário não encontrado.', 404);
            }
            return reply.send(user);
        });
    }
    updateMe(request, reply) {
        return __awaiter(this, void 0, void 0, function* () {
            const { userId } = (0, auth_1.getAuthContext)(request);
            const { displayName, avatarColor, notifyPartnerActivity } = request.body;
            if (displayName === undefined &&
                avatarColor === undefined &&
                notifyPartnerActivity === undefined) {
                throw new AppError_1.AppError('Nenhum dado fornecido para atualização.', 400);
            }
            const updatedUser = yield this.userService.update(userId, {
                displayName,
                avatarColor,
                notifyPartnerActivity,
            });
            return reply.send(updatedUser);
        });
    }
}
exports.UserController = UserController;
