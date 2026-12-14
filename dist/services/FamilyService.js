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
exports.FamilyService = void 0;
exports.buildInviteCode = buildInviteCode;
const crypto_1 = __importDefault(require("crypto"));
const prisma_1 = __importDefault(require("../prisma"));
const AppError_1 = require("../errors/AppError");
const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
function buildInviteCode() {
    const bytes = crypto_1.default.randomBytes(6);
    let suffix = '';
    for (let i = 0; i < 6; i++) {
        suffix += CODE_CHARS[bytes[i] % CODE_CHARS.length];
    }
    return `FAM-${suffix}`;
}
class FamilyService {
    constructor(prisma = prisma_1.default) {
        this.prisma = prisma;
    }
    generateUniqueInviteCode() {
        return __awaiter(this, void 0, void 0, function* () {
            for (let attempt = 0; attempt < 5; attempt++) {
                const code = buildInviteCode();
                const existing = yield this.prisma.family.findUnique({ where: { inviteCode: code } });
                if (!existing)
                    return code;
            }
            return `FAM-${crypto_1.default.randomBytes(4).toString('hex').toUpperCase()}`;
        });
    }
    getFamily(familyId) {
        return __awaiter(this, void 0, void 0, function* () {
            const family = yield this.prisma.family.findUnique({
                where: { id: familyId },
                include: {
                    members: {
                        select: {
                            id: true,
                            name: true,
                            displayName: true,
                            email: true,
                            avatarColor: true,
                            familyRole: true,
                            notifyPartnerActivity: true,
                        },
                        orderBy: { createdAt: 'asc' },
                    },
                },
            });
            if (!family) {
                throw new AppError_1.AppError('Família não encontrada.', 404);
            }
            return family;
        });
    }
    updateFamily(familyId, name) {
        return __awaiter(this, void 0, void 0, function* () {
            const trimmed = name === null || name === void 0 ? void 0 : name.trim();
            if (!trimmed) {
                throw new AppError_1.AppError('Nome da família é obrigatório.', 400);
            }
            return this.prisma.family.update({
                where: { id: familyId },
                data: { name: trimmed },
                include: {
                    members: {
                        select: {
                            id: true,
                            name: true,
                            displayName: true,
                            email: true,
                            avatarColor: true,
                            familyRole: true,
                            notifyPartnerActivity: true,
                        },
                    },
                },
            });
        });
    }
    regenerateInvite(familyId) {
        return __awaiter(this, void 0, void 0, function* () {
            const inviteCode = yield this.generateUniqueInviteCode();
            return this.prisma.family.update({
                where: { id: familyId },
                data: { inviteCode },
                select: { id: true, name: true, inviteCode: true },
            });
        });
    }
}
exports.FamilyService = FamilyService;
