// src/controllers/UpdateTarefaController.ts
import { FastifyRequest, FastifyReply } from 'fastify';
import { UpdateTarefaService } from '../services/UpdateTarefaService';

interface UpdateTarefaParams {
  id: string; // ID da tarefa vindo da URL
}

interface UpdateTarefaBody {
  descricao?: string;
  dataVencimento?: string | null;
  concluida?: boolean;
}

class UpdateTarefaController {
  public async handle(request: FastifyRequest, reply: FastifyReply) {
    const { sub } = request.user as { sub: string }; // Pega o userId do token
    const { id } = request.params as UpdateTarefaParams;
    const body = request.body as UpdateTarefaBody;

    // Garante que pelo menos um campo foi enviado para atualização
    if (body.descricao === undefined && body.dataVencimento === undefined && body.concluida === undefined) {
      return reply.status(400).send({ message: 'Nenhum dado fornecido para atualização.' });
    }

    const updateTarefaService = new UpdateTarefaService();

    try {
      const tarefaAtualizada = await updateTarefaService.execute({
        tarefaId: id,
        userId: sub,
        ...body, // Passa os campos (descricao, dataVencimento, concluida)
      });
      return reply.send(tarefaAtualizada);
    } catch (error: any) {
      // Trata erros comuns (ex: Não autorizado, Não encontrado)
      if (error.message === 'Não autorizado.') {
        return reply.status(401).send({ message: error.message });
      }
      if (error.message === 'Tarefa não encontrada.') {
        return reply.status(404).send({ message: error.message });
      }
      return reply.status(500).send({ message: error.message || 'Erro ao atualizar tarefa.' });
    }
  }
}

export { UpdateTarefaController };