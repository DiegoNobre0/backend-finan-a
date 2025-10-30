import { FastifyInstance, FastifyPluginOptions, FastifyRequest, FastifyReply } from "fastify";

// Imports das CONTAS
import { CreateContaController } from "./controllers/CreateContasController";
import { ListContasController } from "./controllers/ListContasController";
import { DeleteContaController } from "./controllers/DeleteContaController";
import { EditContaController } from "./controllers/EditContaController";
import { TogglePagamentoController } from "./controllers/TogglePagamentoController"; // 1. Importe
import { DeleteParcelamentoController } from "./controllers/DeleteParcelamentoController"; // 1. Importe
import { UpdateParcelamentoController } from "./controllers/UpdateParcelamentoController"; // 1. Importe
import { GetSaldoEvolucaoController } from "./controllers/GetSaldoEvolucaoController"; // 1. Importe
import { CheckContasVencendoService } from "./services/CheckContasVencendoService"; // 1. Importe o serviço aqui
// Imports de Usuário e Auth
import { UserController } from "./controllers/UserController";
import { authMiddleware } from "./middlewares/authMiddleware";
import { CreateTarefaController } from "./controllers/CreateTarefaController";
import { ListTarefasController } from "./controllers/ListTarefasController";
import { UpdateTarefaController } from "./controllers/UpdateTarefaController";
import { DeleteTarefaController } from "./controllers/DeleteTarefaController"; // 1. Importe

export async function routes(fastify: FastifyInstance, options: FastifyPluginOptions) {
    
    // --- Instância dos Controllers ---
    const createContaController = new CreateContaController();
    const listContasController = new ListContasController();
    const deleteContaController = new DeleteContaController();
    const editContaController = new EditContaController();
    const userController = new UserController();
    const togglePagamentoController = new TogglePagamentoController(); 
    const deleteParcelamentoController = new DeleteParcelamentoController();
    const updateParcelamentoController = new UpdateParcelamentoController();
    const getSaldoEvolucaoController = new GetSaldoEvolucaoController(); // 2. Instancie
    const createTarefaController = new CreateTarefaController();
    const listTarefasController = new ListTarefasController();
    const updateTarefaController = new UpdateTarefaController();
    const deleteTarefaController = new DeleteTarefaController();

    // --- ROTAS PÚBLICAS ---
    // (Registradas no escopo principal, sem o hook)
    fastify.post("/users", userController.create.bind(userController));
    fastify.post("/login", userController.login.bind(userController));    
    fastify.get("/teste", async (request: FastifyRequest, reply: FastifyReply) => {
        return { ok: true };
    });

fastify.get("/api/cron/check-contas", async (request: FastifyRequest, reply: FastifyReply) => {
      console.log('Recebida requisição do Cron Job para verificar contas.');
      const checkService = new CheckContasVencendoService();
      try {
        await checkService.execute();
        return reply.status(200).send({ message: "Verificação de contas concluída." });
      } catch (error) {
        console.error('Erro ao executar Cron Job de contas:', error);
        const message = error instanceof Error ? error.message : 'Erro interno no Cron Job';
        return reply.status(500).send({ message });
      }
    });
    // --- ROTAS PRIVADAS ---
    // (Registramos um novo "plugin" anônimo para encapsular o middleware)
    fastify.register(async (privateRoutes) => {
        
        // 1. O Hook é aplicado APENAS dentro deste escopo
        privateRoutes.addHook('preHandler', authMiddleware);




        // 2. As rotas privadas são registradas AQUI
        privateRoutes.get("/users/me", userController.getMe.bind(userController));
        privateRoutes.put("/users/me", userController.updateMe.bind(userController));
        privateRoutes.post("/conta", createContaController.handle.bind(createContaController));
        privateRoutes.get("/contas", listContasController.handle.bind(listContasController));
        privateRoutes.delete("/conta/:id", deleteContaController.handle.bind(deleteContaController));
        privateRoutes.put("/conta/:id", editContaController.handle.bind(editContaController));
        privateRoutes.patch("/conta/:id/toggle-pagamento", togglePagamentoController.handle.bind(togglePagamentoController));
        privateRoutes.delete("/conta/parcelamento/:id", deleteParcelamentoController.handle.bind(deleteParcelamentoController));
        privateRoutes.put("/conta/parcelamento/:id", updateParcelamentoController.handle.bind(updateParcelamentoController));
        privateRoutes.get("/contas/saldo-evolucao", getSaldoEvolucaoController.handle.bind(getSaldoEvolucaoController));
        privateRoutes.post("/tarefas", createTarefaController.handle.bind(createTarefaController));
        privateRoutes.get("/tarefas", listTarefasController.handle.bind(listTarefasController));
        // Usamos PUT para atualização completa ou parcial (poderia ser PATCH)
        privateRoutes.put("/tarefas/:id", updateTarefaController.handle.bind(updateTarefaController));
        privateRoutes.delete("/tarefas/:id", deleteTarefaController.handle.bind(deleteTarefaController));
    });
}