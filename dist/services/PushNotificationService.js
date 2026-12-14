"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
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
var _a;
Object.defineProperty(exports, "__esModule", { value: true });
exports.PushNotificationService = void 0;
const webpushModule = __importStar(require("web-push"));
const prisma_1 = __importDefault(require("../prisma"));
const AppError_1 = require("../errors/AppError");
const webpush = (_a = webpushModule.default) !== null && _a !== void 0 ? _a : webpushModule;
let vapidConfigured = false;
function ensureVapidConfigured() {
    const publicKey = process.env.VAPID_PUBLIC_KEY;
    const privateKey = process.env.VAPID_PRIVATE_KEY;
    const subject = process.env.VAPID_SUBJECT || 'mailto:contato@nobre.app';
    if (!publicKey || !privateKey) {
        return false;
    }
    if (!vapidConfigured) {
        webpush.setVapidDetails(subject, publicKey, privateKey);
        vapidConfigured = true;
    }
    return true;
}
class PushNotificationService {
    constructor(prisma = prisma_1.default, sender) {
        this.prisma = prisma;
        this.sender = sender;
    }
    getVapidConfig() {
        const publicKey = process.env.VAPID_PUBLIC_KEY || null;
        const enabled = Boolean(publicKey && process.env.VAPID_PRIVATE_KEY);
        return { publicKey, enabled };
    }
    subscribe(_a) {
        return __awaiter(this, arguments, void 0, function* ({ userId, familyId, endpoint, keys, deviceLabel }) {
            if (!endpoint || !(keys === null || keys === void 0 ? void 0 : keys.p256dh) || !(keys === null || keys === void 0 ? void 0 : keys.auth)) {
                throw new AppError_1.AppError('Dados de inscrição Push inválidos.', 400);
            }
            return this.prisma.pushSubscription.upsert({
                where: { endpoint },
                create: {
                    endpoint,
                    p256dh: keys.p256dh,
                    auth: keys.auth,
                    deviceLabel: (deviceLabel === null || deviceLabel === void 0 ? void 0 : deviceLabel.trim()) || 'Dispositivo',
                    userId,
                    familyId,
                },
                update: {
                    p256dh: keys.p256dh,
                    auth: keys.auth,
                    deviceLabel: (deviceLabel === null || deviceLabel === void 0 ? void 0 : deviceLabel.trim()) || 'Dispositivo',
                    userId,
                    familyId,
                },
            });
        });
    }
    unsubscribe(userId, endpoint) {
        return __awaiter(this, void 0, void 0, function* () {
            if (!endpoint) {
                throw new AppError_1.AppError('Endpoint é obrigatório.', 400);
            }
            const existing = yield this.prisma.pushSubscription.findUnique({ where: { endpoint } });
            if (!existing || existing.userId !== userId) {
                return { removed: false };
            }
            yield this.prisma.pushSubscription.delete({ where: { endpoint } });
            return { removed: true };
        });
    }
    listUserDevices(userId) {
        return __awaiter(this, void 0, void 0, function* () {
            return this.prisma.pushSubscription.findMany({
                where: { userId },
                select: { id: true, endpoint: true, deviceLabel: true, createdAt: true, updatedAt: true },
                orderBy: { updatedAt: 'desc' },
            });
        });
    }
    sendToSubscriptions(subscriptions, payload) {
        return __awaiter(this, void 0, void 0, function* () {
            var _a;
            if (subscriptions.length === 0) {
                return { sent: 0, failed: 0, removed: 0 };
            }
            const activeSender = (_a = this.sender) !== null && _a !== void 0 ? _a : (ensureVapidConfigured() ? webpush : null);
            if (!activeSender) {
                return { sent: 0, failed: 0, removed: 0 };
            }
            const angularNotificationPayload = JSON.stringify({
                notification: {
                    title: payload.title,
                    body: payload.body,
                    icon: 'assets/icons/icon-192x192.png',
                    badge: 'assets/icons/icon-192x192.png',
                    tag: payload.tag || 'financas-nobre',
                    data: {
                        url: payload.url || '/tabs/home',
                        onActionClick: {
                            default: {
                                operation: 'navigateLastFocusedOrOpen',
                                url: payload.url || '/tabs/home',
                            },
                        },
                    },
                },
            });
            let sent = 0;
            let failed = 0;
            let removed = 0;
            yield Promise.all(subscriptions.map((sub) => __awaiter(this, void 0, void 0, function* () {
                try {
                    yield activeSender.sendNotification({
                        endpoint: sub.endpoint,
                        keys: { p256dh: sub.p256dh, auth: sub.auth },
                    }, angularNotificationPayload);
                    sent += 1;
                }
                catch (err) {
                    failed += 1;
                    const statusCode = err === null || err === void 0 ? void 0 : err.statusCode;
                    if (statusCode === 404 || statusCode === 410) {
                        removed += 1;
                        yield this.prisma.pushSubscription.delete({ where: { id: sub.id } }).catch(() => undefined);
                    }
                }
            })));
            return { sent, failed, removed };
        });
    }
    sendTestToUser(userId) {
        return __awaiter(this, void 0, void 0, function* () {
            const subs = yield this.prisma.pushSubscription.findMany({ where: { userId } });
            if (subs.length === 0) {
                throw new AppError_1.AppError('Nenhum dispositivo com notificação ativada para este usuário.', 404);
            }
            const result = yield this.sendToSubscriptions(subs, {
                title: 'Finanças Nobre',
                body: 'Notificações ativadas neste celular! Você receberá alertas de vencimentos, orçamento e lançamentos.',
                url: '/tabs/home',
                tag: 'push-test',
            });
            return Object.assign(Object.assign({}, result), { totalDevices: subs.length });
        });
    }
    notifyPartner(familyId, actorUserId, payload) {
        return __awaiter(this, void 0, void 0, function* () {
            const partners = yield this.prisma.user.findMany({
                where: {
                    familyId,
                    id: { not: actorUserId },
                    notifyPartnerActivity: true,
                },
                select: { id: true },
            });
            if (partners.length === 0)
                return { sent: 0, failed: 0, removed: 0 };
            const subs = yield this.prisma.pushSubscription.findMany({
                where: {
                    familyId,
                    userId: { in: partners.map((p) => p.id) },
                },
            });
            return this.sendToSubscriptions(subs, payload);
        });
    }
    notifyFamily(familyId, payload) {
        return __awaiter(this, void 0, void 0, function* () {
            const subs = yield this.prisma.pushSubscription.findMany({
                where: { familyId },
            });
            return this.sendToSubscriptions(subs, payload);
        });
    }
}
exports.PushNotificationService = PushNotificationService;
