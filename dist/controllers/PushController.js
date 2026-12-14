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
exports.PushController = void 0;
const prisma_1 = __importDefault(require("../prisma"));
const PushNotificationService_1 = require("../services/PushNotificationService");
const auth_1 = require("../types/auth");
class PushController {
    constructor(prisma = prisma_1.default, pushService) {
        this.pushService = pushService !== null && pushService !== void 0 ? pushService : new PushNotificationService_1.PushNotificationService(prisma);
    }
    getVapidPublicKey(_request, reply) {
        return __awaiter(this, void 0, void 0, function* () {
            return reply.send(this.pushService.getVapidConfig());
        });
    }
    subscribe(request, reply) {
        return __awaiter(this, void 0, void 0, function* () {
            const { userId, familyId } = (0, auth_1.getAuthContext)(request);
            const { endpoint, keys, deviceLabel } = request.body;
            const subscription = yield this.pushService.subscribe({
                userId,
                familyId,
                endpoint,
                keys,
                deviceLabel,
            });
            return reply.status(201).send(subscription);
        });
    }
    unsubscribe(request, reply) {
        return __awaiter(this, void 0, void 0, function* () {
            const { userId } = (0, auth_1.getAuthContext)(request);
            const { endpoint } = request.body;
            const result = yield this.pushService.unsubscribe(userId, endpoint);
            return reply.send(result);
        });
    }
    listDevices(request, reply) {
        return __awaiter(this, void 0, void 0, function* () {
            const { userId } = (0, auth_1.getAuthContext)(request);
            const devices = yield this.pushService.listUserDevices(userId);
            return reply.send(devices);
        });
    }
    sendTest(request, reply) {
        return __awaiter(this, void 0, void 0, function* () {
            const { userId } = (0, auth_1.getAuthContext)(request);
            const result = yield this.pushService.sendTestToUser(userId);
            return reply.send(result);
        });
    }
}
exports.PushController = PushController;
