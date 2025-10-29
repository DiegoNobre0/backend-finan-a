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
Object.defineProperty(exports, "__esModule", { value: true });
exports.routes = routes;
// Imports das CONTAS
const CreateContasController_1 = require("./controllers/CreateContasController");
const ListContasController_1 = require("./controllers/ListContasController");
const DeleteContaController_1 = require("./controllers/DeleteContaController");
const EditContaController_1 = require("./controllers/EditContaController");
const TogglePagamentoController_1 = require("./controllers/TogglePagamentoController"); // 1. Importe
const DeleteParcelamentoController_1 = require("./controllers/DeleteParcelamentoController"); // 1. Importe
const UpdateParcelamentoController_1 = require("./controllers/UpdateParcelamentoController"); // 1. Importe
const GetSaldoEvolucaoController_1 = require("./controllers/GetSaldoEvolucaoController"); // 1. Importe
const CheckContasVencendoService_1 = require("./services/CheckContasVencendoService"); // 1. Importe o serviço aqui
// Imports de Usuário e Auth
const UserController_1 = require("./controllers/UserController");
const authMiddleware_1 = require("./middlewares/authMiddleware");
function routes(fastify, options) {
    return __awaiter(this, void 0, void 0, function* () {
        // --- Instância dos Controllers ---
        const createContaController = new CreateContasController_1.CreateContaController();
        const listContasController = new ListContasController_1.ListContasController();
        const deleteContaController = new DeleteContaController_1.DeleteContaController();
        const editContaController = new EditContaController_1.EditContaController();
        const userController = new UserController_1.UserController();
        const togglePagamentoController = new TogglePagamentoController_1.TogglePagamentoController();
        const deleteParcelamentoController = new DeleteParcelamentoController_1.DeleteParcelamentoController();
        const updateParcelamentoController = new UpdateParcelamentoController_1.UpdateParcelamentoController();
        const getSaldoEvolucaoController = new GetSaldoEvolucaoController_1.GetSaldoEvolucaoController(); // 2. Instancie
        // --- ROTAS PÚBLICAS ---
        // (Registradas no escopo principal, sem o hook)
        fastify.post("/users", userController.create.bind(userController));
        fastify.post("/login", userController.login.bind(userController));
        fastify.get("/teste", (request, reply) => __awaiter(this, void 0, void 0, function* () {
            return { ok: true };
        }));
        fastify.get("/api/cron/check-contas", (request, reply) => __awaiter(this, void 0, void 0, function* () {
            console.log('Recebida requisição do Cron Job para verificar contas.');
            const checkService = new CheckContasVencendoService_1.CheckContasVencendoService();
            try {
                yield checkService.execute();
                return reply.status(200).send({ message: "Verificação de contas concluída." });
            }
            catch (error) {
                console.error('Erro ao executar Cron Job de contas:', error);
                const message = error instanceof Error ? error.message : 'Erro interno no Cron Job';
                return reply.status(500).send({ message });
            }
        }));
        // --- ROTAS PRIVADAS ---
        // (Registramos um novo "plugin" anônimo para encapsular o middleware)
        fastify.register((privateRoutes) => __awaiter(this, void 0, void 0, function* () {
            // 1. O Hook é aplicado APENAS dentro deste escopo
            privateRoutes.addHook('preHandler', authMiddleware_1.authMiddleware);
            // 2. As rotas privadas são registradas AQUI
            privateRoutes.post("/conta", createContaController.handle.bind(createContaController));
            privateRoutes.get("/contas", listContasController.handle.bind(listContasController));
            privateRoutes.delete("/conta/:id", deleteContaController.handle.bind(deleteContaController));
            privateRoutes.put("/conta/:id", editContaController.handle.bind(editContaController));
            privateRoutes.patch("/conta/:id/toggle-pagamento", togglePagamentoController.handle.bind(togglePagamentoController));
            privateRoutes.delete("/conta/parcelamento/:id", deleteParcelamentoController.handle.bind(deleteParcelamentoController));
            privateRoutes.put("/conta/parcelamento/:id", updateParcelamentoController.handle.bind(updateParcelamentoController));
            privateRoutes.get("/contas/saldo-evolucao", getSaldoEvolucaoController.handle.bind(getSaldoEvolucaoController));
        }));
    });
}
