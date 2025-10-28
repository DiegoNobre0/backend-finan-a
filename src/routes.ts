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
// Imports de Usuário e Auth
import { UserController } from "./controllers/UserController";
import { authMiddleware } from "./middlewares/authMiddleware";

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

    // --- ROTAS PÚBLICAS ---
    // (Registradas no escopo principal, sem o hook)
    fastify.post("/users", userController.create.bind(userController));
    fastify.post("/login", userController.login.bind(userController));    
    fastify.get("/teste", async (request: FastifyRequest, reply: FastifyReply) => {
        return { ok: true };
    });

    // --- ROTAS PRIVADAS ---
    // (Registramos um novo "plugin" anônimo para encapsular o middleware)
    fastify.register(async (privateRoutes) => {
        
        // 1. O Hook é aplicado APENAS dentro deste escopo
        privateRoutes.addHook('preHandler', authMiddleware);

        // 2. As rotas privadas são registradas AQUI
        privateRoutes.post("/conta", createContaController.handle.bind(createContaController));
        privateRoutes.get("/contas", listContasController.handle.bind(listContasController));
        privateRoutes.delete("/conta/:id", deleteContaController.handle.bind(deleteContaController));
        privateRoutes.put("/conta/:id", editContaController.handle.bind(editContaController));
        privateRoutes.patch("/conta/:id/toggle-pagamento", togglePagamentoController.handle.bind(togglePagamentoController));
        privateRoutes.delete("/conta/parcelamento/:id", deleteParcelamentoController.handle.bind(deleteParcelamentoController));
        privateRoutes.put("/conta/parcelamento/:id", updateParcelamentoController.handle.bind(updateParcelamentoController));
        privateRoutes.get("/contas/saldo-evolucao", getSaldoEvolucaoController.handle.bind(getSaldoEvolucaoController));
    });
}