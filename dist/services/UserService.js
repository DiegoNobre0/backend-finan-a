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
exports.UserService = void 0;
const crypto_1 = __importDefault(require("crypto"));
const bcryptjs_1 = require("bcryptjs");
const prisma_1 = __importDefault(require("../prisma"));
const AppError_1 = require("../errors/AppError");
const FamilyService_1 = require("./FamilyService");
const PasswordRecoveryEmailService_1 = require("./PasswordRecoveryEmailService");
const USER_PUBLIC_SELECT = {
    id: true,
    email: true,
    name: true,
    displayName: true,
    avatarColor: true,
    familyRole: true,
    notifyPartnerActivity: true,
    familyId: true,
    family: {
        select: {
            id: true,
            name: true,
            inviteCode: true,
            members: {
                select: {
                    id: true,
                    name: true,
                    displayName: true,
                    avatarColor: true,
                    familyRole: true,
                },
                orderBy: { createdAt: 'asc' },
            },
        },
    },
};
function hashResetCode(code) {
    return crypto_1.default.createHash('sha256').update(code.trim()).digest('hex');
}
class UserService {
    constructor(prisma = prisma_1.default, recoveryEmailSender = new PasswordRecoveryEmailService_1.PasswordRecoveryEmailService()) {
        this.prisma = prisma;
        this.recoveryEmailSender = recoveryEmailSender;
    }
    login(_a) {
        return __awaiter(this, arguments, void 0, function* ({ identifier, name, password }) {
            const loginKey = (identifier || name || '').trim();
            if (!loginKey || !password) {
                throw new AppError_1.AppError('Usuário/e-mail e senha são obrigatórios.', 400);
            }
            const user = yield this.prisma.user.findFirst({
                where: {
                    OR: [{ name: loginKey }, { email: loginKey.toLowerCase() }],
                },
            });
            if (!user) {
                throw new AppError_1.AppError('Usuário ou senha inválidos.', 401);
            }
            const isPasswordCorrect = yield (0, bcryptjs_1.compare)(password, user.password);
            if (!isPasswordCorrect) {
                throw new AppError_1.AppError('Usuário ou senha inválidos.', 401);
            }
            return this.getById(user.id);
        });
    }
    create(_a) {
        return __awaiter(this, arguments, void 0, function* ({ name, email, password, displayName, avatarColor, familyName, inviteCode, }) {
            const cleanName = name === null || name === void 0 ? void 0 : name.trim();
            const cleanEmail = email === null || email === void 0 ? void 0 : email.trim().toLowerCase();
            if (!cleanName || !cleanEmail || !password) {
                throw new AppError_1.AppError('Nome de usuário, e-mail e senha são obrigatórios.', 400);
            }
            if (password.length < 6) {
                throw new AppError_1.AppError('A senha deve ter no mínimo 6 caracteres.', 400);
            }
            const [emailExists, nameExists] = yield Promise.all([
                this.prisma.user.findUnique({ where: { email: cleanEmail } }),
                this.prisma.user.findUnique({ where: { name: cleanName } }),
            ]);
            if (emailExists) {
                throw new AppError_1.AppError('Este e-mail já está em uso.', 409);
            }
            if (nameExists) {
                throw new AppError_1.AppError('Este nome de usuário já está em uso.', 409);
            }
            const passwordHash = yield (0, bcryptjs_1.hash)(password, 8);
            const cleanDisplayName = (displayName === null || displayName === void 0 ? void 0 : displayName.trim()) || cleanName;
            const cleanInvite = inviteCode === null || inviteCode === void 0 ? void 0 : inviteCode.trim().toUpperCase();
            let targetFamilyId;
            let familyRole = 'OWNER';
            let createdFamilyId = null;
            if (cleanInvite) {
                const family = yield this.prisma.family.findUnique({
                    where: { inviteCode: cleanInvite },
                });
                if (!family) {
                    throw new AppError_1.AppError('Código de convite da família inválido ou não encontrado.', 404);
                }
                targetFamilyId = family.id;
                familyRole = 'MEMBER';
            }
            else {
                const familyService = new FamilyService_1.FamilyService(this.prisma);
                const generatedCode = yield familyService.generateUniqueInviteCode();
                const createdFamily = yield this.prisma.family.create({
                    data: {
                        name: (familyName === null || familyName === void 0 ? void 0 : familyName.trim()) || `Família ${cleanDisplayName}`,
                        inviteCode: generatedCode,
                    },
                });
                targetFamilyId = createdFamily.id;
                createdFamilyId = createdFamily.id;
            }
            try {
                return yield this.prisma.user.create({
                    data: {
                        name: cleanName,
                        email: cleanEmail,
                        displayName: cleanDisplayName,
                        avatarColor: (avatarColor === null || avatarColor === void 0 ? void 0 : avatarColor.trim()) || (familyRole === 'OWNER' ? '#0F172A' : '#0EA5E9'),
                        password: passwordHash,
                        familyRole,
                        familyId: targetFamilyId,
                    },
                    select: USER_PUBLIC_SELECT,
                });
            }
            catch (error) {
                if (createdFamilyId) {
                    yield this.prisma.family.delete({ where: { id: createdFamilyId } }).catch(() => undefined);
                }
                throw error;
            }
        });
    }
    getById(id) {
        return __awaiter(this, void 0, void 0, function* () {
            return this.prisma.user.findUnique({
                where: { id },
                select: USER_PUBLIC_SELECT,
            });
        });
    }
    update(id, data) {
        return __awaiter(this, void 0, void 0, function* () {
            const updateData = {};
            if (data.displayName !== undefined) {
                const trimmed = data.displayName.trim();
                if (!trimmed) {
                    throw new AppError_1.AppError('Nome de exibição não pode ficar vazio.', 400);
                }
                updateData.displayName = trimmed;
            }
            if (data.avatarColor !== undefined) {
                updateData.avatarColor = data.avatarColor.trim() || '#0F172A';
            }
            if (data.notifyPartnerActivity !== undefined) {
                updateData.notifyPartnerActivity = Boolean(data.notifyPartnerActivity);
            }
            return this.prisma.user.update({
                where: { id },
                data: updateData,
                select: USER_PUBLIC_SELECT,
            });
        });
    }
    requestPasswordReset(email) {
        return __awaiter(this, void 0, void 0, function* () {
            const cleanEmail = email === null || email === void 0 ? void 0 : email.trim().toLowerCase();
            if (!cleanEmail || !/\S+@\S+\.\S+/.test(cleanEmail)) {
                throw new AppError_1.AppError('Informe um e-mail válido.', 400);
            }
            const user = yield this.prisma.user.findUnique({ where: { email: cleanEmail } });
            if (!user) {
                return {
                    message: 'Se este e-mail estiver cadastrado, enviaremos seu usuário e o código de troca.',
                    delivered: false,
                };
            }
            const code = String(crypto_1.default.randomInt(100000, 1000000));
            const resetCodeHash = hashResetCode(code);
            const resetCodeExpiresAt = new Date(Date.now() + 15 * 60 * 1000);
            yield this.prisma.user.update({
                where: { id: user.id },
                data: { resetCodeHash, resetCodeExpiresAt },
            });
            const emailResult = yield this.recoveryEmailSender.sendRecoveryEmail({
                to: user.email,
                displayName: user.displayName || user.name,
                username: user.name,
                code,
            });
            return {
                message: emailResult.delivered
                    ? 'Enviamos seu usuário de login e o código de 6 dígitos para o seu e-mail.'
                    : 'SMTP não configurado localmente: o código foi gerado no log do servidor.',
                delivered: emailResult.delivered,
            };
        });
    }
    resetPassword(_a) {
        return __awaiter(this, arguments, void 0, function* ({ email, code, newPassword, }) {
            const cleanEmail = email === null || email === void 0 ? void 0 : email.trim().toLowerCase();
            const cleanCode = code === null || code === void 0 ? void 0 : code.trim();
            if (!cleanEmail || !cleanCode || !newPassword) {
                throw new AppError_1.AppError('E-mail, código e nova senha são obrigatórios.', 400);
            }
            if (newPassword.length < 6) {
                throw new AppError_1.AppError('A nova senha deve ter no mínimo 6 caracteres.', 400);
            }
            const user = yield this.prisma.user.findUnique({ where: { email: cleanEmail } });
            if (!user || !user.resetCodeHash || !user.resetCodeExpiresAt) {
                throw new AppError_1.AppError('Código inválido ou expirado.', 400);
            }
            if (new Date(user.resetCodeExpiresAt) <= new Date()) {
                throw new AppError_1.AppError('Código expirado. Solicite um novo código.', 400);
            }
            const providedHash = Buffer.from(hashResetCode(cleanCode), 'hex');
            const storedHash = Buffer.from(user.resetCodeHash, 'hex');
            if (providedHash.length !== storedHash.length ||
                !crypto_1.default.timingSafeEqual(providedHash, storedHash)) {
                throw new AppError_1.AppError('Código inválido.', 400);
            }
            const passwordHash = yield (0, bcryptjs_1.hash)(newPassword, 8);
            yield this.prisma.user.update({
                where: { id: user.id },
                data: {
                    password: passwordHash,
                    resetCodeHash: null,
                    resetCodeExpiresAt: null,
                },
            });
            return { message: 'Senha redefinida com sucesso! Já pode entrar.' };
        });
    }
    changePassword(_a) {
        return __awaiter(this, arguments, void 0, function* ({ userId, currentPassword, newPassword, }) {
            if (!currentPassword || !newPassword) {
                throw new AppError_1.AppError('Informe a senha atual e a nova senha.', 400);
            }
            if (newPassword.length < 6) {
                throw new AppError_1.AppError('A nova senha deve ter no mínimo 6 caracteres.', 400);
            }
            const user = yield this.prisma.user.findUnique({ where: { id: userId } });
            if (!user) {
                throw new AppError_1.AppError('Usuário não encontrado.', 404);
            }
            const valid = yield (0, bcryptjs_1.compare)(currentPassword, user.password);
            if (!valid) {
                throw new AppError_1.AppError('Senha atual incorreta.', 401);
            }
            const passwordHash = yield (0, bcryptjs_1.hash)(newPassword, 8);
            yield this.prisma.user.update({
                where: { id: userId },
                data: { password: passwordHash },
            });
            return { message: 'Senha alterada com sucesso!' };
        });
    }
}
exports.UserService = UserService;
