// src/controllers/DeleteTarefaController.ts
import { FastifyRequest, FastifyReply } from 'fastify';
import { DeleteTarefaService } from '../services/DeleteTarefaService';

class DeleteTarefaController {
  public async handle(request: FastifyRequest, reply: FastifyReply) {
    const { sub } = request.user as { sub: string };
    const { id } = request.params as { id: string };

    const deleteTarefaService = new DeleteTarefaService();
    
    try {
      const result = await deleteTarefaService.execute({ tarefaId: id, userId: sub });
      return reply.send(result);
    } catch (error: any) {
      // Trata erros (401, 404)
      if (error.message.includes("Não autorizado")) return reply.status(401).send({ message: error.message });
      if (error.message.includes("não encontrada")) return reply.status(404).send({ message: error.message });
      return reply.status(500).send({ message: error.message });
    }
  }
}
export { DeleteTarefaController };