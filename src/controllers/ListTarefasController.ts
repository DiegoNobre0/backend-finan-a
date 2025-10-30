// src/controllers/ListTarefasController.ts
import { FastifyRequest, FastifyReply } from 'fastify';
import { ListTarefasService } from '../services/ListTarefasService';

class ListTarefasController {
  public async handle(request: FastifyRequest, reply: FastifyReply) {
    const { sub } = request.user as { sub: string }; // Pega o userId do token

    const listTarefasService = new ListTarefasService();

    try {
      const tarefas = await listTarefasService.execute({ userId: sub });
      return reply.send(tarefas);
    } catch (error: any) {
      return reply.status(500).send({ message: error.message || 'Erro ao listar tarefas.' });
    }
  }
}

export { ListTarefasController };