// src/controllers/CreateTarefaController.ts
import { FastifyRequest, FastifyReply } from 'fastify';
import { CreateTarefaService } from '../services/CreateTarefaService';

interface CreateTarefaBody {
  descricao: string;
  dataVencimento?: string | null;
}

class CreateTarefaController {
  public async handle(request: FastifyRequest, reply: FastifyReply) {
    const { sub } = request.user as { sub: string }; // Pega o userId do token
    const { descricao, dataVencimento } = request.body as CreateTarefaBody;

    const createTarefaService = new CreateTarefaService();

    try {
      const tarefa = await createTarefaService.execute({
        descricao,
        dataVencimento,
        userId: sub,
      });
      return reply.status(201).send(tarefa);
    } catch (error: any) {
      return reply.status(400).send({ message: error.message || 'Erro ao criar tarefa.' });
    }
  }
}

export { CreateTarefaController };