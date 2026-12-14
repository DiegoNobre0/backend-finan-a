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
exports.buildApp = buildApp;
exports.default = handler;
const fastify_1 = __importDefault(require("fastify"));
const cors_1 = __importDefault(require("@fastify/cors"));
const jwt_1 = __importDefault(require("@fastify/jwt"));
const dotenv_1 = __importDefault(require("dotenv"));
const routes_1 = require("./routes");
const AppError_1 = require("./errors/AppError");
dotenv_1.default.config();
function buildApp() {
    return __awaiter(this, arguments, void 0, function* (options = {}) {
        var _a;
        const app = (0, fastify_1.default)({ logger: (_a = options.logger) !== null && _a !== void 0 ? _a : process.env.NODE_ENV !== 'test' });
        app.setErrorHandler((error, _request, reply) => {
            if (error instanceof AppError_1.AppError) {
                return reply.status(error.statusCode).send({ message: error.message });
            }
            const statusCode = error === null || error === void 0 ? void 0 : error.statusCode;
            const message = error instanceof Error ? error.message : 'Erro interno do servidor.';
            return reply.status(statusCode && statusCode >= 400 ? statusCode : 500).send({ message });
        });
        yield app.register(cors_1.default, {
            origin: true,
            methods: ['GET', 'HEAD', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
            allowedHeaders: ['Content-Type', 'Authorization'],
        });
        const secret = options.jwtSecret || process.env.JWT_SECRET || 'dev-jwt-secret-change-in-prod';
        yield app.register(jwt_1.default, { secret });
        yield app.register(routes_1.routes, {
            prisma: options.prisma,
            webPushSender: options.webPushSender,
            recoveryEmailSender: options.recoveryEmailSender,
        });
        return app;
    });
}
if (require.main === module && process.env.NODE_ENV !== 'production') {
    const start = () => __awaiter(void 0, void 0, void 0, function* () {
        const app = yield buildApp({ logger: true });
        try {
            const port = Number(process.env.PORT || 3333);
            yield app.listen({ port, host: '0.0.0.0' });
            console.log(`Servidor rodando em http://localhost:${port}`);
        }
        catch (err) {
            console.error(err);
            process.exit(1);
        }
    });
    start();
}
let cachedAppPromise = null;
function getServerlessApp() {
    return __awaiter(this, void 0, void 0, function* () {
        if (!cachedAppPromise) {
            cachedAppPromise = (() => __awaiter(this, void 0, void 0, function* () {
                const app = yield buildApp({ logger: true });
                yield app.ready();
                return app;
            }))().catch((err) => {
                cachedAppPromise = null;
                throw err;
            });
        }
        return cachedAppPromise;
    });
}
function handler(req, res) {
    return __awaiter(this, void 0, void 0, function* () {
        const app = yield getServerlessApp();
        app.server.emit('request', req, res);
    });
}
