import { FastifyInstance, FastifyPluginOptions, FastifyReply, FastifyRequest } from 'fastify';
import { PrismaClient } from '@prisma/client';
import prismaClient from './prisma';
import { createAuthMiddleware } from './middlewares/authMiddleware';
import { PushNotificationService, WebPushSender } from './services/PushNotificationService';
import { RecoveryEmailSender } from './services/PasswordRecoveryEmailService';
import { CheckContasVencendoService } from './services/CheckContasVencendoService';
import { CreateContaController } from './controllers/CreateContasController';
import { ListContasController } from './controllers/ListContasController';
import { DeleteContaController } from './controllers/DeleteContaController';
import { EditContaController } from './controllers/EditContaController';
import { TogglePagamentoController } from './controllers/TogglePagamentoController';
import { DeleteParcelamentoController } from './controllers/DeleteParcelamentoController';
import { UpdateParcelamentoController } from './controllers/UpdateParcelamentoController';
import { GetSaldoEvolucaoController } from './controllers/GetSaldoEvolucaoController';
import { UserController } from './controllers/UserController';
import { FamilyController } from './controllers/FamilyController';
import { PushController } from './controllers/PushController';
import { RecorrenciaController } from './controllers/RecorrenciaController';
import { OrcamentoController } from './controllers/OrcamentoController';
import { CreateTarefaController } from './controllers/CreateTarefaController';
import { ListTarefasController } from './controllers/ListTarefasController';
import { UpdateTarefaController } from './controllers/UpdateTarefaController';
import { DeleteTarefaController } from './controllers/DeleteTarefaController';

export interface RoutesOptions extends FastifyPluginOptions {
  prisma?: PrismaClient;
  webPushSender?: WebPushSender;
  recoveryEmailSender?: RecoveryEmailSender;
}

export async function routes(fastify: FastifyInstance, options: RoutesOptions) {
  const prisma = options.prisma ?? prismaClient;
  const pushService = new PushNotificationService(prisma, options.webPushSender);
  const authMiddleware = createAuthMiddleware(prisma);

  const userController = new UserController(prisma, options.recoveryEmailSender);
  const familyController = new FamilyController(prisma);
  const pushController = new PushController(prisma, pushService);
  const createContaController = new CreateContaController(prisma, pushService);
  const listContasController = new ListContasController(prisma);
  const deleteContaController = new DeleteContaController(prisma);
  const editContaController = new EditContaController(prisma, pushService);
  const togglePagamentoController = new TogglePagamentoController(prisma);
  const deleteParcelamentoController = new DeleteParcelamentoController(prisma);
  const updateParcelamentoController = new UpdateParcelamentoController(prisma);
  const getSaldoEvolucaoController = new GetSaldoEvolucaoController(prisma);
  const recorrenciaController = new RecorrenciaController(prisma);
  const orcamentoController = new OrcamentoController(prisma);
  const createTarefaController = new CreateTarefaController(prisma, pushService);
  const listTarefasController = new ListTarefasController(prisma);
  const updateTarefaController = new UpdateTarefaController(prisma);
  const deleteTarefaController = new DeleteTarefaController(prisma);

  // --- ROTAS PÚBLICAS ---
  fastify.get('/', async () => ({ ok: true, service: 'financas-nobre-api' }));
  fastify.post('/users', (req, rep) => userController.create(req, rep));
  fastify.post('/login', (req, rep) => userController.login(req, rep));
  fastify.post('/auth/forgot-password', (req, rep) => userController.forgotPassword(req, rep));
  fastify.post('/auth/reset-password', (req, rep) => userController.resetPassword(req, rep));
  fastify.get('/teste', async () => ({ ok: true }));

  fastify.get('/api/cron/check-contas', async (_request: FastifyRequest, reply: FastifyReply) => {
    const checkService = new CheckContasVencendoService(prisma, pushService);
    const result = await checkService.execute();
    return reply.status(200).send({
      message: 'Verificação de contas vencendo concluída (Push).',
      ...result,
    });
  });

  // --- ROTAS PRIVADAS ---
  fastify.register(async (privateRoutes) => {
    privateRoutes.addHook('preHandler', authMiddleware);

    // Sessão & Perfil
    privateRoutes.post('/auth/refresh', (req, rep) => userController.refresh(req, rep));
    privateRoutes.post('/auth/change-password', (req, rep) => userController.changePassword(req, rep));
    privateRoutes.get('/users/me', (req, rep) => userController.getMe(req, rep));
    privateRoutes.put('/users/me', (req, rep) => userController.updateMe(req, rep));

    // Família
    privateRoutes.get('/family', (req, rep) => familyController.get(req, rep));
    privateRoutes.patch('/family', (req, rep) => familyController.update(req, rep));
    privateRoutes.post('/family/regenerate-invite', (req, rep) =>
      familyController.regenerateInvite(req, rep)
    );

    // Web Push (Notificações no celular)
    privateRoutes.get('/push/vapid-public-key', (req, rep) =>
      pushController.getVapidPublicKey(req, rep)
    );
    privateRoutes.get('/push/devices', (req, rep) => pushController.listDevices(req, rep));
    privateRoutes.post('/push/subscribe', (req, rep) => pushController.subscribe(req, rep));
    privateRoutes.delete('/push/unsubscribe', (req, rep) => pushController.unsubscribe(req, rep));
    privateRoutes.post('/push/test', (req, rep) => pushController.sendTest(req, rep));

    // Contas & Parcelamentos
    privateRoutes.post('/conta', (req, rep) => createContaController.handle(req, rep));
    privateRoutes.get('/contas', (req, rep) => listContasController.handle(req, rep));
    privateRoutes.delete('/conta/:id', (req, rep) => deleteContaController.handle(req, rep));
    privateRoutes.put('/conta/:id', (req, rep) => editContaController.handle(req, rep));
    privateRoutes.patch('/conta/:id/toggle-pagamento', (req, rep) =>
      togglePagamentoController.handle(req, rep)
    );
    privateRoutes.delete('/conta/parcelamento/:id', (req, rep) =>
      deleteParcelamentoController.handle(req, rep)
    );
    privateRoutes.put('/conta/parcelamento/:id', (req, rep) =>
      updateParcelamentoController.handle(req, rep)
    );
    privateRoutes.get('/contas/saldo-evolucao', (req, rep) =>
      getSaldoEvolucaoController.handle(req, rep)
    );

    // Contas Fixas Recorrentes
    privateRoutes.get('/recorrencias', (req, rep) => recorrenciaController.list(req, rep));
    privateRoutes.post('/recorrencias', (req, rep) => recorrenciaController.create(req, rep));
    privateRoutes.put('/recorrencias/:id', (req, rep) => recorrenciaController.update(req, rep));
    privateRoutes.patch('/recorrencias/:id/toggle', (req, rep) =>
      recorrenciaController.toggle(req, rep)
    );
    privateRoutes.delete('/recorrencias/:id', (req, rep) => recorrenciaController.remove(req, rep));
    privateRoutes.post('/recorrencias/gerar-mes', (req, rep) =>
      recorrenciaController.gerarMes(req, rep)
    );

    // Orçamentos por Categoria
    privateRoutes.get('/orcamentos', (req, rep) => orcamentoController.list(req, rep));
    privateRoutes.put('/orcamentos', (req, rep) => orcamentoController.upsert(req, rep));
    privateRoutes.delete('/orcamentos/:id', (req, rep) => orcamentoController.remove(req, rep));

    // Tarefas da Casa
    privateRoutes.post('/tarefas', (req, rep) => createTarefaController.handle(req, rep));
    privateRoutes.get('/tarefas', (req, rep) => listTarefasController.handle(req, rep));
    privateRoutes.put('/tarefas/:id', (req, rep) => updateTarefaController.handle(req, rep));
    privateRoutes.delete('/tarefas/:id', (req, rep) => deleteTarefaController.handle(req, rep));
  });
}
