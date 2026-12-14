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
exports.routes = routes;
const prisma_1 = __importDefault(require("./prisma"));
const authMiddleware_1 = require("./middlewares/authMiddleware");
const PushNotificationService_1 = require("./services/PushNotificationService");
const CheckContasVencendoService_1 = require("./services/CheckContasVencendoService");
const CreateContasController_1 = require("./controllers/CreateContasController");
const ListContasController_1 = require("./controllers/ListContasController");
const DeleteContaController_1 = require("./controllers/DeleteContaController");
const EditContaController_1 = require("./controllers/EditContaController");
const TogglePagamentoController_1 = require("./controllers/TogglePagamentoController");
const DeleteParcelamentoController_1 = require("./controllers/DeleteParcelamentoController");
const UpdateParcelamentoController_1 = require("./controllers/UpdateParcelamentoController");
const GetSaldoEvolucaoController_1 = require("./controllers/GetSaldoEvolucaoController");
const UserController_1 = require("./controllers/UserController");
const FamilyController_1 = require("./controllers/FamilyController");
const PushController_1 = require("./controllers/PushController");
const RecorrenciaController_1 = require("./controllers/RecorrenciaController");
const OrcamentoController_1 = require("./controllers/OrcamentoController");
const CreateTarefaController_1 = require("./controllers/CreateTarefaController");
const ListTarefasController_1 = require("./controllers/ListTarefasController");
const UpdateTarefaController_1 = require("./controllers/UpdateTarefaController");
const DeleteTarefaController_1 = require("./controllers/DeleteTarefaController");
function routes(fastify, options) {
    return __awaiter(this, void 0, void 0, function* () {
        var _a;
        const prisma = (_a = options.prisma) !== null && _a !== void 0 ? _a : prisma_1.default;
        const pushService = new PushNotificationService_1.PushNotificationService(prisma, options.webPushSender);
        const authMiddleware = (0, authMiddleware_1.createAuthMiddleware)(prisma);
        const userController = new UserController_1.UserController(prisma, options.recoveryEmailSender);
        const familyController = new FamilyController_1.FamilyController(prisma);
        const pushController = new PushController_1.PushController(prisma, pushService);
        const createContaController = new CreateContasController_1.CreateContaController(prisma, pushService);
        const listContasController = new ListContasController_1.ListContasController(prisma);
        const deleteContaController = new DeleteContaController_1.DeleteContaController(prisma);
        const editContaController = new EditContaController_1.EditContaController(prisma, pushService);
        const togglePagamentoController = new TogglePagamentoController_1.TogglePagamentoController(prisma);
        const deleteParcelamentoController = new DeleteParcelamentoController_1.DeleteParcelamentoController(prisma);
        const updateParcelamentoController = new UpdateParcelamentoController_1.UpdateParcelamentoController(prisma);
        const getSaldoEvolucaoController = new GetSaldoEvolucaoController_1.GetSaldoEvolucaoController(prisma);
        const recorrenciaController = new RecorrenciaController_1.RecorrenciaController(prisma);
        const orcamentoController = new OrcamentoController_1.OrcamentoController(prisma);
        const createTarefaController = new CreateTarefaController_1.CreateTarefaController(prisma, pushService);
        const listTarefasController = new ListTarefasController_1.ListTarefasController(prisma);
        const updateTarefaController = new UpdateTarefaController_1.UpdateTarefaController(prisma);
        const deleteTarefaController = new DeleteTarefaController_1.DeleteTarefaController(prisma);
        // --- ROTAS PÚBLICAS ---
        fastify.get('/', () => __awaiter(this, void 0, void 0, function* () { return ({ ok: true, service: 'financas-nobre-api' }); }));
        fastify.post('/users', (req, rep) => userController.create(req, rep));
        fastify.post('/login', (req, rep) => userController.login(req, rep));
        fastify.post('/auth/forgot-password', (req, rep) => userController.forgotPassword(req, rep));
        fastify.post('/auth/reset-password', (req, rep) => userController.resetPassword(req, rep));
        fastify.get('/teste', () => __awaiter(this, void 0, void 0, function* () { return ({ ok: true }); }));
        fastify.get('/api/cron/check-contas', (_request, reply) => __awaiter(this, void 0, void 0, function* () {
            const checkService = new CheckContasVencendoService_1.CheckContasVencendoService(prisma, pushService);
            const result = yield checkService.execute();
            return reply.status(200).send(Object.assign({ message: 'Verificação de contas vencendo concluída (Push).' }, result));
        }));
        // --- ROTAS PRIVADAS ---
        fastify.register((privateRoutes) => __awaiter(this, void 0, void 0, function* () {
            privateRoutes.addHook('preHandler', authMiddleware);
            // Sessão & Perfil
            privateRoutes.post('/auth/refresh', (req, rep) => userController.refresh(req, rep));
            privateRoutes.post('/auth/change-password', (req, rep) => userController.changePassword(req, rep));
            privateRoutes.get('/users/me', (req, rep) => userController.getMe(req, rep));
            privateRoutes.put('/users/me', (req, rep) => userController.updateMe(req, rep));
            // Família
            privateRoutes.get('/family', (req, rep) => familyController.get(req, rep));
            privateRoutes.patch('/family', (req, rep) => familyController.update(req, rep));
            privateRoutes.post('/family/regenerate-invite', (req, rep) => familyController.regenerateInvite(req, rep));
            // Web Push (Notificações no celular)
            privateRoutes.get('/push/vapid-public-key', (req, rep) => pushController.getVapidPublicKey(req, rep));
            privateRoutes.get('/push/devices', (req, rep) => pushController.listDevices(req, rep));
            privateRoutes.post('/push/subscribe', (req, rep) => pushController.subscribe(req, rep));
            privateRoutes.delete('/push/unsubscribe', (req, rep) => pushController.unsubscribe(req, rep));
            privateRoutes.post('/push/test', (req, rep) => pushController.sendTest(req, rep));
            // Contas & Parcelamentos
            privateRoutes.post('/conta', (req, rep) => createContaController.handle(req, rep));
            privateRoutes.get('/contas', (req, rep) => listContasController.handle(req, rep));
            privateRoutes.delete('/conta/:id', (req, rep) => deleteContaController.handle(req, rep));
            privateRoutes.put('/conta/:id', (req, rep) => editContaController.handle(req, rep));
            privateRoutes.patch('/conta/:id/toggle-pagamento', (req, rep) => togglePagamentoController.handle(req, rep));
            privateRoutes.delete('/conta/parcelamento/:id', (req, rep) => deleteParcelamentoController.handle(req, rep));
            privateRoutes.put('/conta/parcelamento/:id', (req, rep) => updateParcelamentoController.handle(req, rep));
            privateRoutes.get('/contas/saldo-evolucao', (req, rep) => getSaldoEvolucaoController.handle(req, rep));
            // Contas Fixas Recorrentes
            privateRoutes.get('/recorrencias', (req, rep) => recorrenciaController.list(req, rep));
            privateRoutes.post('/recorrencias', (req, rep) => recorrenciaController.create(req, rep));
            privateRoutes.put('/recorrencias/:id', (req, rep) => recorrenciaController.update(req, rep));
            privateRoutes.patch('/recorrencias/:id/toggle', (req, rep) => recorrenciaController.toggle(req, rep));
            privateRoutes.delete('/recorrencias/:id', (req, rep) => recorrenciaController.remove(req, rep));
            privateRoutes.post('/recorrencias/gerar-mes', (req, rep) => recorrenciaController.gerarMes(req, rep));
            // Orçamentos por Categoria
            privateRoutes.get('/orcamentos', (req, rep) => orcamentoController.list(req, rep));
            privateRoutes.put('/orcamentos', (req, rep) => orcamentoController.upsert(req, rep));
            privateRoutes.delete('/orcamentos/:id', (req, rep) => orcamentoController.remove(req, rep));
            // Tarefas da Casa
            privateRoutes.post('/tarefas', (req, rep) => createTarefaController.handle(req, rep));
            privateRoutes.get('/tarefas', (req, rep) => listTarefasController.handle(req, rep));
            privateRoutes.put('/tarefas/:id', (req, rep) => updateTarefaController.handle(req, rep));
            privateRoutes.delete('/tarefas/:id', (req, rep) => deleteTarefaController.handle(req, rep));
        }));
    });
}
