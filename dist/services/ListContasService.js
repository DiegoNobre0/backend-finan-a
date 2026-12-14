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
exports.ListContasService = void 0;
const prisma_1 = __importDefault(require("../prisma"));
const dateUtils_1 = require("../utils/dateUtils");
class ListContasService {
    constructor(prisma = prisma_1.default) {
        this.prisma = prisma;
    }
    execute(_a) {
        return __awaiter(this, arguments, void 0, function* ({ familyId, responsavelScope, responsavelUserId, mes }) {
            const where = { familyId };
            if (responsavelScope === 'CASA') {
                where.responsavelScope = 'CASA';
            }
            else if (responsavelUserId) {
                where.responsavelScope = 'INDIVIDUAL';
                where.responsavelUserId = responsavelUserId;
            }
            if (mes) {
                const { start, end } = (0, dateUtils_1.parseMonthRange)(mes);
                where.dataRegistro = { gte: start, lte: end };
            }
            return this.prisma.conta.findMany({
                where,
                include: {
                    responsavelUser: {
                        select: { id: true, name: true, displayName: true, avatarColor: true },
                    },
                    user: {
                        select: { id: true, name: true, displayName: true, avatarColor: true },
                    },
                },
                orderBy: [{ dataRegistro: 'desc' }, { createdAt: 'desc' }],
            });
        });
    }
}
exports.ListContasService = ListContasService;
