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
const routes_1 = require("./routes");
const dotenv_1 = __importDefault(require("dotenv"));
const jwt_1 = __importDefault(require("@fastify/jwt"));
dotenv_1.default.config();
function buildApp() {
    return __awaiter(this, void 0, void 0, function* () {
        const app = (0, fastify_1.default)({ logger: true });
        app.setErrorHandler((error, request, reply) => {
            reply.code(400).send({ message: error.message });
        });
        yield app.register(cors_1.default);
        yield app.register(jwt_1.default, {
            secret: process.env.JWT_SECRET,
        });
        yield app.register(routes_1.routes);
        return app;
    });
}
// Modo local (npm run dev)
if (process.env.NODE_ENV !== "production") {
    const start = () => __awaiter(void 0, void 0, void 0, function* () {
        const app = yield buildApp();
        try {
            yield app.listen({ port: 3333 });
            console.log("🚀 Servidor rodando em http://localhost:3333");
        }
        catch (err) {
            console.error(err);
            process.exit(1);
        }
    });
    start();
}
// Modo serverless (Vercel)
function handler(req, res) {
    return __awaiter(this, void 0, void 0, function* () {
        const app = yield buildApp();
        yield app.ready();
        app.server.emit("request", req, res);
    });
}
